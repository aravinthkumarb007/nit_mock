import React, { useState, useEffect } from 'react';
import { Form, Input, Select, Button, Table, Space, Row, Col, Typography, message, Divider, Checkbox, Descriptions, Alert } from 'antd';
import { SearchOutlined, ClearOutlined, PlusOutlined, AreaChartOutlined, ArrowLeftOutlined, SaveOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { mockDb, DISEASE_CATEGORIES } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave, confirmDelete } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import InfoAlert from './components/InfoAlert';
import FlowSteps from './components/FlowSteps';
import { contentMaxWidth, space } from './components/tokens';
import { computeFiscalYear, fiscalYearOptions, VISIT_SORT_OPTIONS, sortVisits, resolveStudentIdentity } from './visitLogic';

const { Title, Paragraph, Text } = Typography;

// The two identity fields shown while looking up a student and again at the
// top of the add/edit form are the exact same four fields — kept as one
// local component so both spots can never visually drift apart.
function StudentIdentityStrip({ student, column = 2, style }) {
  return (
    <Descriptions bordered size="small" column={column} style={style}>
      <Descriptions.Item label="Student ID">{student.id}</Descriptions.Item>
      <Descriptions.Item label="Name">{student.lastName} {student.firstName}</Descriptions.Item>
      <Descriptions.Item label="Grade">{student.grade}年</Descriptions.Item>
      <Descriptions.Item label="Gender">{student.genderCd === '1' ? '男性 (Male)' : '女性 (Female)'}</Descriptions.Item>
    </Descriptions>
  );
}

export default function ClinicVisits() {
  const { t } = useLanguage();
  const [filtered, setFiltered] = useState([]);

  // Flow State
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'add_search' | 'add_input' | 'edit' | 'confirm' | 'summary'
  const [editingVisitId, setEditingVisitId] = useState(null);

  // Search parameters for main list — R20 02.プロンプト設計 P01-P07. P01
  // (年度/fiscal year) is a DERIVED value computed from 日付 via the April 1
  // cutover rule, distinct from P02 (年月, plain YYYYMM) and P03 (年月日,
  // plain YYYYMMDD) — previously this screen only had 2 of the 3 documented
  // date-granularity filters (year-textbox + year-month + date, but the
  // "year" textbox was matching literally against the date string rather
  // than the fiscal-year-aware value P01 actually represents).
  const [searchFiscalYear, setSearchFiscalYear] = useState('');
  const [searchYearMonth, setSearchYearMonth] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  const [searchDiseaseName, setSearchDiseaseName] = useState('');
  const [searchStudentId, setSearchStudentId] = useState('');
  // P07 — 8-option sort dropdown (date/student-ID/name/diagnosis-name, each
  // asc/desc); added in v1.2 (ticket H-C-00116). Previously this screen only
  // offered 2 of the 8 documented options (date asc/desc).
  const [sortOrder, setSortOrder] = useState('date_desc');

  // Registration wizard parameters
  const [studentSearchId, setStudentSearchId] = useState('');
  const [tempStudent, setTempStudent] = useState(null);
  // I01/R01: inline red error text for an invalid student ID lookup on the
  // New Registration flow, per the documented "※無効な学籍番号です※" message.
  const [studentLookupError, setStudentLookupError] = useState('');
  const [formData, setFormData] = useState({
    studentId: '',
    date: '',
    time: '',
    category: '血圧検尿身体測定',
    symptom: '',
    // R20 result column R07 (病名, Disease Name) — 064_T_利用情報.disease_name
    // is a distinct column from both 症状/symptom and 病名分類/category. This
    // field was entirely absent from the form before (only a combined
    // symptom/treatment column existed in the list view).
    diseaseName: '',
    treatment: '',
    docNotes: '',
    sign: '',
    deleteRecord: false
  });

  const loadVisits = () => {
    const list = mockDb.getClinicVisits();
    setFiltered(sortVisits(list, 'date_desc'));
  };

  useEffect(() => {
    loadVisits();
  }, []);

  const getStudentName = (studentId) => {
    const student = mockDb.getStudents().find(s => s.id === studentId);
    return student ? `${student.lastName} ${student.firstName}` : '';
  };

  const handleSearch = () => {
    let list = mockDb.getClinicVisits();

    // P01 — fiscal year (derived from 日付 via the April 1 cutover rule),
    // distinct from a plain calendar-year match.
    if (searchFiscalYear) {
      list = list.filter(v => String(computeFiscalYear(v.date)) === String(searchFiscalYear));
    }
    if (searchYearMonth) {
      const ym = searchYearMonth.replace(/\//g, '-');
      list = list.filter(v => v.date.includes(ym));
    }
    if (searchDate) {
      const dt = searchDate.replace(/\//g, '-');
      list = list.filter(v => v.date === dt);
    }
    // P06 — student ID filter. Spec (v1.3/H-C-00130) resolves this through
    // the internal DB学籍番号/DB学生分類CD pair rather than matching the
    // display ID directly; mockData has no separate DB-internal id, so this
    // is the display-ID match with the resolution documented as a gap (see
    // visitLogic.resolveStudentIdentity).
    if (searchStudentId) {
      list = list.filter(v => v.studentId.includes(searchStudentId));
    }
    // P04 — category, sourced from master 064_TBL_病名分類 (placeholder
    // values pending the real master — see DISEASE_CATEGORIES in mockData.js).
    if (searchCategory) {
      list = list.filter(v => v.category.includes(searchCategory));
    }
    // P05 — diagnosis name, explicit "contains"/substring match per spec
    // (not exact match). Also still checks symptom/treatment text so
    // existing records without a diseaseName value remain searchable.
    if (searchDiseaseName) {
      list = list.filter(v =>
        (v.diseaseName && v.diseaseName.includes(searchDiseaseName)) ||
        (v.symptom && v.symptom.includes(searchDiseaseName)) ||
        (v.treatment && v.treatment.includes(searchDiseaseName))
      );
    }

    setFiltered(sortVisits(list, sortOrder, getStudentName));
  };

  const handleClear = () => {
    setSearchFiscalYear('');
    setSearchYearMonth('');
    setSearchDate('');
    setSearchCategory('');
    setSearchDiseaseName('');
    setSearchStudentId('');
    setSortOrder('date_desc');
    loadVisits();
  };

  // Add flow student lookup
  const handleStudentLookup = () => {
    setStudentLookupError('');
    if (!studentSearchId) {
      message.error('Please enter a student ID. (学籍番号を入力してください。)');
      return;
    }
    const student = mockDb.getStudents().find(s => s.id === studentSearchId);
    if (!student) {
      // I01/R01: an invalid lookup is documented as a persistent inline red
      // error next to the field (※無効な学籍番号です※), not just a
      // transient toast — this was previously only a message.error() toast
      // with different English-only wording, so the documented error text
      // never actually appeared on screen.
      setStudentLookupError('※無効な学籍番号です※ (Invalid Student ID)');
      setTempStudent(null);
      return;
    }
    setTempStudent(student);
  };

  const proceedToAddInput = () => {
    if (!tempStudent) return;
    setFormData({
      studentId: tempStudent.id,
      date: new Date().toISOString().slice(0, 10),
      // I06/R06 format is HH:MM:SS - previously sliced to HH:MM only (no
      // seconds), which didn't match the documented default-to-system-time
      // format.
      time: new Date().toTimeString().slice(0, 8),
      category: '血圧検尿身体測定',
      symptom: '',
      diseaseName: '',
      treatment: '',
      docNotes: '',
      sign: '',
      deleteRecord: false
    });
    setViewMode('add_input');
  };

  // Switch to edit mode
  const startEdit = (visit) => {
    const student = mockDb.getStudents().find(s => s.id === visit.studentId);
    setTempStudent(student);
    setEditingVisitId(visit.id);
    setFormData({
      studentId: visit.studentId,
      date: visit.date,
      time: visit.time,
      category: visit.category,
      symptom: visit.symptom || '',
      diseaseName: visit.diseaseName || '',
      treatment: visit.treatment || '',
      docNotes: visit.docNotes || '',
      sign: visit.sign || '',
      deleteRecord: false
    });
    setViewMode('edit');
  };

  // Confirm input
  const handleConfirm = () => {
    if (!formData.symptom || !formData.treatment) {
      message.error('Please fill in disease/symptoms and treatment. (病名・症状と処置内容を入力してください。)');
      return;
    }
    setViewMode('confirm');
  };

  // Module 3 importExportRules ("R21's design doc added a Delete checkbox
  // to its Update screen in a 2024 revision..."): CONFIRMED documentation
  // gap — the Node.js backend payload spec for this screen (R21, Medical
  // Room Usage Registration/Update) was never updated to say how a delete
  // request should differ from a normal save request. This mock guesses at
  // a shape (deleteRecord flag routes to mockDb.deleteClinicVisit instead of
  // mockDb.saveClinicVisit below) but that shape is NOT sourced from any
  // design document — it needs client/backend-team confirmation before this
  // is treated as the real contract. See
  // src/businessRules/healthManagement.js -> 'checkup-ops' screen,
  // importExportRules + openQuestions.
  // Commit to DB
  const handleSave = () => {
    if (formData.deleteRecord) {
      confirmDelete({
        t,
        itemLabel: `${formData.studentId} ${formData.date}`,
        onOk: doSave,
      });
    } else {
      confirmSave({
        t,
        detail: editingVisitId ? 'Save changes to this consultation record?' : 'Register this new consultation record?',
        onOk: doSave,
      });
    }
  };

  const doSave = () => {
    if (formData.deleteRecord) {
      if (editingVisitId) {
        mockDb.deleteClinicVisit(editingVisitId);
        message.success('Clinic consultation record deleted. (医務室利用状況を削除しました。)');
      }
    } else {
      const visitObj = {
        id: editingVisitId || undefined,
        studentId: formData.studentId,
        date: formData.date,
        time: formData.time,
        category: formData.category,
        symptom: formData.symptom,
        diseaseName: formData.diseaseName,
        treatment: formData.treatment,
        docNotes: formData.docNotes,
        sign: formData.sign
      };
      mockDb.saveClinicVisit(visitObj);
      message.success(editingVisitId ? 'Clinic consultation record updated. (医務室利用状況を更新しました。)' : 'Clinic consultation record added. (医務室利用状況を登録しました。)');
    }

    // Reset and return
    setEditingVisitId(null);
    setTempStudent(null);
    setViewMode('list');
    loadVisits();
  };

  // Generate dynamic aggregate stats (April to March)
  const getStatsData = () => {
    const list = mockDb.getClinicVisits();
    const categories = ['血圧検尿身体測定', '内科相談', '応急処置'];
    const months = ['04', '05', '06', '07', '08', '09', '10', '11', '12', '01', '02', '03'];

    const matrix = {};
    categories.forEach(cat => {
      matrix[cat] = {};
      months.forEach(m => {
        matrix[cat][m] = 0;
      });
      matrix[cat]['total'] = 0;
    });

    matrix['grand_total'] = {};
    months.forEach(m => {
      matrix['grand_total'][m] = 0;
    });
    matrix['grand_total']['total'] = 0;

    list.forEach(v => {
      const m = v.date ? v.date.split('-')[1] : null; // Month component e.g. "05"
      const catName = v.category || '内科相談';
      const cat = categories.find(c => catName.includes(c));
      if (cat && m && months.includes(m)) {
        matrix[cat][m] += 1;
        matrix[cat]['total'] += 1;
        matrix['grand_total'][m] += 1;
        matrix['grand_total']['total'] += 1;
      }
    });

    return matrix;
  };

  const stats = getStatsData();

  // List View Columns — R20 (医務室利用状況一覧) result table, "03. レポート設計"
  // sheet, columns R01-R08. Rebuilt to match that spec exactly, in order:
  //   R01 日付 (Visit Date)            - 064_T_利用情報.日付, drill-through (D01)
  //   R02 時間 (Visit Time)            - 064_T_利用情報.時間, sorted DESC by default
  //   R03 学籍番号 (Display Student ID) - 002_学籍番号管理MST.表示学籍番号
  //   R04 学年 (Grade)                 - hidden from output (internal reference only)
  //   R05 氏名 (Student Name Kanji)    - 氏名姓(漢) + " " + 氏名名(漢)
  //   R06 分類 (Disease Category)      - 064_T_利用情報.病名分類
  //   R07 病名 (Disease Name)          - 064_T_利用情報.病名
  //   R08 サイン (Staff Signature)     - staff member who treated the student
  // Previously R06/R07 were collapsed into one truncated/merged "Disease/
  // Symptom" column (showing category's first word, then symptom-or-
  // treatment text) with no distinct 病名 column at all, and the columns
  // were not in R01-R08 order (Name preceded Category, and Sign was last
  // rather than following 病名 as R08). R04 (学年) is intentionally NOT
  // rendered as a column — the design doc marks it hidden/internal-only.
  const listColumns = [
    {
      // R01: hyperlinked drill-through (D01). This mock's existing
      // edit-on-click affordance is kept as the drill-through's stand-in
      // (no separate drill-through target is documented beyond "goes to
      // Update", which this mock's edit flow already covers).
      title: 'Date (日付)',
      dataIndex: 'date',
      key: 'date',
      render: (text, record) => (
        <Button type="link" icon={<EditOutlined />} onClick={() => startEdit(record)} style={{ padding: 0 }}>
          {text ? text.replace(/-/g, '/') : ''}
        </Button>
      )
    },
    { title: 'Time (時間)', dataIndex: 'time', key: 'time' }, // R02
    { title: 'Student ID (学籍番号)', dataIndex: 'studentId', key: 'studentId' }, // R03
    // R04 学年 (Grade) - hidden from output per the design doc; no column here.
    { title: 'Name (氏名)', key: 'name', render: (_, r) => getStudentName(r.studentId) }, // R05
    { title: 'Category (分類)', dataIndex: 'category', key: 'category' }, // R06 (病名分類, full value - no longer truncated to the first word)
    { title: 'Disease Name (病名)', dataIndex: 'diseaseName', key: 'diseaseName', render: v => v || '-' }, // R07
    { title: 'Sign (サイン)', dataIndex: 'sign', key: 'sign' } // R08
  ];

  // Aggregation View Columns
  const monthsList = ['04', '05', '06', '07', '08', '09', '10', '11', '12', '01', '02', '03'];
  const monthNames = {
    '04': '4月', '05': '5月', '06': '6月', '07': '7月', '08': '8月', '09': '9月',
    '10': '10月', '11': '11月', '12': '12月', '01': '1月', '02': '2月', '03': '3月'
  };

  const summaryColumns = [
    { title: 'Category (分類)', dataIndex: 'category', key: 'category', fixed: 'left', width: 220 },
    ...monthsList.map(m => ({
      title: monthNames[m],
      dataIndex: m,
      key: m,
      align: 'center'
    })),
    { title: 'Total (合計)', dataIndex: 'total', key: 'total', align: 'center', fixed: 'right', render: t => <strong>{t}</strong> }
  ];

  const summaryData = [
    { key: '1', category: 'BP/Urine/Physical (血圧検尿身体測定)', ...stats['血圧検尿身体測定'] },
    { key: '2', category: 'Internal Consult (内科相談)', ...stats['内科相談'] },
    { key: '3', category: 'First Aid (応急処置)', ...stats['応急処置'] },
    { key: '4', category: 'Total (合計)', ...stats['grand_total'] }
  ];

  // Read-only orientation strip for the add / edit wizards. The two flows
  // share a "Confirm & Save" endpoint but differ on whether a student-lookup
  // step precedes it — computed here, never written back to viewMode.
  const isEditFlow = Boolean(editingVisitId);
  const addFlowSteps = [{ title: 'Find Student' }, { title: 'Enter Details' }, { title: 'Confirm & Save' }];
  const editFlowSteps = [{ title: 'Enter Details' }, { title: 'Confirm & Save' }];
  const flowStepsFor = (mode) => {
    if (isEditFlow) {
      if (mode === 'edit') return { steps: editFlowSteps, current: 0 };
      if (mode === 'confirm') return { steps: editFlowSteps, current: 1 };
      return null;
    }
    if (mode === 'add_search') return { steps: addFlowSteps, current: 0 };
    if (mode === 'add_input') return { steps: addFlowSteps, current: 1 };
    if (mode === 'confirm') return { steps: addFlowSteps, current: 2 };
    return null;
  };
  const currentFlowSteps = flowStepsFor(viewMode);

  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Title level={2}>Medical Office Usage Ledger (R20/R21)</Title>
          <Paragraph>
            Log daily infirmary visits, trace student check-in records, and run real-time symptom tallies.
          </Paragraph>
        </div>
      </div>

      {currentFlowSteps && <FlowSteps {...currentFlowSteps} />}

      {/* 1. Global list view */}
      {viewMode === 'list' && (
        <div>
          <SectionCard title="Search Logs">
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={8} md={5}>
                {/* P01 — fiscal year, DERIVED from 日付 via the April 1
                    cutover (a visit on 2026/3/20 is fiscal year 2025), not a
                    literal 4-digit prefix match. Distinct from P02/P03 below. */}
                <Form.Item label="Fiscal Year (年度)" style={{ margin: 0 }}>
                  <Select allowClear placeholder="All" value={searchFiscalYear || undefined} onChange={(v) => setSearchFiscalYear(v || '')} style={{ width: '100%' }}>
                    {fiscalYearOptions().map((fy) => <Select.Option key={fy} value={String(fy)}>{fy}</Select.Option>)}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={16} md={9}>
                <Form.Item label="Year-Month / Date (年月・年月日)" style={{ margin: 0 }}>
                  <Space.Compact style={{ width: '100%' }}>
                    <Input style={{ width: '50%' }} placeholder="Year-Month e.g. 2026-05" value={searchYearMonth} onChange={e => setSearchYearMonth(e.target.value)} />
                    <Input style={{ width: '50%' }} placeholder="Date e.g. 2026-05-12" value={searchDate} onChange={e => setSearchDate(e.target.value)} />
                  </Space.Compact>
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={5}>
                <Form.Item label="Student ID (学籍番号)" style={{ margin: 0 }}>
                  <Input placeholder="e.g. 20261001" value={searchStudentId} onChange={e => setSearchStudentId(e.target.value)} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12} md={5}>
                <Form.Item label="Category (分類)" style={{ margin: 0 }}>
                  <Select value={searchCategory} onChange={setSearchCategory} style={{ width: '100%' }}>
                    <Select.Option value="">All Categories</Select.Option>
                    {DISEASE_CATEGORIES.map((cat) => <Select.Option key={cat.code} value={cat.code}>{cat.label}</Select.Option>)}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} md={14}>
                {/* P05 — diagnosis name uses an explicit "contains" match per
                    spec, not exact match. */}
                <Form.Item label="Diagnosis Name (病名, partial match)" style={{ margin: 0 }}>
                  <Input placeholder="Search diagnosis, symptom, or treatment" value={searchDiseaseName} onChange={e => setSearchDiseaseName(e.target.value)} />
                </Form.Item>
              </Col>
              <Col xs={24} md={10}>
                {/* P07 — 8-option sort dropdown (v1.2/H-C-00116); name sort
                    uses the kana reading per spec, not the displayed kanji. */}
                <Form.Item label="Sort Order (ソート順)" style={{ margin: 0 }}>
                  <Select value={sortOrder} onChange={setSortOrder} style={{ width: '100%' }}>
                    {VISIT_SORT_OPTIONS.map((o) => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
                  </Select>
                </Form.Item>
              </Col>
            </Row>

            <Divider style={{ margin: `${space.md}px 0` }} />

            <Row justify="end">
              <Space wrap>
                <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>{t('search')}</Button>
                <Button icon={<ClearOutlined />} onClick={handleClear}>{t('reset')}</Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => { setStudentSearchId(''); setTempStudent(null); setStudentLookupError(''); setViewMode('add_search'); }}>
                  Add Record
                </Button>
                <Button icon={<AreaChartOutlined />} onClick={() => setViewMode('summary')}>
                  Aggregation
                </Button>
              </Space>
            </Row>
          </SectionCard>

          <SectionCard title="Visitations Registry" noMargin bodyStyle={{ padding: 0 }}>
            <Table
              bordered
              size="small"
              dataSource={filtered}
              columns={listColumns}
              rowKey="id"
              pagination={{ pageSize: 10 }}
              locale={{ emptyText: t('noResults') }}
            />
          </SectionCard>
        </div>
      )}

      {/* 2. Add Student Lookup */}
      {viewMode === 'add_search' && (
        <SectionCard title="New Consultation - Search Student" extra={<Button icon={<ArrowLeftOutlined />} onClick={() => setViewMode('list')}>Cancel</Button>}>
          <div style={{ maxWidth: contentMaxWidth, margin: '0 auto', padding: `${space.lg}px 0` }}>
            <Form.Item
              label="Student ID (学籍番号)"
              rules={[{ required: true }]}
              validateStatus={studentLookupError ? 'error' : undefined}
              help={studentLookupError || undefined}
            >
              <Space.Compact style={{ width: '100%' }}>
                <Input placeholder="Enter student ID (e.g. 20261001)" value={studentSearchId} onChange={e => { setStudentSearchId(e.target.value); setStudentLookupError(''); }} onPressEnter={handleStudentLookup} />
                <Button type="primary" onClick={handleStudentLookup}>Verify Student (検索)</Button>
              </Space.Compact>
            </Form.Item>

            {tempStudent && (
              <SectionCard title="Student Information Verification" style={{ marginTop: space.lg }} noMargin>
                <StudentIdentityStrip student={tempStudent} column={1} />

                <div style={{ marginTop: space.lg, textAlign: 'right' }}>
                  <Button type="primary" size="large" onClick={proceedToAddInput}>
                    Proceed to Registration
                  </Button>
                </div>
              </SectionCard>
            )}
          </div>
        </SectionCard>
      )}

      {/* 3. Add Input Form / Edit Form */}
      {(viewMode === 'add_input' || viewMode === 'edit') && tempStudent && (
        <SectionCard title={viewMode === 'edit' ? 'Update consultation record' : 'Register consultation record'} extra={<Button icon={<ArrowLeftOutlined />} onClick={() => setViewMode(viewMode === 'edit' ? 'list' : 'add_search')}>Back</Button>}>
          <div style={{ maxWidth: contentMaxWidth, margin: '0 auto' }}>
            <StudentIdentityStrip student={tempStudent} column={2} style={{ marginBottom: space.lg }} />

            <Form layout="vertical">
              <Row gutter={16}>
                <Col span={12}>
                  {/* I05/R05 Visit Date - 064_T_利用情報.日付. Spec format is
                      YYYY/MM/DD with a system-date default; kept as a native
                      date input (stored as YYYY-MM-DD) since that's what the
                      rest of this mock's date fields use, but displayed with
                      slashes everywhere else in this file (see listColumns'
                      date render and the confirm view below). */}
                  <Form.Item label="Visit Date (日付) *" required>
                    <Input type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  {/* I06/R06 Visit Time - 064_T_利用情報.時間, format HH:MM:SS.
                      Previously a free-text "hh:mm" box with no seconds
                      component and no format enforcement at all. */}
                  <Form.Item
                    label="Visit Time (時間) *"
                    required
                    rules={[{ pattern: /^\d{2}:\d{2}:\d{2}$/, message: 'Use HH:MM:SS.' }]}
                  >
                    <Input placeholder="HH:MM:SS" value={formData.time} onChange={e => setFormData({ ...formData, time: e.target.value })} />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  {/* I07/R07 Disease Category - 064_TBL_病名分類.病名分類.
                      Previously a hardcoded 3-option dropdown; now loaded
                      from the DISEASE_CATEGORIES master list (mockData.js) so
                      it behaves like "options loaded from Disease Category
                      Master" per spec, rather than 3 literal <Select.Option>
                      entries baked into this component. See mockData.js for
                      the placeholder-data caveat on this list's real values. */}
                  <Form.Item label="Disease Category (分類) *" required>
                    <Select value={formData.category} onChange={val => setFormData({ ...formData, category: val })}>
                      {DISEASE_CATEGORIES.map(cat => (
                        <Select.Option key={cat.code} value={cat.code}>{cat.label}</Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  {/* I08/R08 Disease Name - 064_T_利用情報.病名, max 50 chars.
                      Previously absent from this form entirely. */}
                  <Form.Item
                    label="Disease Name (病名)"
                    rules={[{ max: 50, message: 'Disease Name must be 50 characters or fewer.' }]}
                  >
                    <Input placeholder="e.g. Influenza" maxLength={50} showCount value={formData.diseaseName} onChange={e => setFormData({ ...formData, diseaseName: e.target.value })} />
                  </Form.Item>
                </Col>
              </Row>

              <Divider style={{ margin: `${space.sm}px 0` }} orientation="left" plain>Consultation Details</Divider>

              {/* I09/R09 "Treatment / Symptoms (症状)" - the field spec's own
                  label/source pair is internally inconsistent: the UI label
                  says 症状 (Symptoms) but the cited source column is
                  064_T_利用情報.処置 (treatment), not 症状/symptom (a separate
                  real column per the DB schema - see 064_T_利用情報 in
                  PostgeSQLテーブル定義書Ver1.0.xlsx). Rather than silently
                  picking one interpretation, this form keeps BOTH real
                  columns as they already existed (症状/Symptoms above,
                  処置内容/Treatment below) and applies I09's documented
                  800-char max to the 処置 field specifically, since that is
                  I09's cited source column. Flagging this discrepancy rather
                  than merging the two fields or dropping either one -
                  confirm with the client which column I09 is actually meant
                  to bind to before treating this as settled. */}
              <Form.Item label="Symptoms (症状) *" required>
                <Input.TextArea rows={3} placeholder="Symptom details..." value={formData.symptom} onChange={e => setFormData({ ...formData, symptom: e.target.value })} />
              </Form.Item>

              <Form.Item
                label="Treatment Administered / I09 処置 (処置内容) *"
                required
                rules={[{ max: 800, message: 'Treatment must be 800 characters or fewer.' }]}
              >
                <Input.TextArea rows={3} placeholder="Describe treatment... (supports line breaks)" maxLength={800} showCount value={formData.treatment} onChange={e => setFormData({ ...formData, treatment: e.target.value })} />
              </Form.Item>

              <Form.Item label="Special Notes / Doctor Findings (所見・備考)">
                <Input.TextArea rows={2} placeholder="Optional physician remarks..." value={formData.docNotes} onChange={e => setFormData({ ...formData, docNotes: e.target.value })} />
              </Form.Item>

              {/* I12/R12 Staff Signature (サイン) - 064_T_利用情報.サイン, max 50
                  chars. This field was on the form before this pass (as
                  "Authorized Nurse Signature") but got dropped when the
                  Category/Signature row above was rebuilt for I07/I08 - the
                  exact kind of missing-field regression this check was
                  meant to catch. Re-added here with the documented 50-char
                  limit, which it never had even when it was present. */}
              <Form.Item
                label="Staff Signature (サイン)"
                rules={[{ max: 50, message: 'Signature must be 50 characters or fewer.' }]}
              >
                <Input placeholder="Staff signature / initials" maxLength={50} showCount value={formData.sign} onChange={e => setFormData({ ...formData, sign: e.target.value })} />
              </Form.Item>

              {viewMode === 'edit' && (
                <InfoAlert
                  tone="danger"
                  message={
                    <Checkbox checked={formData.deleteRecord} onChange={e => setFormData({ ...formData, deleteRecord: e.target.checked })}>
                      <Text type="danger" strong>Delete this consultation log from database (レコードを削除する)</Text>
                    </Checkbox>
                  }
                />
              )}

              <Divider style={{ margin: `${space.sm}px 0` }} />

              <Row justify="end">
                <Space>
                  <Button onClick={() => setViewMode('list')}>{t('cancel')}</Button>
                  <Button type="primary" onClick={handleConfirm}>Proceed to Confirmation</Button>
                </Space>
              </Row>
            </Form>
          </div>
        </SectionCard>
      )}

      {/* 4. Confirmation View — R21 02_4 documents 3 exact header messages
          (H01/H02/H03) depending on error state; this mock only reaches the
          "clean"/"delete" branches since client-side validation already
          blocks the "errors present" case before this screen is reached. */}
      {viewMode === 'confirm' && tempStudent && (
        <SectionCard title="Review Consultation Summary" style={{ maxWidth: contentMaxWidth, margin: '0 auto' }}>
          {formData.deleteRecord ? (
            <InfoAlert tone="danger" message={<Text type="danger" strong>WARNING: You are about to permanently delete this visitation log.</Text>} />
          ) : (
            <InfoAlert tone="info" message={<Text strong>以下の内容で追加します。よろしいですか？ (The following will be saved. Are you sure?)</Text>} />
          )}
          {formData.deleteRecord && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: space.md }}
              message="Delete request shape is unconfirmed"
              description="R21's design doc added this delete checkbox in a 2024 revision, but its own Node.js integration sheet was never updated to show how a delete request should differ from a normal save. This mock routes deletes to a separate function as a reasonable stand-in — not a confirmed backend contract. See businessRules/healthManagement.js, 'clinic-visits' screen."
            />
          )}

          <Descriptions bordered column={1} size="small" style={{ marginBottom: space.lg }}>
            <Descriptions.Item label="Student ID">{formData.studentId}</Descriptions.Item>
            <Descriptions.Item label="Name">{tempStudent.lastName} {tempStudent.firstName}</Descriptions.Item>
            <Descriptions.Item label="Date & Time">{formData.date.replace(/-/g, '/')} {formData.time}</Descriptions.Item>
            <Descriptions.Item label="Symptom Classification">{formData.category}</Descriptions.Item>
            <Descriptions.Item label="Symptom Details">{formData.symptom}</Descriptions.Item>
            <Descriptions.Item label="Disease Name">{formData.diseaseName || 'None'}</Descriptions.Item>
            <Descriptions.Item label="Treatment Details">{formData.treatment}</Descriptions.Item>
            <Descriptions.Item label="Nurse Signature">{formData.sign || 'Unsigned'}</Descriptions.Item>
            <Descriptions.Item label="Doctor Findings">{formData.docNotes || 'None'}</Descriptions.Item>
          </Descriptions>

          <Row justify="end">
            <Space>
              <Button onClick={() => setViewMode(editingVisitId ? 'edit' : 'add_input')}>Edit Details</Button>
              <Button type="primary" danger={formData.deleteRecord} onClick={handleSave} icon={formData.deleteRecord ? <DeleteOutlined /> : <SaveOutlined />}>
                {formData.deleteRecord ? t('delete') : t('save')}
              </Button>
            </Space>
          </Row>
        </SectionCard>
      )}

      {/* 5. Summary / Statistics view */}
      {viewMode === 'summary' && (
        <SectionCard title="Infirmary Usage Tallies (FY 2026)" extra={<Button icon={<ArrowLeftOutlined />} onClick={() => setViewMode('list')}>Back</Button>}>
          <Table
            bordered
            size="small"
            dataSource={summaryData}
            columns={summaryColumns}
            pagination={false}
            scroll={{ x: 'max-content' }}
            locale={{ emptyText: t('noResults') }}
          />
        </SectionCard>
      )}
    </div>
  );
}
