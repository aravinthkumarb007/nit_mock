import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Table, Space, Row, Col, Typography, message, Divider, Checkbox, Descriptions, Alert, Select } from 'antd';
import { SearchOutlined, PlusOutlined, PrinterOutlined, ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave, confirmDelete, confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import InfoAlert from './components/InfoAlert';
import { space, contentMaxWidth } from './components/tokens';
import { computeFiscalYear, fiscalYearOptions, resolveDepartmentNameByAdmissionDate } from './visitLogic';

const { Title, Paragraph, Text } = Typography;

// R18_Cognos_設計書_治療報告書一覧 — per the source document's own title
// ("【健康管理センター】治療報告書一覧") and its real sample data (diagnoses
// include epilepsy, acute alcohol poisoning, cerebral hemorrhage —
// general illness, not just injuries), this screen's actual scope is
// broader than "injuries." Component/file name is kept as ClinicInjuries
// for now (renaming the file/route is a larger change than this pass — see
// businessRules/healthManagement.js, 'clinic-injuries' screen), but the
// page's own displayed title and labels below now say "Treatment Reports"
// to match R18's real scope, per the decision made rebuilding this screen.
export default function ClinicInjuries() {
  const { t } = useLanguage();
  const [view, setView] = useState('list'); // 'list' | 'add' | 'edit' | 'print-preview'
  const [injuries, setInjuries] = useState([]);
  const [filteredInjuries, setFilteredInjuries] = useState([]);
  const [selectedInjury, setSelectedInjury] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);

  // Search Filters (Prompt Page) — R18 02.プロンプト設計 documents exactly
  // ONE filter, P01 年度, and it's a FISCAL year (April 1 cutover), not a
  // literal calendar-year prefix match against the occurrence date.
  const [filterFiscalYear, setFilterFiscalYear] = useState(String(computeFiscalYear(new Date().toISOString().slice(0, 10))));

  // Student Search Fields (Add Mode)
  const [searchStudentId, setSearchStudentId] = useState('');
  const [studentInfo, setStudentInfo] = useState(null);
  const [searchError, setSearchError] = useState('');

  // Form Fields
  const [createdDate, setCreatedDate] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formTimeEnabled, setFormTimeEnabled] = useState(true);
  const [formTime, setFormTime] = useState('12 : 00');
  const [formLocation, setFormLocation] = useState('');
  const [formInjuryType, setFormInjuryType] = useState('');
  const [formCause, setFormCause] = useState('');
  const [formDeleteChecked, setFormDeleteChecked] = useState(false);

  useEffect(() => {
    loadInjuries();
  }, []);

  const loadInjuries = () => {
    const raw = mockDb.getInjuries() || [];
    const students = mockDb.getStudents();
    const mapped = raw.map(i => {
      const student = students.find(s => s.id === i.studentId);
      return {
        ...i,
        studentName: student ? `${student.lastName} ${student.firstName}` : 'Unknown Student',
        grade: student ? `${student.grade}年` : '-',
        department: student ? resolveDepartmentNameByAdmissionDate(student) : '-',
        gender: student ? (student.genderCd === '1' ? 'Male (男)' : 'Female (女)') : '-'
      };
    });
    mapped.sort((a, b) => b.date.localeCompare(a.date));
    setInjuries(mapped);
    applyFilters(mapped, filterFiscalYear);
  };

  // Module 3 fieldRules ("Department name shown on the Treatment-Report-style
  // screens in this module"): CONFIRMED, now independently by R18 itself
  // (v1.1, 2024/11/08, ticket H-C-00185 — a REQUIRED join filter resolving
  // department name by admission date against the department master's
  // validity date range). resolveDepartmentNameByAdmissionDate() in
  // visitLogic.js is the shared helper implementing (the gap comment for)
  // this rule — see that file for why it still falls back to the current
  // department code (mockData has neither a student admission-date field
  // nor a department-name-history table yet).
  const mapDeptCode = resolveDepartmentNameByAdmissionDate;

  // P01 — R18's only filter, and it's a FISCAL year (April 1 cutover), not
  // a literal calendar-year prefix match.
  const applyFilters = (list, fiscalYear) => {
    let result = list;
    if (fiscalYear) {
      result = result.filter(i => String(computeFiscalYear(i.date)) === String(fiscalYear));
    }
    setFilteredInjuries(result);
  };

  const handleSearch = () => {
    applyFilters(injuries, filterFiscalYear);
  };

  const startAddFlow = () => {
    setIsEditMode(false);
    setSelectedInjury(null);
    setSearchStudentId('');
    setStudentInfo(null);
    setSearchError('');
    setFormDeleteChecked(false);

    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '/');
    setCreatedDate(`${todayStr} 12:00`);
    setFormDate(todayStr);
    setFormTimeEnabled(true);
    setFormTime('12 : 00');
    setFormLocation('');
    setFormInjuryType('');
    setFormCause('');

    setView('add');
  };

  const startEditFlow = (record) => {
    setIsEditMode(true);
    setSelectedInjury(record);
    setSearchStudentId(record.studentId);
    setFormDeleteChecked(false);

    setStudentInfo({
      id: record.studentId,
      name: record.studentName,
      grade: record.grade,
      department: record.department,
      gender: record.gender
    });

    setCreatedDate(record.createdDate || record.date);
    setFormDate(record.date.replace(/-/g, '/'));
    setFormTimeEnabled(!!record.time);
    setFormTime(record.time || '12 : 00');
    setFormLocation(record.location || '');
    setFormInjuryType(record.injuryType || '');
    setFormCause(record.cause || '');

    setView('edit');
  };

  const handleStudentLookup = () => {
    setSearchError('');
    setStudentInfo(null);

    if (!searchStudentId) {
      setSearchError('Please input a Student ID.');
      return;
    }

    const student = mockDb.getStudents().find(s => s.id === searchStudentId);
    if (!student) {
      setSearchError('Student ID not found.');
      return;
    }

    setStudentInfo({
      id: student.id,
      name: `${student.lastName} ${student.firstName}`,
      grade: `${student.grade}年`,
      department: mapDeptCode(student),
      gender: student.genderCd === '1' ? 'Male (男)' : 'Female (女)'
    });
  };

  const handleSave = () => {
    if (formDeleteChecked) {
      confirmDelete({
        t,
        itemLabel: `${studentInfo?.id} ${formDate}`,
        onOk: doSave,
      });
      return;
    }

    if (!formDate || !formInjuryType || !formCause) {
      message.error('Please fill in Occurrence Date, Diagnosis Name, and Symptoms/Cause.');
      return;
    }

    confirmSave({
      t,
      detail: isEditMode ? 'Save changes to this treatment report?' : 'Register this new treatment report?',
      onOk: doSave,
    });
  };

  const doSave = () => {
    if (formDeleteChecked) {
      if (selectedInjury && selectedInjury.id) {
        mockDb.deleteInjury(selectedInjury.id);
        message.success('Treatment report deleted.');
      }
    } else {
      const formattedDate = formDate.replace(/\//g, '-');
      const injuryObj = {
        id: selectedInjury?.id || undefined,
        studentId: studentInfo.id,
        createdDate,
        date: formattedDate,
        time: formTimeEnabled ? formTime : '',
        location: formLocation,
        injuryType: formInjuryType,
        cause: formCause
      };

      mockDb.saveInjury(injuryObj);
      message.success(isEditMode ? 'Injury record updated.' : 'Injury record saved successfully.');
    }

    setView('list');
    loadInjuries();
  };

  const triggerPrint = () => {
    setView('print-preview');
  };

  const columns = [
    {
      title: 'Incident Date (発生日)',
      dataIndex: 'date',
      key: 'date',
      render: (text, record) => (
        <Button type="link" onClick={() => startEditFlow(record)} style={{ padding: 0 }}>
          {text ? text.replace(/-/g, '/') : ''}
        </Button>
      )
    },
    { title: 'Student ID (学籍番号)', dataIndex: 'studentId', key: 'studentId' },
    { title: 'Name (氏名)', dataIndex: 'studentName', key: 'studentName' },
    { title: 'Location (場所)', dataIndex: 'location', key: 'location' },
    { title: 'Diagnosis / Injury Name (病名)', dataIndex: 'injuryType', key: 'injuryType' }
  ];

  return (
    <div>
      {/* Page Header */}
      <div className="no-print" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Title level={2}>Treatment Reports (治療報告書一覧, R18)</Title>
          <Paragraph>
            Log treatment and incident reports for both illness and injury cases, and print a report for a single record.
          </Paragraph>
        </div>
      </div>

      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="Renamed from &quot;Clinic Injuries&quot; to match R18's real scope"
        description="R18's own source document title (【健康管理センター】治療報告書一覧) and its live sample data (epilepsy, acute alcohol poisoning, cerebral hemorrhage, bruising, and more) confirm this report covers general illness as well as injury — not injuries only. See businessRules/healthManagement.js, 'clinic-injuries' screen."
        className="no-print"
      />

      {/* 1. List View */}
      {view === 'list' && (
        <div>
          <SectionCard title="Search Reports">
            {/* R18 02.プロンプト設計 documents exactly ONE filter, P01 年度 —
                and it's a FISCAL year (April 1 cutover), not a literal
                calendar-year prefix match. */}
            <Row gutter={16} align="middle">
              <Col xs={24} sm={8} md={6}>
                <Form.Item label="Fiscal Year (年度)" style={{ margin: 0 }}>
                  <Select allowClear placeholder="All" value={filterFiscalYear || undefined} onChange={(v) => setFilterFiscalYear(v || '')} style={{ width: '100%' }}>
                    {fiscalYearOptions().map((fy) => <Select.Option key={fy} value={String(fy)}>{fy}</Select.Option>)}
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={16} md={18} style={{ textAlign: 'right' }}>
                <Space wrap>
                  <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>{t('search')}</Button>
                  <Button type="primary" icon={<PlusOutlined />} onClick={startAddFlow}>
                    New Treatment Report
                  </Button>
                </Space>
              </Col>
            </Row>
          </SectionCard>

          <SectionCard title="Treatment Report Registry" noMargin bodyStyle={{ padding: 0 }}>
            <Table
              bordered
              size="small"
              dataSource={filteredInjuries}
              columns={columns}
              rowKey="id"
              pagination={{ pageSize: 10 }}
              locale={{ emptyText: t('noResults') }}
            />
          </SectionCard>
        </div>
      )}

      {/* 2. Add / Edit Form — consolidated into one section (previously 3 stacked nested Cards) */}
      {(view === 'add' || view === 'edit') && (
        <SectionCard title={isEditMode ? 'Update Treatment Report' : 'Register Treatment Report'} extra={<Button icon={<ArrowLeftOutlined />} onClick={() => setView('list')}>Back</Button>}>
          <div style={{ maxWidth: contentMaxWidth, margin: '0 auto' }}>
            {/* Student Selector (only in Add Mode) */}
            {!isEditMode && (
              <>
                <Divider orientation="left" plain style={{ marginTop: 0 }}>Associate Student</Divider>
                <Form.Item label="Student ID (学籍番号)" validateStatus={searchError ? 'error' : ''} help={searchError}>
                  <Space.Compact style={{ width: '100%' }}>
                    <Input placeholder="Enter student ID (e.g. 20261001)" value={searchStudentId} onChange={e => setSearchStudentId(e.target.value)} onPressEnter={handleStudentLookup} />
                    <Button type="primary" onClick={handleStudentLookup}>Verify Student</Button>
                  </Space.Compact>
                </Form.Item>
              </>
            )}

            {studentInfo && (
              <>
                <Divider orientation="left" plain style={{ marginTop: isEditMode ? 0 : undefined }}>Student Profile</Divider>
                <Descriptions bordered size="small" column={2} style={{ marginBottom: space.lg }}>
                  <Descriptions.Item label="Student ID">{studentInfo.id}</Descriptions.Item>
                  <Descriptions.Item label="Name">{studentInfo.name}</Descriptions.Item>
                  <Descriptions.Item label="Grade / Department">{studentInfo.grade} / {studentInfo.department}</Descriptions.Item>
                  <Descriptions.Item label="Gender">{studentInfo.gender}</Descriptions.Item>
                </Descriptions>

                <Divider orientation="left" plain>Incident Details</Divider>
                <Form layout="vertical">
                  <Row gutter={16}>
                    <Col xs={24} md={8}>
                      <Form.Item label="Occurrence Date (発生日) *" required>
                        <Input placeholder="YYYY/MM/DD" value={formDate} onChange={(e) => setFormDate(e.target.value)} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item label="Occurrence Time (発生時間)">
                        <Space size={space.xs} style={{ width: '100%' }}>
                          <Checkbox checked={formTimeEnabled} onChange={e => setFormTimeEnabled(e.target.checked)}>Enable</Checkbox>
                          <Input placeholder="hh : mm" value={formTime} onChange={e => setFormTime(e.target.value)} disabled={!formTimeEnabled} style={{ width: 140 }} />
                        </Space>
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={8}>
                      <Form.Item label="Occurrence Location (発生場所) *">
                        <Input placeholder="e.g. Gymnasium, Field" value={formLocation} onChange={(e) => setFormLocation(e.target.value)} />
                      </Form.Item>
                    </Col>
                  </Row>

                  <Form.Item label="Diagnosis Name (病名) *" required>
                    <Input placeholder="e.g. Sprained Ankle (足首捻挫)" value={formInjuryType} onChange={(e) => setFormInjuryType(e.target.value)} />
                  </Form.Item>

                  <Form.Item label="Symptoms and Progress (症状および経過) *" required>
                    <Input.TextArea rows={4} placeholder="Describe the cause, symptoms, and progress..." value={formCause} onChange={(e) => setFormCause(e.target.value)} />
                  </Form.Item>

                  {isEditMode && (
                    <InfoAlert
                      tone="danger"
                      message={
                        <Checkbox checked={formDeleteChecked} onChange={e => setFormDeleteChecked(e.target.checked)}>
                          <Text type="danger" strong>Delete this report from database (レコードを削除する)</Text>
                        </Checkbox>
                      }
                    />
                  )}

                  <Divider style={{ margin: `${space.sm}px 0` }} />

                  <Row justify="end">
                    <Space>
                      <Button onClick={() => setView('list')}>{t('cancel')}</Button>
                      {isEditMode && (
                        <Button type="default" icon={<PrinterOutlined />} onClick={triggerPrint}>
                          {t('print')}
                        </Button>
                      )}
                      <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>
                        {formDeleteChecked ? t('delete') : t('save')}
                      </Button>
                    </Space>
                  </Row>
                </Form>
              </>
            )}
          </div>
        </SectionCard>
      )}

      {/* 3. Print Preview Mode — intentionally kept in its own black-on-white
          print styling domain (matches the app-wide @media print rules in
          src/index.css); only light restyling touched here. */}
      {view === 'print-preview' && (
        <div style={{ padding: '24px', background: '#fff', color: '#000', minHeight: '100vh' }}>
          {/* Action Row */}
          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20, borderBottom: '1px solid #d9d9d9', paddingBottom: 10 }}>
            <Button onClick={() => setView('edit')}>Back to Edit</Button>
            <Button type="primary" icon={<PrinterOutlined />} onClick={() => confirmPrint({ t, detail: 'Print / save this treatment report as PDF now?', onOk: () => window.print() })}>
              Print / Save PDF
            </Button>
          </div>

          {/* Official Form Document */}
          <div style={{ maxWidth: 800, margin: '0 auto', fontFamily: 'Meiryo, sans-serif' }}>
            <div style={{ borderBottom: '2px solid #000', paddingBottom: 10, marginBottom: 30, textAlign: 'center' }}>
              <Title level={3} style={{ color: '#000', margin: 0, fontWeight: 'bold' }}>
                【健康管理センター】治療報告書 (TREATMENT REPORT)
              </Title>
            </div>

            <Descriptions bordered size="small" column={3} style={{ marginBottom: 30 }} labelStyle={{ background: '#f5f5f5', color: '#000', fontWeight: 'bold' }} contentStyle={{ color: '#000' }}>
              <Descriptions.Item label="Student ID">{studentInfo?.id}</Descriptions.Item>
              <Descriptions.Item label="Grade">{studentInfo?.grade}</Descriptions.Item>
              <Descriptions.Item label="Gender">{studentInfo?.gender}</Descriptions.Item>
              <Descriptions.Item label="Name" span={2}>{studentInfo?.name}</Descriptions.Item>
              <Descriptions.Item label="Created Date">{createdDate}</Descriptions.Item>
              <Descriptions.Item label="Department" span={3}>{studentInfo?.department}</Descriptions.Item>
            </Descriptions>

            <Descriptions bordered size="small" column={1} labelStyle={{ background: '#f5f5f5', color: '#000', fontWeight: 'bold', width: '20%' }} contentStyle={{ color: '#000' }}>
              <Descriptions.Item label="Occurrence Date">{formDate}</Descriptions.Item>
              <Descriptions.Item label="Occurrence Time">{formTimeEnabled ? formTime : '-'}</Descriptions.Item>
              <Descriptions.Item label="Location">{formLocation || '-'}</Descriptions.Item>
              <Descriptions.Item label="Diagnosis Name">{formInjuryType || '-'}</Descriptions.Item>
              <Descriptions.Item label="Symptoms & Cause" span={3} style={{ height: 180, verticalAlign: 'top', whiteSpace: 'pre-wrap' }}>
                {formCause || '-'}
              </Descriptions.Item>
            </Descriptions>
          </div>
        </div>
      )}

      {/* Global CSS to hide components on printing */}
      <style>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            margin: 0;
            padding: 0;
            background: #fff;
          }
        }
      `}</style>
    </div>
  );
}
