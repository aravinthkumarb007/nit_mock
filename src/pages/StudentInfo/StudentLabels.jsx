import React, { useState, useEffect } from 'react';
import { Input, Select, Button, Table, Checkbox, Space, Row, Col, Typography, message, Divider, Tag } from 'antd';
import { SearchOutlined, PrinterOutlined, ClearOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';
import FlowSteps from './components/FlowSteps';
import { space } from './components/tokens';

const { Text } = Typography;

// StudentLabels has no antd Form — every field is a raw controlled input.
// This wrapper only standardizes the label-above-control spacing (previously
// an inconsistent 6px/8px mix) without introducing real Form binding.
function LabeledField({ label, children, style }) {
  return (
    <div style={style}>
      <Text strong>{label}</Text>
      <div style={{ marginTop: space.xs }}>{children}</div>
    </div>
  );
}

export default function StudentLabels() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [view, setView] = useState('search'); // 'search' | 'results' | 'sheet-preview'
  const [studentsList, setStudentsList] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [searched, setSearched] = useState(false);

  // Left Form Criteria
  const [enrollmentStatus, setEnrollmentStatus] = useState('active'); // active | inactive | all
  const [studentClass, setStudentClass] = useState('all');
  const [deptCode, setDeptCode] = useState('all');
  const [studentId, setStudentId] = useState('');
  const [gradeFrom, setGradeFrom] = useState('');
  const [gradeTo, setGradeTo] = useState('');
  const [studentLastNameKana, setStudentLastNameKana] = useState('');
  const [studentFirstNameKana, setStudentFirstNameKana] = useState('');
  const [guarantorLastNameKana, setGuarantorLastNameKana] = useState('');
  const [guarantorFirstNameKana, setGuarantorFirstNameKana] = useState('');

  // Right Form Criteria
  const [registryDiv, setRegistryDiv] = useState('all');
  const [birthDate, setBirthDate] = useState('');
  const [genderCd, setGenderCd] = useState('all');
  const [isInternational, setIsInternational] = useState(false);
  const [printSetting, setPrintSetting] = useState('guarantor'); // guarantor | student | name_only | newsletter
  // R217: the source design documents exactly 2 real tack-seal paper
  // layouts — A4 10-up (2x5) 86.4x50.8mm and B4 20-up (4x5) 87x47mm — with
  // B4 described as the Academic Affairs default. Replaces the previously
  // invented a4_10/a4_12/a4_24 3-option list.
  const [paperChoice, setPaperChoice] = useState('b4_20'); // a4_10 | b4_20
  const [printSortOrder, setPrintSortOrder] = useState('id'); // id | class_dept_grade_id | zip
  const [showDeptName, setShowDeptName] = useState(true);
  const [showDeptAbbr, setShowDeptAbbr] = useState(true);
  const [showGrade, setShowGrade] = useState(true);
  // R217 P10/P11: guarantor name-kana are documented as real search prompts
  // on this screen. Wired into the visible form (Right Column) instead of
  // being removed, since they represent real, documented search fields.

  useEffect(() => {
    const allStudents = mockDb.getStudents();
    setStudentsList(allStudents);

    // Check if redirecting from student search with selected students
    const stateStudents = location.state?.selectedStudents;
    if (stateStudents && stateStudents.length > 0) {
      setFilteredStudents(stateStudents);
      setSearched(true);
      setView('results');
    }
  }, [location]);

  const handleSearch = () => {
    let result = [...studentsList];

    // Filter logic
    if (enrollmentStatus !== 'all') {
      const activeOnly = enrollmentStatus === 'active';
      result = result.filter(s => (s.statusCd === 'active') === activeOnly);
    }
    if (studentClass !== 'all') {
      result = result.filter(s => String(s.studentClassCd) === studentClass);
    }
    if (deptCode !== 'all') {
      result = result.filter(s => s.departmentCd === deptCode);
    }
    if (studentId) {
      result = result.filter(s => s.id.includes(studentId));
    }
    if (gradeFrom) {
      result = result.filter(s => s.grade >= parseInt(gradeFrom, 10));
    }
    if (gradeTo) {
      result = result.filter(s => s.grade <= parseInt(gradeTo, 10));
    }
    if (studentLastNameKana) {
      result = result.filter(s => s.lastNameKana?.includes(studentLastNameKana.toUpperCase()));
    }
    if (studentFirstNameKana) {
      result = result.filter(s => s.firstNameKana?.includes(studentFirstNameKana.toUpperCase()));
    }
    // R217 P10/P11: guarantor last/first name kana search prompts. mockData's
    // guarantor object has no dedicated kana fields (kanji lastName/firstName
    // only), so this matches against the kanji name as the closest available
    // proxy rather than leaving the prompt fully dead. Add real
    // guarantor.lastNameKana/firstNameKana fields to mockData.js if exact
    // kana matching is needed later.
    if (guarantorLastNameKana) {
      result = result.filter(s => s.guarantor?.lastName?.includes(guarantorLastNameKana));
    }
    if (guarantorFirstNameKana) {
      result = result.filter(s => s.guarantor?.firstName?.includes(guarantorFirstNameKana));
    }
    if (genderCd !== 'all') {
      result = result.filter(s => s.genderCd === genderCd);
    }
    if (isInternational) {
      result = result.filter(s => s.nationality && s.nationality !== 'JP');
    }

    // Sort logic
    if (printSortOrder === 'id') {
      result.sort((a, b) => a.id.localeCompare(b.id));
    } else if (printSortOrder === 'zip') {
      result.sort((a, b) => (a.address?.postalCode || '').localeCompare(b.address?.postalCode || ''));
    }

    setFilteredStudents(result);
    setSearched(true);
    setView('results');
    message.success(t('sl_searchCompleted', { count: result.length }));
  };

  const clearForm = () => {
    setEnrollmentStatus('active');
    setStudentClass('all');
    setDeptCode('all');
    setStudentId('');
    setGradeFrom('');
    setGradeTo('');
    setStudentLastNameKana('');
    setStudentFirstNameKana('');
    setGuarantorLastNameKana('');
    setGuarantorFirstNameKana('');
    setRegistryDiv('all');
    setBirthDate('');
    setGenderCd('all');
    setIsInternational(false);
    setPrintSetting('guarantor');
    setPaperChoice('b4_20');
    setPrintSortOrder('id');
    setShowDeptName(true);
    setShowDeptAbbr(true);
    setShowGrade(true);
    setFilteredStudents([]);
    setSearched(false);
    setView('search');
  };

  const triggerPrint = () => {
    if (filteredStudents.length === 0) {
      message.error(t('sl_noRecordsToPrint'));
      return;
    }
    setView('sheet-preview');
  };

  const getDeptNameAbbr = (cd) => {
    if (cd === 'M') return '機';
    if (cd === 'E') return '電';
    if (cd === 'I') return '情';
    if (cd === 'C') return '化';
    return cd;
  };

  const getDeptNameFull = (cd) => {
    if (cd === 'M') return '機械工学科';
    if (cd === 'E') return '電気電子通信工学科';
    if (cd === 'I') return '情報工学科';
    if (cd === 'C') return '応用化学科';
    return cd;
  };

  const columns = [
    { title: t('sl_colStudentId'), dataIndex: 'id', key: 'id', sorter: (a, b) => a.id.localeCompare(b.id) },
    { title: t('sl_colRegistryDiv'), key: 'status', render: (_, r) => (
        <Tag color={r.statusCd === 'active' ? 'blue' : 'gray'}>
          {r.statusCd === 'active' ? '在籍' : '除籍'}
        </Tag>
      )
    },
    { title: t('sl_colPostalCode'), key: 'zip', render: (_, r) => r.address?.postalCode ? `${r.address.postalCode.slice(0,3)}-${r.address.postalCode.slice(3)}` : '-' },
    { title: t('sl_colStudentName'), key: 'name', render: (_, r) => `${r.lastName} ${r.firstName}` },
    { title: t('sl_colGuarantorName'), key: 'guarantor', render: (_, r) => r.guarantor ? `${r.guarantor.lastName} ${r.guarantor.firstName}` : '-' },
    { title: t('sl_colGender'), key: 'gender', render: (_, r) => r.genderCd === '1' ? '男' : '女' }
  ];

  const flowSteps = [{ title: t('sl_stepSearch') }, { title: t('sl_stepResults') }, { title: t('sl_stepPreview') }];
  const flowCurrent = view === 'search' ? 0 : view === 'results' ? 1 : 2;

  return (
    <div>
      <div className="no-print">
        {/* Page Header */}
        <PageHeader
          title={t('sl_title')}
          subtitle={t('sl_subtitle')}
          action={
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/students/search')}>
              {t('sl_backToRegistry')}
            </Button>
          }
        />

        <FlowSteps steps={flowSteps} current={flowCurrent} />
      </div>

      {/* Criteria Card */}
      {(view === 'search' || view === 'results') && (
        <SectionCard title={t('sl_criteriaTitle')} className="no-print">
          <Row gutter={24}>
            {/* Left Column */}
            <Col span={12}>
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <LabeledField label={t('sl_enrollmentStatus')}>
                  <Select value={enrollmentStatus} onChange={setEnrollmentStatus} style={{ width: '100%' }}>
                    <Select.Option value="active">{t('sl_enrolledOnly')}</Select.Option>
                    <Select.Option value="inactive">{t('sl_expelledOnly')}</Select.Option>
                    <Select.Option value="all">{t('sl_all')}</Select.Option>
                  </Select>
                </LabeledField>

                <LabeledField label={t('sl_studentClassification')}>
                  <Select value={studentClass} onChange={setStudentClass} style={{ width: '100%' }}>
                    <Select.Option value="all">{t('sl_allClassifications')}</Select.Option>
                    <Select.Option value="1">{t('sl_undergraduate')}</Select.Option>
                    <Select.Option value="2">{t('sl_graduate')}</Select.Option>
                  </Select>
                </LabeledField>

                <LabeledField label={t('sl_departmentLabel')}>
                  <Select value={deptCode} onChange={setDeptCode} style={{ width: '100%' }}>
                    <Select.Option value="all">{t('sl_allDepartments')}</Select.Option>
                    <Select.Option value="M">M Mechanical Engineering</Select.Option>
                    <Select.Option value="E">E Electrical Engineering</Select.Option>
                    <Select.Option value="C">C Applied Chemistry</Select.Option>
                    <Select.Option value="I">I Information Engineering</Select.Option>
                  </Select>
                </LabeledField>

                <LabeledField label={t('sl_studentId')}>
                  <Input value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder={t('sl_studentIdPlaceholder')} style={{ width: '100%' }} />
                </LabeledField>

                <LabeledField label={t('sl_gradeRange')}>
                  <div style={{ display: 'flex', gap: space.sm, alignItems: 'center' }}>
                    <Select value={gradeFrom} onChange={setGradeFrom} placeholder={t('sl_fromPlaceholder')} style={{ flex: 1 }}>
                      <Select.Option value="">{t('sl_selectPlaceholder')}</Select.Option>
                      <Select.Option value="1">1</Select.Option>
                      <Select.Option value="2">2</Select.Option>
                      <Select.Option value="3">3</Select.Option>
                      <Select.Option value="4">4</Select.Option>
                    </Select>
                    <span>～</span>
                    <Select value={gradeTo} onChange={setGradeTo} placeholder={t('sl_toPlaceholder')} style={{ flex: 1 }}>
                      <Select.Option value="">{t('sl_selectPlaceholder')}</Select.Option>
                      <Select.Option value="1">1</Select.Option>
                      <Select.Option value="2">2</Select.Option>
                      <Select.Option value="3">3</Select.Option>
                      <Select.Option value="4">4</Select.Option>
                    </Select>
                  </div>
                </LabeledField>

                <Row gutter={12}>
                  <Col span={12}>
                    <LabeledField label={t('sl_studentLastNameKana')}>
                      <Input value={studentLastNameKana} onChange={(e) => setStudentLastNameKana(e.target.value)} placeholder="e.g. ﾆﾎﾝ" />
                    </LabeledField>
                  </Col>
                  <Col span={12}>
                    <LabeledField label={t('sl_studentFirstNameKana')}>
                      <Input value={studentFirstNameKana} onChange={(e) => setStudentFirstNameKana(e.target.value)} placeholder="e.g. ﾀﾛｳ" />
                    </LabeledField>
                  </Col>
                </Row>

                {/* R217 P10/P11: guarantor name-kana search prompts. These
                    existed as dead state (declared but never rendered) —
                    wired into the form since the design documents them as
                    real search prompts on this screen. */}
                <Row gutter={12}>
                  <Col span={12}>
                    <LabeledField label={t('sl_guarantorLastNameKana')}>
                      <Input value={guarantorLastNameKana} onChange={(e) => setGuarantorLastNameKana(e.target.value)} placeholder="e.g. ﾆﾎﾝ" />
                    </LabeledField>
                  </Col>
                  <Col span={12}>
                    <LabeledField label={t('sl_guarantorFirstNameKana')}>
                      <Input value={guarantorFirstNameKana} onChange={(e) => setGuarantorFirstNameKana(e.target.value)} placeholder="e.g. ｼｹﾞﾙ" />
                    </LabeledField>
                  </Col>
                </Row>
              </Space>
            </Col>

            {/* Right Column */}
            <Col span={12}>
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <LabeledField label={t('sl_registryDiv')}>
                  <Select value={registryDiv} onChange={setRegistryDiv} style={{ width: '100%' }}>
                    <Select.Option value="all">{t('sl_allRegistries')}</Select.Option>
                    <Select.Option value="enroll">{t('sl_admission')}</Select.Option>
                    <Select.Option value="transfer">{t('sl_transfer')}</Select.Option>
                    <Select.Option value="repeat">{t('sl_repeat')}</Select.Option>
                  </Select>
                </LabeledField>

                <LabeledField label={t('sl_genderLabel')}>
                  <Select value={genderCd} onChange={setGenderCd} style={{ width: '100%' }}>
                    <Select.Option value="all">{t('sl_allGenders')}</Select.Option>
                    <Select.Option value="1">{t('sl_male')}</Select.Option>
                    <Select.Option value="2">{t('sl_female')}</Select.Option>
                  </Select>
                </LabeledField>

                <LabeledField label={t('sl_nationalityLabel')}>
                  <Checkbox checked={isInternational} onChange={(e) => setIsInternational(e.target.checked)}>
                    {t('sl_internationalOnly')}
                  </Checkbox>
                </LabeledField>

                <LabeledField label={t('sl_printTarget')}>
                  <Select value={printSetting} onChange={setPrintSetting} style={{ width: '100%' }}>
                    <Select.Option value="guarantor">{t('sl_printGuarantor')}</Select.Option>
                    <Select.Option value="student">{t('sl_printStudent')}</Select.Option>
                    <Select.Option value="name_only">{t('sl_printNameOnly')}</Select.Option>
                    <Select.Option value="newsletter">{t('sl_printJoint')}</Select.Option>
                  </Select>
                </LabeledField>

                <LabeledField label={t('sl_paperLayout')}>
                  <Select value={paperChoice} onChange={setPaperChoice} style={{ width: '100%' }}>
                    <Select.Option value="a4_10">{t('sl_paperA4')}</Select.Option>
                    <Select.Option value="b4_20">{t('sl_paperB4')}</Select.Option>
                  </Select>
                </LabeledField>

                <LabeledField label={t('sl_sortOrder')}>
                  <Select value={printSortOrder} onChange={setPrintSortOrder} style={{ width: '100%' }}>
                    <Select.Option value="id">{t('sl_sortById')}</Select.Option>
                    <Select.Option value="class_dept_grade_id">{t('sl_sortByClassDeptGradeId')}</Select.Option>
                    <Select.Option value="zip">{t('sl_sortByZip')}</Select.Option>
                  </Select>
                </LabeledField>

                <LabeledField label={t('sl_metaOptions')}>
                  <div style={{ display: 'flex', gap: space.md }}>
                    <Checkbox checked={showDeptName} onChange={(e) => setShowDeptName(e.target.checked)}>{t('sl_deptName')}</Checkbox>
                    <Checkbox checked={showDeptAbbr} onChange={(e) => setShowDeptAbbr(e.target.checked)}>{t('sl_deptAbbr')}</Checkbox>
                    <Checkbox checked={showGrade} onChange={(e) => setShowGrade(e.target.checked)}>{t('sl_gradeCheckbox')}</Checkbox>
                  </div>
                </LabeledField>
              </Space>
            </Col>
          </Row>

          <Divider />

          <Row justify="center">
            <Space size="large">
              <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                {t('search')}
              </Button>
              <Button icon={<ClearOutlined />} onClick={clearForm}>
                {t('reset')}
              </Button>
              {searched && (
                <Button type="primary" icon={<PrinterOutlined />} onClick={triggerPrint}>
                  {t('sl_printPreviewButton')}
                </Button>
              )}
            </Space>
          </Row>
        </SectionCard>
      )}

      {/* Search Results List */}
      {view === 'results' && searched && (
        <SectionCard title={t('sl_resultListTitle', { count: filteredStudents.length })} className="no-print" noMargin bodyStyle={{ padding: 0 }}>
          <Table
            bordered
            size="small"
            dataSource={filteredStudents}
            columns={columns}
            rowKey="id"
            pagination={{ pageSize: 5 }}
            locale={{ emptyText: t('noResults') }}
          />
        </SectionCard>
      )}

      {/* Sticker Sheet Print Preview */}
      {view === 'sheet-preview' && (
        <div style={{ padding: '16px', background: '#fff', color: '#000', minHeight: '100vh' }}>
          {/* Header Actions */}
          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20, borderBottom: '1px solid #d9d9d9', paddingBottom: 10 }}>
            <Button onClick={() => setView('results')}>{t('sl_backToResults')}</Button>
            <Button type="primary" icon={<PrinterOutlined />} onClick={() => confirmPrint({ t, detail: t('sl_printConfirm', { count: filteredStudents.length }), onOk: () => window.print() })}>
              {t('sl_printSavePdf')}
            </Button>
          </div>

          {/* Sticker Grid (Formatted according to paperChoice) */}
          <div style={{
            display: 'grid',
            // R217: A4 10-up is 2x5 (2 columns); B4 20-up is 4x5 (4 columns).
            gridTemplateColumns: paperChoice === 'a4_10' ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
            gap: '12px 10px',
            padding: '10px 0'
          }}>
            {filteredStudents.map(student => {
              let targetZip = '';
              let targetAddress = '';
              let targetName = '';

              if (printSetting === 'guarantor' && student.guarantor) {
                targetZip = student.guarantor.postalCode ? `${student.guarantor.postalCode.slice(0,3)}-${student.guarantor.postalCode.slice(3)}` : '';
                targetAddress = `${student.guarantor.prefecture || ''} ${student.guarantor.city || ''} ${student.guarantor.street || ''}`;
                targetName = `${student.guarantor.lastName} ${student.guarantor.firstName} 様`;
              } else if (printSetting === 'student') {
                targetZip = student.address?.postalCode ? `${student.address.postalCode.slice(0,3)}-${student.address.postalCode.slice(3)}` : '';
                targetAddress = `${student.address?.prefecture || ''} ${student.address?.city || ''} ${student.address?.street || ''}`;
                targetName = `${student.lastName} ${student.firstName} 様`;
              } else if (printSetting === 'name_only') {
                targetName = `${student.lastName} ${student.firstName}`;
              } else {
                targetZip = student.address?.postalCode ? `${student.address.postalCode.slice(0,3)}-${student.address.postalCode.slice(3)}` : '';
                targetAddress = `${student.address?.prefecture || ''} ${student.address?.city || ''} ${student.address?.street || ''}`;
                targetName = `${student.guarantor ? student.guarantor.lastName : student.lastName} 御中`;
              }

              let footString = '';
              if (showDeptName || showDeptAbbr || showGrade) {
                const parts = [student.id];
                if (showDeptName) parts.push(showDeptAbbr ? getDeptNameAbbr(student.departmentCd) : getDeptNameFull(student.departmentCd));
                if (showGrade) parts.push(`${student.grade}年`);
                footString = parts.join(' ');
              }

              return (
                <div key={student.id} style={{
                  border: '1px dashed #bfbfbf',
                  borderRadius: '4px',
                  padding: '16px 20px',
                  height: paperChoice === 'b4_20' ? '120px' : '140px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  background: '#fdfdfd',
                  fontSize: '12px',
                  color: '#000'
                }}>
                  <div style={{ fontSize: '13px', fontWeight: 'bold' }}>
                    {targetZip && `〒 ${targetZip}`}
                  </div>
                  <div style={{ flex: 1, marginTop: '8px', lineHeight: '1.4', fontSize: '12px' }}>
                    {targetAddress}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '6px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 'bold' }}>{targetName}</div>
                    <div style={{ fontSize: '10px', color: '#555' }}>{footString}</div>
                  </div>
                </div>
              );
            })}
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
