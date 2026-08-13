import React, { useState, useEffect } from 'react';
import { Form, Input, Select, Button, Table, Space, Row, Col, Typography, message, Divider, InputNumber, Descriptions, Alert } from 'antd';
import { SearchOutlined, ClearOutlined, PlusOutlined, ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import FlowSteps from './components/FlowSteps';
import { space, contentMaxWidth } from './components/tokens';
import { computeFiscalYear, fiscalYearOptions, DIARY_CATEGORIES_ROW1, DIARY_CATEGORIES_ROW2, DIARY_ALL_CATEGORIES, sumDiaryCategoryCounts } from './visitLogic';

const { Title, Paragraph } = Typography;

// R16 別紙 appendix's 15-category student/staff aggregation lists are kept in
// visitLogic.js (DIARY_CATEGORIES_ROW1/ROW2/ALL_CATEGORIES) as the storage
// shape, since the underlying mock data (and the aggregate-sum formula
// R16's own appendix documents) is still 15 discrete category columns per
// population. Per the user's explicit choice on the R16 filter/form-scope
// question, this screen's ADD/EDIT FORM no longer exposes those 15
// categories as individual inputs — R16 itself only documents 5 result
// columns and 2 filters, with total student/staff patient counts (not a
// per-category breakdown) as the entry-facing figures. The form below
// collects just the single student/staff totals directly; on save, the
// full total is written into one placeholder category key per population
// (see doSave) so sumDiaryCategoryCounts(...) — used by the list view —
// still reproduces the same total from storage without inventing a second,
// divergent aggregation path.
const CATEGORIES_ROW1 = DIARY_CATEGORIES_ROW1;
const CATEGORIES_ROW2 = DIARY_CATEGORIES_ROW2;
const ALL_CATEGORIES = DIARY_ALL_CATEGORIES;
const TOTAL_PLACEHOLDER_KEY = ALL_CATEGORIES[0].key;

export default function ClinicDiaries() {
  const { t } = useLanguage();
  const [view, setView] = useState('list'); // 'list' | 'add' | 'edit' | 'confirm'
  const [diaries, setDiaries] = useState([]);
  const [filteredDiaries, setFilteredDiaries] = useState([]);
  const [selectedDiary, setSelectedDiary] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);

  // Search Filters — R16 02.プロンプト設計 documents exactly 2 filters: P01
  // 年度 (fiscal year, dropdown, derived from 日付 via the April 1 cutover)
  // and P02 年月 (plain YYYYMM textbox, numeric only). Previously this
  // screen had a year+month SPLIT (2 separate controls implying a
  // calendar-year match), which is neither of the 2 documented filters.
  const [filterFiscalYear, setFilterFiscalYear] = useState(String(computeFiscalYear(new Date().toISOString().slice(0, 10))));
  const [filterYearMonth, setFilterYearMonth] = useState('');

  // Form Fields
  const [formDate, setFormDate] = useState('');
  const [formNurse, setFormNurse] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formVisitorsPhone, setFormVisitorsPhone] = useState('');
  const [formCertificates, setFormCertificates] = useState(0);

  // Patient TOTALS — simplified per the user's explicit R16 scope decision:
  // single student/staff patient-count totals, not the 15-category
  // breakdown grid. Still stored internally spread across the same 15
  // category keys visitLogic.js's sumDiaryCategoryCounts expects (see
  // TOTAL_PLACEHOLDER_KEY above), so the list view's totals keep working
  // unchanged.
  const [studentTotal, setStudentTotal] = useState(0);
  const [staffTotal, setStaffTotal] = useState(0);

  useEffect(() => {
    loadDiaries();
  }, []);

  const loadDiaries = () => {
    const raw = mockDb.getDiaries() || [];
    const formatted = raw.map(d => ({
      ...d,
      nurse: d.nurse || d.担当 || 'Nurse Sato',
      studentPatients: sumDiaryCategoryCounts(d, 'student') || d.attendees || 0,
      staffPatients: sumDiaryCategoryCounts(d, 'staff') || 0,
      certificates: d.certificates || d.証明書発行数 || 0,
      notes: d.notes || d.特記事項 || '',
      visitorsPhone: d.visitorsPhone || d.来訪者_電話 || ''
    }));

    formatted.sort((a, b) => b.date.localeCompare(a.date));
    setDiaries(formatted);
    applyFilters(formatted, filterFiscalYear, filterYearMonth);
  };

  // P01/P02 — R16's own 2 documented filters only. P01 (年度) is fiscal
  // year, not a literal calendar-year string match; P02 (年月) is a plain
  // YYYYMM textbox, numeric only per the spec's remark.
  const applyFilters = (list, fiscalYear, yearMonth) => {
    let result = list;
    if (fiscalYear) {
      result = result.filter(d => String(computeFiscalYear(d.date)) === String(fiscalYear));
    }
    if (yearMonth) {
      const ym = yearMonth.replace(/[^0-9]/g, '');
      result = result.filter(d => d.date.replace(/-/g, '').startsWith(ym));
    }
    setFilteredDiaries(result);
  };

  const handleSearch = () => {
    applyFilters(diaries, filterFiscalYear, filterYearMonth);
  };

  const handleClear = () => {
    const currentFY = String(computeFiscalYear(new Date().toISOString().slice(0, 10)));
    setFilterFiscalYear(currentFY);
    setFilterYearMonth('');
    applyFilters(diaries, currentFY, '');
  };

  const startAddFlow = () => {
    setIsEditMode(false);
    setSelectedDiary(null);
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '/');
    setFormDate(today);
    setFormNurse('Nurse Sato');
    setFormNotes('');
    setFormVisitorsPhone('');
    setFormCertificates(0);
    setStudentTotal(0);
    setStaffTotal(0);

    setView('add');
  };

  const startEditFlow = (record) => {
    setIsEditMode(true);
    setSelectedDiary(record);
    setFormDate(record.date.replace(/-/g, '/'));
    setFormNurse(record.nurse);
    setFormNotes(record.notes);
    setFormVisitorsPhone(record.visitorsPhone);
    setFormCertificates(record.certificates);
    setStudentTotal(sumDiaryCategoryCounts(record, 'student') || record.attendees || 0);
    setStaffTotal(sumDiaryCategoryCounts(record, 'staff') || 0);

    setView('edit');
  };

  const handleProceedConfirm = () => {
    if (!formDate || !formNurse) {
      message.error('Please input Date and Staff Name.');
      return;
    }
    setView('confirm');
  };

  const handleSave = () => {
    confirmSave({
      t,
      detail: isEditMode ? 'Save changes to this diary record?' : 'Register this new diary record?',
      onOk: doSave,
    });
  };

  const doSave = () => {
    const formattedDate = formDate.replace(/\//g, '-');
    const diaryObj = {
      date: formattedDate,
      nurse: formNurse,
      notes: formNotes,
      visitorsPhone: formVisitorsPhone,
      certificates: formCertificates
    };

    // The form only collects a single total per population now (per the
    // user's R16 scope decision), but sumDiaryCategoryCounts() — shared
    // with the list view — sums across all 15 stored category keys. Zero
    // every category key, then write the whole total into one placeholder
    // key so the stored total round-trips exactly through the same sum
    // helper without a second, divergent "total" field.
    ALL_CATEGORIES.forEach(c => {
      diaryObj[`student_${c.key}`] = 0;
      diaryObj[`staff_${c.key}`] = 0;
    });
    diaryObj[`student_${TOTAL_PLACEHOLDER_KEY}`] = studentTotal || 0;
    diaryObj[`staff_${TOTAL_PLACEHOLDER_KEY}`] = staffTotal || 0;

    const currentDiaries = mockDb.getDiaries() || [];
    const index = currentDiaries.findIndex(d => d.date === formattedDate);

    if (index >= 0) {
      currentDiaries[index] = { ...currentDiaries[index], ...diaryObj };
    } else {
      currentDiaries.push(diaryObj);
    }

    localStorage.setItem('nitas_mock_db', JSON.stringify({
      ...JSON.parse(localStorage.getItem('nitas_mock_db')),
      diaries: currentDiaries
    }));

    message.success(isEditMode ? 'Diary updated successfully.' : 'New diary record registered.');
    setView('list');
    loadDiaries();
  };

  const columns = [
    {
      title: 'Date (日付)',
      dataIndex: 'date',
      key: 'date',
      render: (text, record) => (
        <Button type="link" onClick={() => startEditFlow(record)} style={{ padding: 0 }}>
          {text ? text.replace(/-/g, '/') : ''}
        </Button>
      )
    },
    { title: 'Nurse in Charge (担当者)', dataIndex: 'nurse', key: 'nurse' },
    { title: 'Student Patients (学生患者)', dataIndex: 'studentPatients', key: 'studentPatients', align: 'right' },
    { title: 'Faculty Patients (教職員患者)', dataIndex: 'staffPatients', key: 'staffPatients', align: 'right' },
    { title: 'Certificates Issued (証明書発行数)', dataIndex: 'certificates', key: 'certificates', align: 'right' }
  ];

  const flowSteps = [{ title: 'Enter Details' }, { title: 'Confirm & Save' }];
  const flowCurrent = view === 'add' || view === 'edit' ? 0 : view === 'confirm' ? 1 : null;

  return (
    <div>
      {/* Page Header */}
      <div className="no-print" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Title level={2}>Clinic Daily Diaries Ledger (R16)</Title>
          <Paragraph>
            Log administrative clinic diaries, record daily staff-on-duty profiles, and summarize total visitor tallies.
          </Paragraph>
        </div>
      </div>

      {flowCurrent !== null && <FlowSteps steps={flowSteps} current={flowCurrent} />}

      {/* 1. List View */}
      {view === 'list' && (
        <div>
          <SectionCard title="Search Diaries">
            {/* R16 02.プロンプト設計 documents exactly 2 filters: P01 年度
                (fiscal year, dropdown) and P02 年月 (plain YYYYMM textbox).
                Previously this had a year+month split implying a
                calendar-year match, which is neither documented filter. */}
            <Row gutter={16} align="middle">
              <Col xs={24} sm={8} md={6}>
                <Form.Item label="Fiscal Year (年度)" style={{ margin: 0 }}>
                  <Select allowClear placeholder="All" value={filterFiscalYear || undefined} onChange={(v) => setFilterFiscalYear(v || '')} style={{ width: '100%' }}>
                    {fiscalYearOptions().map((fy) => <Select.Option key={fy} value={String(fy)}>{fy}</Select.Option>)}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={8} md={6}>
                <Form.Item label="Year-Month (年月)" style={{ margin: 0 }}>
                  <Input placeholder="e.g. 202605" value={filterYearMonth} onChange={e => setFilterYearMonth(e.target.value)} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12} style={{ textAlign: 'right' }}>
                <Space wrap>
                  <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>{t('search')}</Button>
                  <Button icon={<ClearOutlined />} onClick={handleClear}>{t('reset')}</Button>
                  <Button type="primary" icon={<PlusOutlined />} onClick={startAddFlow}>
                    Add Diary
                  </Button>
                </Space>
              </Col>
            </Row>
          </SectionCard>

          <SectionCard title="Diaries Ledger" noMargin bodyStyle={{ padding: 0 }}>
            <Table
              bordered
              size="small"
              dataSource={filteredDiaries}
              columns={columns}
              rowKey="date"
              pagination={{ pageSize: 10 }}
              locale={{ emptyText: t('noResults') }}
            />
          </SectionCard>
        </div>
      )}

      {/* 2. Add / Edit View */}
      {(view === 'add' || view === 'edit') && (
        <SectionCard title={isEditMode ? 'Update Diary Log' : 'Register Diary Log'} extra={<Button icon={<ArrowLeftOutlined />} onClick={() => setView('list')}>Back</Button>}>
          <div style={{ maxWidth: contentMaxWidth, margin: '0 auto' }}>
            <Descriptions bordered size="small" column={2} style={{ marginBottom: space.lg }}>
              <Descriptions.Item label="Date (日付) *">
                <Input value={formDate} onChange={(e) => setFormDate(e.target.value)} disabled={isEditMode} placeholder="YYYY/MM/DD" />
              </Descriptions.Item>
              <Descriptions.Item label="Staff Name (担当者) *">
                <Input value={formNurse} onChange={(e) => setFormNurse(e.target.value)} placeholder="e.g. Nurse Sato" />
              </Descriptions.Item>
              <Descriptions.Item label="Certificates Issued">
                <InputNumber min={0} value={formCertificates} onChange={setFormCertificates} style={{ width: '100%' }} />
              </Descriptions.Item>
              <Descriptions.Item label="Visitors Phone log">
                <Input value={formVisitorsPhone} onChange={(e) => setFormVisitorsPhone(e.target.value)} placeholder="Visitor phone if any" />
              </Descriptions.Item>
              <Descriptions.Item label="General Notes / Remarks" span={2}>
                <Input.TextArea rows={3} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="Daily remarks..." />
              </Descriptions.Item>
            </Descriptions>

            {/* R16 documents only 5 result columns (date, nurse, student
                patient TOTAL, staff patient TOTAL, certificates) and 2
                filters — it does not describe a 15-category breakdown entry
                form. Per the user's explicit choice, this form collects the
                two totals directly rather than the previous per-category
                grid. */}
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Student Patients (学生患者数) *">
                <InputNumber min={0} value={studentTotal} onChange={val => setStudentTotal(val || 0)} style={{ width: '100%' }} />
              </Descriptions.Item>
              <Descriptions.Item label="Faculty/Staff Patients (教職員患者数) *">
                <InputNumber min={0} value={staffTotal} onChange={val => setStaffTotal(val || 0)} style={{ width: '100%' }} />
              </Descriptions.Item>
            </Descriptions>

            <Divider style={{ margin: `${space.md}px 0` }} />

            <Row justify="end">
              <Space>
                <Button onClick={() => setView('list')}>{t('cancel')}</Button>
                <Button type="primary" onClick={handleProceedConfirm}>Proceed to Confirmation</Button>
              </Space>
            </Row>
          </div>
        </SectionCard>
      )}

      {/* 3. Confirmation View */}
      {view === 'confirm' && (
        <SectionCard title="Review Diary Details" style={{ maxWidth: contentMaxWidth, margin: '0 auto' }}>
          <Descriptions bordered column={2} size="small" style={{ marginBottom: space.lg }}>
            <Descriptions.Item label="Date">{formDate}</Descriptions.Item>
            <Descriptions.Item label="Staff Name">{formNurse}</Descriptions.Item>
            <Descriptions.Item label="Certificates Issued">{formCertificates}</Descriptions.Item>
            <Descriptions.Item label="Visitors Phone Log">{formVisitorsPhone || 'None'}</Descriptions.Item>
            <Descriptions.Item label="Total Student Patients">{studentTotal}</Descriptions.Item>
            <Descriptions.Item label="Total Faculty Patients">{staffTotal}</Descriptions.Item>
            <Descriptions.Item label="General Notes" span={2}>{formNotes || 'None'}</Descriptions.Item>
          </Descriptions>

          <Row justify="end">
            <Space>
              <Button onClick={() => setView(isEditMode ? 'edit' : 'add')}>Go Back</Button>
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>{t('save')}</Button>
            </Space>
          </Row>
        </SectionCard>
      )}
    </div>
  );
}
