import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Form, Input, Select, DatePicker, Space, Modal, message, Row, Col, Radio, Checkbox, Card } from 'antd';
import { SearchOutlined, ArrowLeftOutlined, CheckCircleOutlined, UserOutlined, ClearOutlined, SaveOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave, confirmDelete } from '../../utils/confirm';

const { Option } = Select;

const cognosStyle = {
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Meiryo, "MS PGothic", sans-serif',
  fontSize: 13,
};

const statusOptions = ['Active (活動中)', 'Suspended (活動休止)', 'Abolished (廃部)'];

// Custom form watcher helper component to handle conditional layout
function PromptFieldsWatcher({ promptForm, clubMastersList }) {
  // Watch the "action" field on the form
  const actionValue = Form.useWatch('action', promptForm);

  if (actionValue === 'register') {
    return null; // Do not render Club Code selection dropdown for new registrations
  }

  return (
    <Form.Item
      name="clubCode"
      label="Club (対象クラブ)"
      rules={[{ required: true, message: 'Please select a club.' }]}
    >
      <Select placeholder="Select a club" showSearch optionFilterProp="children" style={{ width: '100%' }}>
        {clubMastersList.map(c => (
          <Option key={`${c.clubCode}-${c.academicYear}`} value={c.clubCode}>
            {c.clubCode} — {c.clubName} ({c.academicYear || 'All'})
          </Option>
        ))}
      </Select>
    </Form.Item>
  );
}

export default function ClubsMaster() {
  const { t } = useLanguage();
  const [screen, setScreen] = useState('SEARCH'); // SEARCH, FORM, CONFIRM
  const [actionType, setActionType] = useState('update'); // register, update
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedClubCode, setSelectedClubCode] = useState('');
  const [clubMastersList, setClubMastersList] = useState([]);
  
  // Student Lookup Cache
  const [repName, setRepName] = useState('');
  const [off1Name, setOff1Name] = useState('');
  const [off2Name, setOff2Name] = useState('');

  // Headcount Stats (for display in edit mode)
  const [headcounts, setHeadcounts] = useState({
    m1: 0, f1: 0, t1: 0,
    m2: 0, f2: 0, t2: 0,
    m3: 0, f3: 0, t3: 0,
    m4: 0, f4: 0, t4: 0,
    total: 0, newStudents: 0
  });

  const [promptForm] = Form.useForm();
  const [mainForm] = Form.useForm();
  const [confirmValues, setConfirmValues] = useState(null);

  // Load all clubs for select list
  useEffect(() => {
    const list = mockDb.getClubMasters();
    setClubMastersList(list);
  }, []);

  // ── Student Lookup Helpers ──────────────────────────────────────────────────
  const lookupStudent = (fieldId, setLabelFunc) => {
    const sid = mainForm.getFieldValue(fieldId);
    if (!sid) {
      setLabelFunc('');
      return;
    }
    const student = mockDb.getStudentById(sid);
    if (student) {
      const nameStr = `${student.lastName} ${student.firstName} (Dept: ${student.departmentCd}, Grade: ${student.grade})`;
      setLabelFunc(nameStr);
      message.success(`Student found: ${student.lastName} ${student.firstName}`);
    } else {
      setLabelFunc('Not Found');
      message.warning('Student ID not found in database.');
    }
  };

  // Calculate Headcounts from Members
  const calculateHeadcounts = (clubCode, year) => {
    const members = mockDb.getClubMembers().filter(
      m => m.clubCode === clubCode && m.academicYear === year
    );
    
    let stats = {
      m1: 0, f1: 0, t1: 0,
      m2: 0, f2: 0, t2: 0,
      m3: 0, f3: 0, t3: 0,
      m4: 0, f4: 0, t4: 0,
      total: 0, newStudents: 0
    };

    members.forEach(m => {
      // Find full student details to get gender
      const student = mockDb.getStudentById(m.studentId);
      const isFemale = student?.genderCd === '2';
      const grade = m.grade || student?.grade || 1;

      if (grade === 1) {
        if (isFemale) stats.f1++; else stats.m1++;
        stats.t1++;
        stats.newStudents++; // assuming 1st years are new students
      } else if (grade === 2) {
        if (isFemale) stats.f2++; else stats.m2++;
        stats.t2++;
      } else if (grade === 3) {
        if (isFemale) stats.f3++; else stats.m3++;
        stats.t3++;
      } else if (grade === 4) {
        if (isFemale) stats.f4++; else stats.m4++;
        stats.t4++;
      }
    });

    stats.total = stats.t1 + stats.t2 + stats.t3 + stats.t4;
    setHeadcounts(stats);
  };

  // ── Prompt Actions ─────────────────────────────────────────────────────────
  const handlePromptSubmit = (values) => {
    const { academicYear, clubCode, action } = values;
    setSelectedYear(academicYear);
    setSelectedClubCode(clubCode || '');
    setActionType(action);

    mainForm.resetFields();
    setRepName('');
    setOff1Name('');
    setOff2Name('');

    if (action === 'update') {
      // Find existing master for this club code and year
      const existing = mockDb.getClubMasters().find(
        c => c.clubCode === clubCode && c.academicYear === academicYear
      );

      if (!existing) {
        message.warning('No master record found for this year. Initializing from base club details.');
        const base = mockDb.getClubMasters().find(c => c.clubCode === clubCode);
        mainForm.setFieldsValue({
          academicYear,
          clubCode,
          clubName: base?.clubName || '',
          clubNameAbbr: base?.clubNameAbbr || '',
          clubType: base?.clubType || 'Sports (体育系)',
          activityLocation: base?.activityLocation || '',
          advisorCode: base?.advisorCode || '',
          advisorName: base?.advisorName || '',
          status: 'Active (活動中)',
        });
      } else {
        mainForm.setFieldsValue({
          ...existing,
          termStartDate: existing.termStartDate ? dayjs(existing.termStartDate) : null,
          termEndDate: existing.termEndDate ? dayjs(existing.termEndDate) : null,
          approvalDate: existing.approvalDate ? dayjs(existing.approvalDate) : null,
        });
        
        // Lookup cached names
        if (existing.representativeId) lookupStudent('representativeId', setRepName);
        if (existing.officer1Id) lookupStudent('officer1Id', setOff1Name);
        if (existing.officer2Id) lookupStudent('officer2Id', setOff2Name);
      }

      calculateHeadcounts(clubCode, academicYear);
    } else {
      // New registration
      mainForm.setFieldsValue({
        academicYear,
        status: 'Active (活動中)',
        termStartDate: dayjs(`${academicYear}-04-01`),
        termEndDate: dayjs(`${academicYear}-03-31`).add(1, 'year'),
      });
    }

    setScreen('FORM');
  };

  // ── Form Actions ───────────────────────────────────────────────────────────
  const handleFormSubmit = () => {
    mainForm.validateFields().then(values => {
      // If registering a brand new club, check for duplicate clubCode + academicYear in DB
      if (actionType === 'register') {
        const duplicate = mockDb.getClubMasters().some(
          c => c.clubCode === values.clubCode && c.academicYear === values.academicYear
        );
        if (duplicate) {
          message.error(`Club code "${values.clubCode}" already registered for year ${values.academicYear}.`);
          return;
        }
      }

      setConfirmValues(values);
      setScreen('CONFIRM');
    });
  };

  // ── Confirmation Actions ───────────────────────────────────────────────────
  // R221 §fieldRules ("Member-count columns..."): the design document's own
  // save-confirmation annotation states the 10 member-count columns (by
  // grade, by grade+gender, new-student count, total) are "not updated
  // here" — this screen must display them read-only and MUST NOT recompute
  // or overwrite them on save. The true write-owner is R222 (Member
  // Registration/Update — see ClubsMembers.jsx), via increment/decrement on
  // each membership add/remove/edit. This screen previously spread the
  // locally-recalculated `...headcounts` into every save payload, silently
  // overwriting whatever ClubsMembers.jsx had written. Fixed by preserving
  // the existing stored headcount fields from the DB record untouched
  // instead of recomputing them here.
  const commitSave = () => {
    const existing = mockDb.getClubMasters().find(
      c => c.clubCode === confirmValues.clubCode && c.academicYear === confirmValues.academicYear
    );
    const preservedHeadcounts = existing
      ? {
          m1: existing.m1, f1: existing.f1, t1: existing.t1,
          m2: existing.m2, f2: existing.f2, t2: existing.t2,
          m3: existing.m3, f3: existing.f3, t3: existing.t3,
          m4: existing.m4, f4: existing.f4, t4: existing.t4,
          total: existing.total, newStudents: existing.newStudents,
        }
      : { m1: 0, f1: 0, t1: 0, m2: 0, f2: 0, t2: 0, m3: 0, f3: 0, t3: 0, m4: 0, f4: 0, t4: 0, total: 0, newStudents: 0 };

    const payload = {
      ...confirmValues,
      termStartDate: confirmValues.termStartDate ? confirmValues.termStartDate.format('YYYY-MM-DD') : null,
      termEndDate: confirmValues.termEndDate ? confirmValues.termEndDate.format('YYYY-MM-DD') : null,
      approvalDate: confirmValues.approvalDate ? confirmValues.approvalDate.format('YYYY-MM-DD') : null,
      // Preserve whatever ClubsMembers.jsx last wrote for these columns —
      // this screen does not own them (see comment above).
      ...preservedHeadcounts,
    };

    if (actionType === 'update' && confirmValues.markDeleted) {
      mockDb.deleteClubMaster(payload.clubCode, payload.academicYear);
      message.success('Club master record deleted (abolished).');
    } else {
      mockDb.saveClubMaster(payload);
      message.success(actionType === 'register' ? 'New club master registered.' : 'Club master record updated.');
    }

    // Refresh lists & return
    const list = mockDb.getClubMasters();
    setClubMastersList(list);
    setScreen('SEARCH');
  };

  const handleConfirmSave = () => {
    if (actionType === 'update' && confirmValues?.markDeleted) {
      confirmDelete({ t, itemLabel: `${confirmValues.clubCode} — ${confirmValues.clubName}`, onOk: commitSave });
    } else {
      confirmSave({ t, detail: t('saveClubMasterDetail'), onOk: commitSave });
    }
  };

  // ── Headcount Table Columns ────────────────────────────────────────────────
  const headcountColumns = [
    { title: 'Grade (学年)', dataIndex: 'grade', key: 'grade', width: 120 },
    { title: 'Male (男)', dataIndex: 'male', key: 'male' },
    { title: 'Female (女)', dataIndex: 'female', key: 'female' },
    { title: 'Total (合計)', dataIndex: 'total', key: 'total', render: (val) => <strong>{val}</strong> }
  ];

  const headcountData = [
    { key: 1, grade: '1st Year (1年)', male: headcounts.m1, female: headcounts.f1, total: headcounts.t1 },
    { key: 2, grade: '2nd Year (2年)', male: headcounts.m2, female: headcounts.f2, total: headcounts.t2 },
    { key: 3, grade: '3rd Year (3年)', male: headcounts.m3, female: headcounts.f3, total: headcounts.t3 },
    { key: 4, grade: '4th Year (4年)', male: headcounts.m4, female: headcounts.f4, total: headcounts.t4 },
    { key: 5, grade: 'Total (合計)', male: headcounts.m1+headcounts.m2+headcounts.m3+headcounts.m4, female: headcounts.f1+headcounts.f2+headcounts.f3+headcounts.f4, total: headcounts.total }
  ];

  return (
    <div style={{ ...cognosStyle, padding: 12 }}>
      {/* Page Header */}
      <div style={{ background: 'var(--color-primary)', color: '#fff', padding: '8px 16px', marginBottom: 16, fontWeight: 'bold', fontSize: 15 }}>
        【学内クラブ活動】マスター保守 - Club Activities Master Maintenance (R221)
      </div>

      {/* ── SCREEN 1: SEARCH / PROMPT SELECTION ── */}
      {screen === 'SEARCH' && (
        <Card title="Prompt Selection (検索プロンプト)" bordered style={{ maxWidth: 650, margin: '0 auto' }}>
          <Form
            form={promptForm}
            layout="vertical"
            initialValues={{ academicYear: '2026', action: 'update' }}
            onFinish={handlePromptSubmit}
          >
            <Form.Item
              name="academicYear"
              label="Target Academic Year (対象年度 西暦)"
              rules={[{ required: true, message: t('targetYearRequired') }]}
            >
              <Select style={{ width: '100%' }}>
                <Option value="2026">2026</Option>
                <Option value="2025">2025</Option>
                <Option value="2024">2024</Option>
              </Select>
            </Form.Item>

            {/* Watch operational choice to toggle dropdown validation dynamically */}
            <PromptFieldsWatcher promptForm={promptForm} clubMastersList={clubMastersList} />

            <Form.Item
              name="action"
              label="Operation Type (登録更新フラグ)"
              rules={[{ required: true }]}
            >
              <Radio.Group>
                <Radio value="update">Update / Delete (更新・削除)</Radio>
                <Radio value="register">New Registration (新規登録)</Radio>
              </Radio.Group>
            </Form.Item>

            <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />} style={{ background: '#1a50a1', borderColor: '#1a50a1' }}>
                {t('search')} — Proceed (登録・更新)
              </Button>
            </Form.Item>
          </Form>
        </Card>
      )}

      {/* ── SCREEN 2: REGISTRATION / EDIT FORM ── */}
      {screen === 'FORM' && (
        <Form form={mainForm} layout="vertical" onFinish={handleFormSubmit}>
          <Card
            title={`${actionType === 'register' ? 'New Registration (新規登録)' : 'Update / Delete (更新・削除)'} — Academic Year: ${selectedYear}`}
            extra={
              <Button onClick={() => setScreen('SEARCH')} icon={<ArrowLeftOutlined />}>
                Back to Search
              </Button>
            }
          >
            {/* Header info */}
            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="academicYear" label="Academic Year (年度)">
                  <Input disabled />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item
                  name="clubCode"
                  label="Club Code (クラブコード)"
                  rules={[{ required: true, message: t('clubCodeRequired') }]}
                >
                  <Input disabled={actionType === 'update'} placeholder="e.g. SP009" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="clubName"
                  label="Club Name (クラブ名)"
                  rules={[{ required: true, message: t('clubNameRequired') }]}
                >
                  <Input placeholder="e.g. Volleyball Club (バレーボール部)" />
                </Form.Item>
              </Col>
            </Row>

            {/* Representative & Term */}
            <h3 style={{ borderBottom: '1px solid #ddd', paddingBottom: 6 }}>Representative & Terms (代表者・任期)</h3>
            <Row gutter={16}>
              <Col span={10}>
                <Form.Item
                  name="representativeId"
                  label="Rep. Leader Student ID (代表責任者入力)"
                  rules={[{ required: true, message: t('representativeIdRequired') }]}
                >
                  <Input.Search
                    placeholder="Enter Student ID"
                    onSearch={() => lookupStudent('representativeId', setRepName)}
                    enterButton="Lookup Student"
                  />
                </Form.Item>
                <div style={{ color: '#555', marginTop: -16, marginBottom: 12 }}>{repName}</div>
              </Col>
              <Col span={7}>
                <Form.Item name="termStartDate" label="Term Start Date (任期開始日)">
                  <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                </Form.Item>
              </Col>
              <Col span={7}>
                <Form.Item name="termEndDate" label="Term End Date (任期終了日)">
                  <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                </Form.Item>
              </Col>
            </Row>

            {/* Officers */}
            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="officer1Title" label="Officer 1 Title (役員名1)">
                  <Input placeholder="e.g. Secretary" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="officer1Id" label="Officer 1 Student ID (役員1入力)">
                  <Input.Search
                    placeholder="Student ID"
                    onSearch={() => lookupStudent('officer1Id', setOff1Name)}
                    enterButton="Lookup"
                  />
                </Form.Item>
                <div style={{ color: '#555', marginTop: -16, marginBottom: 12 }}>{off1Name}</div>
              </Col>
              <Col span={6}>
                <Form.Item name="officer2Title" label="Officer 2 Title (役員名2)">
                  <Input placeholder="e.g. Treasurer" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="officer2Id" label="Officer 2 Student ID (役員2入力)">
                  <Input.Search
                    placeholder="Student ID"
                    onSearch={() => lookupStudent('officer2Id', setOff2Name)}
                    enterButton="Lookup"
                  />
                </Form.Item>
                <div style={{ color: '#555', marginTop: -16, marginBottom: 12 }}>{off2Name}</div>
              </Col>
            </Row>

            {/* Support Staff */}
            <h3 style={{ borderBottom: '1px solid #ddd', paddingBottom: 6 }}>Advisors & Coaches (顧問・指導者)</h3>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="advisorName" label="Advisor Faculty Name (顧問氏名)">
                  <Input />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="coachName" label="Director / Head Coach (監督氏名)">
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="outsideInstructor1Name" label="Outside Instructor 1 Name (学外指導者氏名1)">
                  <Input />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="outsideInstructor1Qual" label="Qualification (資格1)">
                  <Input />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="outsideInstructor1Job" label="Occupation (職業1)">
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="outsideInstructor2Name" label="Outside Instructor 2 Name (学外指導者氏名2)">
                  <Input />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="outsideInstructor2Qual" label="Qualification (資格2)">
                  <Input />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="outsideInstructor2Job" label="Occupation (職業2)">
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            {/* Affiliations & Dues */}
            <h3 style={{ borderBottom: '1px solid #ddd', paddingBottom: 6 }}>Affiliations & Dues (加盟団体・会費)</h3>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="affiliatedOrg" label="Affiliated Association (加盟団体)">
                  <Input />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="outsideAffiliation" label="Outside Affiliated Org (学外加盟団体)">
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={4}>
                <Form.Item name="feeMonthly" label="Monthly Fee (会費月額)">
                  <Input type="number" suffix="¥" />
                </Form.Item>
              </Col>
              <Col span={4}>
                <Form.Item name="feeAnnual" label="Annual Fee (会費年額)">
                  <Input type="number" suffix="¥" />
                </Form.Item>
              </Col>
              <Col span={4}>
                <Form.Item name="feeUnion" label="Union Fee (連盟費)">
                  <Input type="number" suffix="¥" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="instructionFee" label="Coaching/Instruction Fee (指導料)">
                  <Input type="number" suffix="¥" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="insurance" label="Insurance (損害保険)">
                  <Input type="number" suffix="¥" />
                </Form.Item>
              </Col>
            </Row>

            {/* Seasonal Activities */}
            <h3 style={{ borderBottom: '1px solid #ddd', paddingBottom: 6 }}>Activities (活動内容)</h3>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="activitySpring" label="Spring Activities (活動内容春)">
                  <Input.TextArea rows={2} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="activitySummer" label="Summer Activities (活動内容夏)">
                  <Input.TextArea rows={2} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="activityAutumn" label="Autumn Activities (活動内容秋)">
                  <Input.TextArea rows={2} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="activityWinter" label="Winter Activities (活動内容冬)">
                  <Input.TextArea rows={2} />
                </Form.Item>
              </Col>
            </Row>

            {/* Other Fields */}
            <h3 style={{ borderBottom: '1px solid #ddd', paddingBottom: 6 }}>Misc / Status (その他・ステータス)</h3>
            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="newsletterName" label="Newsletter Name (機関紙名称)">
                  <Input />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="status" label="Current Status (現在地位)">
                  <Select>
                    {statusOptions.map(opt => <Option key={opt} value={opt}>{opt}</Option>)}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="officerReelectionMonth" label="Officer Re-election Month (役員改選月)">
                  <Input placeholder="e.g. April" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="obCount" label="Alumni/OB Count (OB会人数)">
                  <Input type="number" />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="approvalDate" label="Approval Date (承認日)">
                  <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                </Form.Item>
              </Col>
            </Row>

            {/* Headcounts Matrix (Edit Mode only)
                R221 §fieldRules: these 10 columns are READ-ONLY here — this
                table renders `headcounts` state purely for on-screen
                reference (calculateHeadcounts() re-derives it from the
                current roster each time this club/year is opened) and is
                explicitly excluded from commitSave()'s payload above. The
                system-of-record values are written by ClubsMembers.jsx on
                each membership add/remove/edit, not by this screen. */}
            {actionType === 'update' && (
              <div style={{ marginTop: 20 }}>
                <h3 style={{ borderBottom: '1px solid #ddd', paddingBottom: 6 }}>
                  Roster Counts Matrix (構成会員集計 ※参照用・読取専用)
                </h3>
                <Table
                  columns={headcountColumns}
                  dataSource={headcountData}
                  pagination={false}
                  size="small"
                  bordered
                  style={{ marginBottom: 20, maxWidth: 600 }}
                />
                <div style={{ color: '#666', fontSize: 12, marginBottom: 20 }}>
                  * Read-only (読取専用). Per R221, these totals are not maintained on this screen — they
                  are written by the Member Registration/Update screen (R222) whenever a membership record
                  for the <strong>{selectedYear}</strong> roster is added, removed, or edited.
                </div>
              </div>
            )}

            {/* Operations - Delete option */}
            {actionType === 'update' && (
              <Card style={{ background: '#fff0f0', border: '1px solid #ffccc7', marginBottom: 20 }}>
                <Form.Item name="markDeleted" valuePropName="checked" style={{ marginBottom: 0 }}>
                  <Checkbox>
                    <span style={{ color: '#d9363e', fontWeight: 'bold' }}>
                      Delete (Abolish) this Club Master Record (団体マスタ削除)
                    </span>
                  </Checkbox>
                </Form.Item>
              </Card>
            )}

            {/* Buttons */}
            <div style={{ textAlign: 'right' }}>
              <Space>
                <Button onClick={() => setScreen('SEARCH')} style={{ width: 100 }}>
                  {t('cancel')}
                </Button>
                <Button type="primary" onClick={handleFormSubmit} icon={<CheckCircleOutlined />} style={{ background: '#217645', borderColor: '#217645', width: 180 }}>
                  Confirm Details
                </Button>
              </Space>
            </div>
          </Card>
        </Form>
      )}

      {/* ── SCREEN 3: CONFIRMATION SCREEN ── */}
      {screen === 'CONFIRM' && confirmValues && (
        <Card
          title="Input Confirmation (入力確認)"
          extra={
            <Button onClick={() => setScreen('FORM')} icon={<ArrowLeftOutlined />}>
              ← Back to Edit
            </Button>
          }
        >
          <div style={{ marginBottom: 20, background: '#f6ffed', border: '1px solid #b7eb8f', padding: 12, borderRadius: 4 }}>
            Please review the details below. Click <strong>Save & Complete</strong> to commit changes.
          </div>

          <table className="confirm-table" style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24 }}>
            <tbody>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold', width: '25%' }}>Academic Year (年度)</td>
                <td style={{ padding: 8 }}>{confirmValues.academicYear}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold' }}>Club Code (クラブコード)</td>
                <td style={{ padding: 8 }}>{confirmValues.clubCode}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold' }}>Club Name (クラブ名)</td>
                <td style={{ padding: 8 }}>{confirmValues.clubName}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold' }}>Rep. Leader ID (代表責任者)</td>
                <td style={{ padding: 8 }}>{confirmValues.representativeId} ({repName})</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold' }}>Term Start / End</td>
                <td style={{ padding: 8 }}>
                  {confirmValues.termStartDate ? confirmValues.termStartDate.format('YYYY-MM-DD') : '--'} ~ {confirmValues.termEndDate ? confirmValues.termEndDate.format('YYYY-MM-DD') : '--'}
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold' }}>Officer 1 Title / ID</td>
                <td style={{ padding: 8 }}>{confirmValues.officer1Title || '--'} (ID: {confirmValues.officer1Id || '--'} {off1Name})</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold' }}>Officer 2 Title / ID</td>
                <td style={{ padding: 8 }}>{confirmValues.officer2Title || '--'} (ID: {confirmValues.officer2Id || '--'} {off2Name})</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold' }}>Advisor / Coach Name</td>
                <td style={{ padding: 8 }}>Advisor: {confirmValues.advisorName || '--'} / Coach: {confirmValues.coachName || '--'}</td>
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold' }}>Outside Instructors</td>
                <td style={{ padding: 8 }}>
                  1: {confirmValues.outsideInstructor1Name || '--'} ({confirmValues.outsideInstructor1Qual || '--'}, {confirmValues.outsideInstructor1Job || '--'}) <br />
                  2: {confirmValues.outsideInstructor2Name || '--'} ({confirmValues.outsideInstructor2Qual || '--'}, {confirmValues.outsideInstructor2Job || '--'})
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold' }}>Dues & Fees</td>
                <td style={{ padding: 8 }}>
                  Monthly: ¥{confirmValues.feeMonthly || 0} / Annual: ¥{confirmValues.feeAnnual || 0} / Union: ¥{confirmValues.feeUnion || 0} / Instruction: ¥{confirmValues.instructionFee || 0} / Insurance: ¥{confirmValues.insurance || 0}
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: 8, fontWeight: 'bold' }}>Status (現在地位)</td>
                <td style={{ padding: 8 }}>{confirmValues.status}</td>
              </tr>
              {confirmValues.markDeleted && (
                <tr style={{ background: '#fff0f0', borderBottom: '1px solid #ffccc7' }}>
                  <td style={{ padding: 8, fontWeight: 'bold', color: '#d9363e' }}>Delete Flag (削除対象)</td>
                  <td style={{ padding: 8, color: '#d9363e', fontWeight: 'bold' }}>YES (This record will be deleted)</td>
                </tr>
              )}
            </tbody>
          </table>

          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setScreen('FORM')} style={{ width: 100 }}>
                ← {t('edit')}
              </Button>
              <Button type="primary" onClick={handleConfirmSave} icon={<SaveOutlined />} style={{ background: '#1a50a1', borderColor: '#1a50a1', width: 220 }}>
                {t('save')} & Complete (保存確定)
              </Button>
            </Space>
          </div>
        </Card>
      )}
    </div>
  );
}
