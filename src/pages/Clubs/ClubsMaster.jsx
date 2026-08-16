import React, { useState, useEffect } from 'react';
import { Table, Button, Form, Input, Select, DatePicker, Space, Modal, message, Row, Col, Radio, Checkbox, Card, Tag, Typography, Divider, Alert } from 'antd';
import { SearchOutlined, ArrowLeftOutlined, CheckCircleOutlined, UserOutlined, ClearOutlined, SaveOutlined, TeamOutlined, TrophyOutlined, EnvironmentOutlined, InfoCircleOutlined, EditOutlined, ReadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';

const { Option } = Select;
const { Title, Text, Paragraph } = Typography;

const statusOptions = ['Active (活動中)', 'Suspended (活動休止)', 'Abolished (廃部)'];
const AFFILIATED_ORG_OPTIONS = ['体育会', '自主サークル', '文化団体連合会', '委員会', '県人会', 'その他'];

function PromptFieldsWatcher({ promptForm, clubMastersList }) {
  const actionValue = Form.useWatch('action', promptForm);

  if (actionValue === 'register') {
    return null;
  }

  return (
    <Form.Item
      name="clubCode"
      label={<span style={{ fontWeight: 600 }}>Target Club (対象クラブ)</span>}
      rules={[{ required: true, message: 'Please select a club.' }]}
    >
      <Select
        placeholder="Search or select a club"
        showSearch
        optionFilterProp="children"
        style={{ width: '100%' }}
        size="large"
      >
        {clubMastersList.map(c => (
          <Option key={`${c.clubCode}-${c.academicYear}`} value={c.clubCode}>
            <span style={{ fontWeight: 600, color: '#1677ff', marginRight: 8 }}>{c.clubCode}</span>
            {c.clubName} <Text type="secondary">({c.academicYear || 'All'})</Text>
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

  // Headcount Stats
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

  useEffect(() => {
    const list = mockDb.getClubMasters();
    setClubMastersList(list);
  }, []);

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
      const student = mockDb.getStudentById(m.studentId);
      const isFemale = student?.genderCd === '2';
      const grade = m.grade || student?.grade || 1;

      if (grade === 1) {
        if (isFemale) stats.f1++; else stats.m1++;
        stats.t1++;
        stats.newStudents++;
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
        
        if (existing.representativeId) lookupStudent('representativeId', setRepName);
        if (existing.officer1Id) lookupStudent('officer1Id', setOff1Name);
        if (existing.officer2Id) lookupStudent('officer2Id', setOff2Name);
      }

      calculateHeadcounts(clubCode, academicYear);
    } else {
      mainForm.setFieldsValue({
        academicYear,
        status: 'Active (活動中)',
        termStartDate: dayjs(`${academicYear}-04-01`),
        termEndDate: dayjs(`${academicYear}-03-31`).add(1, 'year'),
      });
    }

    setScreen('FORM');
  };

  const handleFormSubmit = () => {
    mainForm.validateFields().then(values => {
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

  const NULLABLE_ON_9999 = [
    'feeMonthly', 'feeAnnual', 'feeUnion', 'instructionFee',
    'officerReelectionMonth', 'obCount',
  ];
  const apply9999DeleteConvention = (values) => {
    const out = { ...values };
    NULLABLE_ON_9999.forEach((field) => {
      if (String(out[field]) === '9999') out[field] = null;
    });
    if (String(out.officer1Id) === '9999') {
      out.officer1Id = null;
      out.officer1Title = null;
    }
    if (String(out.officer2Id) === '9999') {
      out.officer2Id = null;
      out.officer2Title = null;
    }
    return out;
  };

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

    const valuesWithNulls = actionType === 'update' ? apply9999DeleteConvention(confirmValues) : confirmValues;

    const payload = {
      ...valuesWithNulls,
      termStartDate: confirmValues.termStartDate ? confirmValues.termStartDate.format('YYYY-MM-DD') : null,
      termEndDate: confirmValues.termEndDate ? confirmValues.termEndDate.format('YYYY-MM-DD') : null,
      approvalDate: confirmValues.approvalDate ? confirmValues.approvalDate.format('YYYY-MM-DD') : null,
      ...preservedHeadcounts,
    };

    if (actionType === 'update' && confirmValues.markDeleted) {
      mockDb.deleteClubMaster(payload.clubCode, payload.academicYear);
      message.success('Club master record deleted (abolished).');
    } else {
      mockDb.saveClubMaster(payload);
      message.success(actionType === 'register' ? 'New club master registered.' : 'Club master record updated.');
    }

    const list = mockDb.getClubMasters();
    setClubMastersList(list);
    setScreen('SEARCH');
  };

  const headcountColumns = [
    { title: 'Grade (学年)', dataIndex: 'grade', key: 'grade', width: 140 },
    { title: 'Male (男)', dataIndex: 'male', key: 'male', align: 'right' },
    { title: 'Female (女)', dataIndex: 'female', key: 'female', align: 'right' },
    { title: 'Total (合計)', dataIndex: 'total', key: 'total', align: 'right', render: (val) => <Text strong style={{ color: '#1677ff' }}>{val}</Text> }
  ];

  const headcountData = [
    { key: 1, grade: '1st Year (1年)', male: headcounts.m1, female: headcounts.f1, total: headcounts.t1 },
    { key: 2, grade: '2nd Year (2年)', male: headcounts.m2, female: headcounts.f2, total: headcounts.t2 },
    { key: 3, grade: '3rd Year (3年)', male: headcounts.m3, female: headcounts.f3, total: headcounts.t3 },
    { key: 4, grade: '4th Year (4年)', male: headcounts.m4, female: headcounts.f4, total: headcounts.t4 },
    { key: 5, grade: 'Total (合計)', male: headcounts.m1+headcounts.m2+headcounts.m3+headcounts.m4, female: headcounts.f1+headcounts.f2+headcounts.f3+headcounts.f4, total: headcounts.total }
  ];

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', paddingBottom: 40 }}>
      {/* ── Modern Hero Banner Header ── */}
      <div style={{
        background: 'linear-gradient(135deg, #10239e 0%, #1677ff 50%, #0958d9 100%)',
        borderRadius: 12,
        padding: '20px 24px',
        marginBottom: 24,
        color: '#fff',
        boxShadow: '0 8px 24px rgba(22, 119, 255, 0.25)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <Tag color="#ffffff22" style={{ color: '#fff', borderColor: 'transparent', fontWeight: 600 }}>R221</Tag>
            <Text style={{ color: '#e6f4ff', fontSize: 13, fontWeight: 500 }}>{t('cm_subtitle')}</Text>
          </div>
          <Title level={3} style={{ color: '#fff', margin: 0, fontWeight: 700 }}>
            <TrophyOutlined style={{ marginRight: 10 }} />
            {t('cm_title')}
          </Title>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Tag color="gold" style={{ padding: '4px 12px', fontSize: 13, borderRadius: 20, fontWeight: 600 }}>
            {clubMastersList.length} Records
          </Tag>
        </div>
      </div>

      {/* ── SCREEN 1: SEARCH / PROMPT SELECTION ── */}
      {screen === 'SEARCH' && (
        <Row gutter={[24, 24]}>
          <Col xs={24} lg={15}>
            <Card
              title={
                <Space style={{ fontSize: 16, fontWeight: 600 }}>
                  <SearchOutlined style={{ color: '#1677ff' }} />
                  {t('cm_targetSelection')}
                </Space>
              }
              bordered={false}
              style={{
                boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
                borderRadius: 12
              }}
            >
              <Form
                form={promptForm}
                layout="vertical"
                initialValues={{ academicYear: '2026', action: 'update' }}
                onFinish={handlePromptSubmit}
              >
                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="academicYear"
                      label={<span style={{ fontWeight: 600 }}>{t('cm_targetAcademicYear')}</span>}
                      rules={[{ required: true, message: t('targetYearRequired') }]}
                    >
                      <Select size="large" style={{ width: '100%' }}>
                        <Option value="2026">2026</Option>
                        <Option value="2025">2025</Option>
                        <Option value="2024">2024</Option>
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="action"
                      label={<span style={{ fontWeight: 600 }}>{t('cm_operationType')}</span>}
                      rules={[{ required: true }]}
                    >
                      <Radio.Group buttonStyle="solid" size="large" style={{ width: '100%', display: 'flex' }}>
                        <Radio.Button value="update" style={{ flex: 1, textAlign: 'center' }}>
                          <EditOutlined /> {t('cm_editDelete')}
                        </Radio.Button>
                        <Radio.Button value="register" style={{ flex: 1, textAlign: 'center' }}>
                          <SaveOutlined /> {t('cm_newRegister')}
                        </Radio.Button>
                      </Radio.Group>
                    </Form.Item>
                  </Col>
                </Row>

                <PromptFieldsWatcher promptForm={promptForm} clubMastersList={clubMastersList} />

                <Divider style={{ margin: '16px 0 24px 0' }} />

                <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    size="large"
                    icon={<SearchOutlined />}
                    style={{
                      borderRadius: 8,
                      paddingInline: 32,
                      fontWeight: 600,
                      boxShadow: '0 4px 12px rgba(22, 119, 255, 0.3)'
                    }}
                  >
                    {t('cm_proceedDetails')}
                  </Button>
                </Form.Item>
              </Form>
            </Card>
          </Col>

          <Col xs={24} lg={9}>
            <Card
              title={<span style={{ fontWeight: 600 }}>Quick Club Overview (概要)</span>}
              bordered={false}
              style={{
                boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
                borderRadius: 12,
                height: '100%'
              }}
            >
              <Paragraph type="secondary" style={{ fontSize: 13 }}>
                Select an academic year and target club to maintain master records (officers, fees, activities, status).
              </Paragraph>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
                {clubMastersList.slice(0, 5).map(c => (
                  <div key={`${c.clubCode}-${c.academicYear}`} style={{
                    padding: '12px 16px',
                    background: '#f8fafc',
                    borderRadius: 8,
                    border: '1px solid #f1f5f9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <Text strong style={{ display: 'block', fontSize: 14 }}>{c.clubName}</Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>{c.clubCode} • Year {c.academicYear}</Text>
                    </div>
                    <Tag color={c.clubType?.startsWith('Sports') ? 'blue' : 'green'}>
                      {c.clubType?.split(' ')[0] || c.clubType}
                    </Tag>
                  </div>
                ))}
              </div>
            </Card>
          </Col>
        </Row>
      )}

      {/* ── SCREEN 2: REGISTRATION / EDIT FORM ── */}
      {screen === 'FORM' && (
        <Form form={mainForm} layout="vertical" onFinish={handleFormSubmit}>
          <Card
            bordered={false}
            style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.06)', borderRadius: 12 }}
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Tag color={actionType === 'register' ? 'green' : 'blue'} style={{ fontSize: 13, padding: '4px 10px' }}>
                  {actionType === 'register' ? 'New Registration (新規登録)' : 'Update / Delete (更新・削除)'}
                </Tag>
                <span style={{ fontSize: 16, fontWeight: 700 }}>Academic Year: {selectedYear}</span>
              </div>
            }
            extra={
              <Button onClick={() => setScreen('SEARCH')} icon={<ArrowLeftOutlined />} style={{ borderRadius: 6 }}>
                Back to Prompt
              </Button>
            }
          >
            {/* Basic Info Section */}
            <Card type="inner" title={<Text strong><InfoCircleOutlined /> Basic Identification (基本識別情報)</Text>} style={{ marginBottom: 24, borderRadius: 8 }}>
              <Row gutter={16}>
                <Col xs={24} sm={6}>
                  <Form.Item name="academicYear" label="Academic Year (年度)">
                    <Input disabled style={{ fontWeight: 600 }} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={6}>
                  <Form.Item
                    name="clubCode"
                    label="Club Code (クラブコード)"
                    rules={[{ required: true, message: t('clubCodeRequired') }]}
                  >
                    <Input disabled={actionType === 'update'} placeholder="e.g. SP009" style={{ fontWeight: 600 }} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="clubName"
                    label="Club Name (クラブ名)"
                    rules={[{ required: true, message: t('clubNameRequired') }]}
                  >
                    <Input placeholder="e.g. Volleyball Club (バレーボール部)" size="large" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            {/* Representative & Terms */}
            <Card type="inner" title={<Text strong><UserOutlined /> Representative & Terms (代表者・任期)</Text>} style={{ marginBottom: 24, borderRadius: 8 }}>
              <Row gutter={16}>
                <Col xs={24} md={10}>
                  <Form.Item
                    name="representativeId"
                    label="Rep. Leader Student ID (代表責任者)"
                    rules={[{ required: true, message: t('representativeIdRequired') }]}
                  >
                    <Input.Search
                      placeholder="Enter Student ID"
                      onSearch={() => lookupStudent('representativeId', setRepName)}
                      enterButton={<Button type="primary">Lookup</Button>}
                    />
                  </Form.Item>
                  {repName && (
                    <Alert message={repName} type="info" showIcon style={{ marginTop: -8, marginBottom: 16 }} />
                  )}
                </Col>
                <Col xs={12} md={7}>
                  <Form.Item name="termStartDate" label="Term Start Date (任期開始日)">
                    <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                  </Form.Item>
                </Col>
                <Col xs={12} md={7}>
                  <Form.Item name="termEndDate" label="Term End Date (任期終了日)">
                    <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={6}>
                  <Form.Item name="officer1Title" label="Officer 1 Title (役員名1)">
                    <Input placeholder="e.g. Secretary" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={6}>
                  <Form.Item
                    name="officer1Id"
                    label="Officer 1 Student ID (役員1)"
                    tooltip={actionType === 'update' ? 'Enter "9999" to clear this officer on save.' : undefined}
                  >
                    <Input.Search
                      placeholder={actionType === 'update' ? 'ID (or 9999)' : 'Student ID'}
                      onSearch={() => lookupStudent('officer1Id', setOff1Name)}
                      enterButton="Lookup"
                    />
                  </Form.Item>
                  {off1Name && <Alert message={off1Name} type="info" style={{ marginTop: -8, marginBottom: 12, padding: '4px 8px', fontSize: 12 }} />}
                </Col>
                <Col xs={24} sm={6}>
                  <Form.Item name="officer2Title" label="Officer 2 Title (役員名2)">
                    <Input placeholder="e.g. Treasurer" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={6}>
                  <Form.Item
                    name="officer2Id"
                    label="Officer 2 Student ID (役員2)"
                    tooltip={actionType === 'update' ? 'Enter "9999" to clear this officer on save.' : undefined}
                  >
                    <Input.Search
                      placeholder={actionType === 'update' ? 'ID (or 9999)' : 'Student ID'}
                      onSearch={() => lookupStudent('officer2Id', setOff2Name)}
                      enterButton="Lookup"
                    />
                  </Form.Item>
                  {off2Name && <Alert message={off2Name} type="info" style={{ marginTop: -8, marginBottom: 12, padding: '4px 8px', fontSize: 12 }} />}
                </Col>
              </Row>
            </Card>

            {/* Advisors & Coaches */}
            <Card type="inner" title={<Text strong><TeamOutlined /> Advisors & Coaches (顧問・指導者)</Text>} style={{ marginBottom: 24, borderRadius: 8 }}>
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item name="advisorName" label="Advisor Faculty Name (顧問氏名)">
                    <Input placeholder="Faculty Advisor Name" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="coachName" label="Head Coach / Director (監督氏名)">
                    <Input placeholder="Director Name" />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={16}>
                <Col xs={24} sm={8}>
                  <Form.Item name="outsideInstructor1Name" label="Outside Instructor 1 (学外指導者1)">
                    <Input />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={8}>
                  <Form.Item name="outsideInstructor1Qual" label="Qualification 1 (資格1)">
                    <Input />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={8}>
                  <Form.Item name="outsideInstructor1Job" label="Occupation 1 (職業1)">
                    <Input />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={16}>
                <Col xs={24} sm={8}>
                  <Form.Item name="outsideInstructor2Name" label="Outside Instructor 2 (学外指導者2)">
                    <Input />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={8}>
                  <Form.Item name="outsideInstructor2Qual" label="Qualification 2 (資格2)">
                    <Input />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={8}>
                  <Form.Item name="outsideInstructor2Job" label="Occupation 2 (職業2)">
                    <Input />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            {/* Affiliations & Financial Dues */}
            <Card type="inner" title={<Text strong><ReadOutlined /> Affiliations & Dues (加盟団体・会費)</Text>} style={{ marginBottom: 24, borderRadius: 8 }}>
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="affiliatedOrg"
                    label="Affiliated Category (加盟団体)"
                    tooltip="Fixed category per R221 I23"
                  >
                    <Select placeholder="Select category" allowClear size="large">
                      {AFFILIATED_ORG_OPTIONS.map(opt => <Option key={opt} value={opt}>{opt}</Option>)}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="outsideAffiliation"
                    label="Outside Affiliated Org Name (学外加盟団体)"
                    tooltip="Free text, max 20 characters (R221 I24)"
                  >
                    <Input maxLength={20} placeholder="e.g. Kanto Football Association" size="large" />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={16}>
                <Col xs={12} sm={5}>
                  <Form.Item name="feeMonthly" label="Monthly Fee (月額)" tooltip={actionType === 'update' ? 'Enter 9999 to clear.' : undefined}>
                    <Input type="number" prefix="¥" />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={5}>
                  <Form.Item name="feeAnnual" label="Annual Fee (年額)" tooltip={actionType === 'update' ? 'Enter 9999 to clear.' : undefined}>
                    <Input type="number" prefix="¥" />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={4}>
                  <Form.Item name="feeUnion" label="Union Fee (連盟費)" tooltip={actionType === 'update' ? 'Enter 9999 to clear.' : undefined}>
                    <Input type="number" prefix="¥" />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={5}>
                  <Form.Item name="instructionFee" label="Coaching Fee (指導料)" tooltip={actionType === 'update' ? 'Enter 9999 to clear.' : undefined}>
                    <Input type="number" prefix="¥" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={5}>
                  <Form.Item name="insurance" label="Insurance (損害保険)">
                    <Input type="number" prefix="¥" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            {/* Activities & Status */}
            <Card type="inner" title={<Text strong><EnvironmentOutlined /> Activities & Status (活動内容・ステータス)</Text>} style={{ marginBottom: 24, borderRadius: 8 }}>
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item name="activitySpring" label="Spring Activities (春)">
                    <Input.TextArea rows={2} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="activitySummer" label="Summer Activities (夏)">
                    <Input.TextArea rows={2} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="activityAutumn" label="Autumn Activities (秋)">
                    <Input.TextArea rows={2} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="activityWinter" label="Winter Activities (冬)">
                    <Input.TextArea rows={2} />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={16}>
                <Col xs={24} sm={8}>
                  <Form.Item name="status" label="Current Status (現在地位)">
                    <Select size="large">
                      {statusOptions.map(opt => <Option key={opt} value={opt}>{opt}</Option>)}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={12} sm={8}>
                  <Form.Item name="officerReelectionMonth" label="Re-election Month (改選月)">
                    <Input placeholder="e.g. April" />
                  </Form.Item>
                </Col>
                <Col xs={12} sm={8}>
                  <Form.Item name="approvalDate" label="Approval Date (承認日)">
                    <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            {/* Headcounts Matrix */}
            {actionType === 'update' && (
              <Card type="inner" title={<Text strong>Roster Counts Matrix (構成会員集計 ※参照用・読取専用)</Text>} style={{ marginBottom: 24, borderRadius: 8, background: '#fafafa' }}>
                <Table
                  columns={headcountColumns}
                  dataSource={headcountData}
                  pagination={false}
                  size="small"
                  bordered
                  style={{ maxWidth: 650, background: '#fff' }}
                />
                <Text type="secondary" style={{ fontSize: 12, marginTop: 8, display: 'block' }}>
                  * Read-only. Maintained automatically by the Member Registration/Update screen (R222).
                </Text>
              </Card>
            )}

            {/* Delete Option */}
            {actionType === 'update' && (
              <Alert
                type="error"
                showIcon
                style={{ marginBottom: 24, borderRadius: 8 }}
                message={
                  <Form.Item name="markDeleted" valuePropName="checked" style={{ marginBottom: 0 }}>
                    <Checkbox>
                      <Text danger strong>Abolish / Delete this Club Master Record (団体マスタ削除)</Text>
                    </Checkbox>
                  </Form.Item>
                }
              />
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16 }}>
              <Button size="large" onClick={() => setScreen('SEARCH')} style={{ borderRadius: 8, minWidth: 120 }}>
                {t('cancel')}
              </Button>
              <Button type="primary" size="large" onClick={handleFormSubmit} icon={<CheckCircleOutlined />} style={{ borderRadius: 8, minWidth: 180, fontWeight: 600, background: '#217645', borderColor: '#217645' }}>
                Confirm & Review
              </Button>
            </div>
          </Card>
        </Form>
      )}

      {/* ── SCREEN 3: CONFIRMATION SCREEN ── */}
      {screen === 'CONFIRM' && confirmValues && (
        <Card
          bordered={false}
          style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.06)', borderRadius: 12 }}
          title={<Title level={4} style={{ margin: 0 }}>Input Confirmation (入力確認)</Title>}
          extra={
            <Button onClick={() => setScreen('FORM')} icon={<ArrowLeftOutlined />}>
              Back to Edit
            </Button>
          }
        >
          <Alert
            message="Please review the details below carefully before committing changes to the database."
            type="info"
            showIcon
            style={{ marginBottom: 24, borderRadius: 8 }}
          />

          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col xs={24} sm={12} lg={8}>
              <Card size="small" title="Academic Year" style={{ background: '#f8fafc' }}>
                <Text strong style={{ fontSize: 16 }}>{confirmValues.academicYear}</Text>
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Card size="small" title="Club Code" style={{ background: '#f8fafc' }}>
                <Text strong style={{ fontSize: 16, color: '#1677ff' }}>{confirmValues.clubCode}</Text>
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={8}>
              <Card size="small" title="Club Name" style={{ background: '#f8fafc' }}>
                <Text strong style={{ fontSize: 16 }}>{confirmValues.clubName}</Text>
              </Card>
            </Col>
          </Row>

          <Card type="inner" title="Details Summary" style={{ marginBottom: 24, borderRadius: 8 }}>
            <Row gutter={[16, 12]}>
              <Col span={12}><Text type="secondary">Representative Leader ID:</Text></Col>
              <Col span={12}><Text strong>{confirmValues.representativeId} ({repName || 'N/A'})</Text></Col>
              
              <Col span={12}><Text type="secondary">Term Dates:</Text></Col>
              <Col span={12}><Text strong>{confirmValues.termStartDate ? confirmValues.termStartDate.format('YYYY-MM-DD') : '--'} ~ {confirmValues.termEndDate ? confirmValues.termEndDate.format('YYYY-MM-DD') : '--'}</Text></Col>

              <Col span={12}><Text type="secondary">Officer 1:</Text></Col>
              <Col span={12}><Text>{confirmValues.officer1Title || '--'} (ID: {confirmValues.officer1Id || '--'})</Text></Col>

              <Col span={12}><Text type="secondary">Officer 2:</Text></Col>
              <Col span={12}><Text>{confirmValues.officer2Title || '--'} (ID: {confirmValues.officer2Id || '--'})</Text></Col>

              <Col span={12}><Text type="secondary">Status:</Text></Col>
              <Col span={12}><Tag color="blue">{confirmValues.status}</Tag></Col>

              {confirmValues.markDeleted && (
                <>
                  <Col span={12}><Text type="secondary" style={{ color: '#ff4d4f' }}>Delete Action:</Text></Col>
                  <Col span={12}><Tag color="error">YES - Deleting Record</Tag></Col>
                </>
              )}
            </Row>
          </Card>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16 }}>
            <Button size="large" onClick={() => setScreen('FORM')} style={{ borderRadius: 8 }}>
              ← Edit Fields
            </Button>
            <Button
              type="primary"
              size="large"
              icon={<SaveOutlined />}
              onClick={commitSave}
              style={{
                borderRadius: 8,
                paddingInline: 32,
                fontWeight: 600,
                background: confirmValues.markDeleted ? '#ff4d4f' : '#1677ff',
                borderColor: confirmValues.markDeleted ? '#ff4d4f' : '#1677ff'
              }}
            >
              {confirmValues.markDeleted ? 'Confirm Delete' : 'Save & Complete'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
