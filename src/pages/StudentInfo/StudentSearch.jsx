import React, { useState, useEffect } from 'react';
import { Table, Form, Input, Select, Button, Space, Typography, Tag, Row, Col, Divider, message, Modal, Checkbox } from 'antd';
import { SearchOutlined, EditOutlined, PrinterOutlined, ClearOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';
import { space } from './components/tokens';

const { Text } = Typography;

export default function StudentSearch() {
  const { t } = useLanguage();
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [searchForm] = Form.useForm();
  const navigate = useNavigate();

  // R207 §1.6, R02: default sort is ascending by Student ID, and this must be
  // the sort order actually applied on load — not merely available as a
  // manual column sort. R207 §1.3 B01: a blank search (no filters entered)
  // must return ALL records, not zero — so the default view below reuses
  // the same "no filters -> full roster" path the Search button itself uses.
  const sortByIdAsc = (list) => [...list].sort((a, b) => a.id.localeCompare(b.id));

  useEffect(() => {
    setFilteredStudents(sortByIdAsc(mockDb.getStudents()));
  }, []);

  const handleSearch = (values) => {
    const list = mockDb.getStudents().filter(s => {
      // Basic Search Match
      const matchId = !values.id || (
        values.matchType === 'starts' ? s.id.startsWith(values.id) :
        values.matchType === 'ends' ? s.id.endsWith(values.id) :
        s.id.includes(values.id)
      );

      // Name Kanji Search
      const matchNameKanji = (!values.lastNameKanji || s.lastName.includes(values.lastNameKanji)) &&
                            (!values.firstNameKanji || s.firstName.includes(values.firstNameKanji));

      // Name Kana Search
      const matchLastNameKana = !values.lastNameKana || s.lastNameKana.includes(values.lastNameKana);
      const matchFirstNameKana = !values.firstNameKana || s.firstNameKana.includes(values.firstNameKana);

      // Other Demographics & Classifications
      const matchDept = !values.departmentCd || values.departmentCd === 'all' || s.departmentCd === values.departmentCd;
      const matchClass = !values.studentClassCd || values.studentClassCd === 'all' || s.studentClassCd === parseInt(values.studentClassCd);
      const matchGrade = !values.grade || values.grade === 'all' || s.grade === parseInt(values.grade);

      // R207 §1.6 filter #10: 在籍区分 (Enrollment Category) is a 3-way rule:
      // "Enrolled only" (在籍F='*') / "Not enrolled" (anything else, incl.
      // NULL) / "All" (filter not applied at all). Do not treat "not
      // enrolled" as a fixed status string match — it's everything that
      // ISN'T the enrolled flag.
      const matchStatus =
        !values.statusCd || values.statusCd === 'all'
          ? true
          : values.statusCd === 'active'
          ? s.statusCd === 'active'
          : s.statusCd !== 'active';
      const matchRegistry = !values.registryCd || values.registryCd === 'all' || s.registryCd === values.registryCd;

      const matchGender = !values.gender || values.gender === 'all' || s.gender === values.gender;
      const matchBirthdate = !values.birthdate || s.birthdate === values.birthdate;

      // R207 §1.6 filter #20: the 国籍 (Nationality) control is a SINGLE
      // checkbox meaning "has a non-blank nationality value" (an
      // is-foreign-national toggle) — it is NOT a country picker. When
      // checked, it filters to students whose nationality is present and not
      // Japan; when unchecked, it applies no filter at all.
      const matchNationality = !values.foreignNationalOnly || (s.nationality && s.nationality !== 'JP');

      // Address Match
      const matchStudentPref = !values.studentPref || !s.address || s.address.prefecture === values.studentPref;
      const matchStudentCity = !values.studentCity || !s.address || s.address.city.includes(values.studentCity);
      const matchStudentPostal = !values.studentPostal || !s.address || s.address.zip.includes(values.studentPostal);

      // Guarantor Match
      const matchGuarantorPref = !values.guarantorPref || !s.guarantor || s.guarantor.prefecture === values.guarantorPref;
      const matchGuarantorCity = !values.guarantorCity || !s.guarantor || s.guarantor.city.includes(values.guarantorCity);
      const matchGuarantorPostal = !values.guarantorPostal || !s.guarantor || s.guarantor.zip.includes(values.guarantorPostal);

      // High School Origin Match
      const matchOriginPref = !values.originPref || !s.highSchool || s.highSchool.prefecture === values.originPref;
      const matchOriginSchool = !values.originSchool || !s.highSchool || s.highSchool.name.includes(values.originSchool);

      return matchId && matchNameKanji && matchLastNameKana && matchFirstNameKana &&
             matchDept && matchClass && matchGrade && matchStatus && matchRegistry &&
             matchGender && matchBirthdate && matchNationality &&
             matchStudentPref && matchStudentCity && matchStudentPostal &&
             matchGuarantorPref && matchGuarantorCity && matchGuarantorPostal &&
             matchOriginPref && matchOriginSchool;
    });

    setFilteredStudents(sortByIdAsc(list));
    message.success(t('ss_searchCompleted', { count: list.length }));
  };

  const triggerPrint = (record) => {
    setSelectedStudent(record);
    setIsCertModalOpen(true);
  };

  const onSelectChange = (newSelectedRowKeys) => {
    setSelectedRowKeys(newSelectedRowKeys);
  };

  const navigateToLabels = () => {
    const selected = mockDb.getStudents().filter(s => selectedRowKeys.includes(s.id));
    navigate('/students/labels', { state: { selectedStudents: selected } });
  };

  const prefectures = [
    'Hokkaido', 'Aomori', 'Iwate', 'Miyagi', 'Akita', 'Yamagata', 'Fukushima',
    'Ibaraki', 'Tochigi', 'Gunma', 'Saitama', 'Chiba', 'Tokyo', 'Kanagawa',
    'Niigata', 'Toyama', 'Ishikawa', 'Fukui', 'Yamanashi', 'Nagano', 'Gifu',
    'Shizuoka', 'Aichi', 'Mie', 'Shiga', 'Kyoto', 'Osaka', 'Hyogo', 'Nara',
    'Wakayama', 'Tottori', 'Shimane', 'Okayama', 'Hiroshima', 'Yamaguchi',
    'Tokushima', 'Kagawa', 'Ehime', 'Kochi', 'Fukuoka', 'Saga', 'Nagasaki',
    'Kumamoto', 'Oita', 'Miyazaki', 'Kagoshima', 'Okinawa'
  ];

  const columns = [
    { title: t('ss_colId'), dataIndex: 'id', key: 'id', sorter: (a, b) => a.id.localeCompare(b.id) },
    { title: t('ss_colName'), key: 'name', render: (_, r) => `${r.lastName} ${r.firstName}` },
    { title: t('ss_colNameKana'), key: 'nameKana', render: (_, r) => `${r.lastNameKana} ${r.firstNameKana}` },
    { title: t('ss_colGrade'), dataIndex: 'grade', key: 'grade', render: (g) => t('ss_colGradeValue', { grade: g }) },
    { title: t('ss_colDepartment'), dataIndex: 'departmentCd', key: 'departmentCd', render: (dept) => {
        const depts = { M: t('ss_mechanical'), E: t('ss_electrical'), I: t('ss_information') };
        return depts[dept] || dept;
      }
    },
    { title: t('ss_colStatus'), dataIndex: 'statusCd', key: 'statusCd', render: (st) => (
        <Tag color={st === 'active' ? 'blue' : 'gray'}>
          {st === 'active' ? t('ss_colEnrolled') : t('ss_colInactive')}
        </Tag>
      )
    },
    { title: t('ss_colActions'), key: 'actions', render: (_, record) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => navigate(`/students/details/${record.id}`)}>{t('edit')}</Button>
          <Button icon={<PrinterOutlined />} onClick={() => triggerPrint(record)}>{t('print')}</Button>
        </Space>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title={t('ss_title')}
        subtitle={t('ss_subtitle')}
        action={
          <Button type="primary" icon={<UserOutlined />} onClick={() => navigate('/students/details/new')}>
            {t('ss_registerStudent')}
          </Button>
        }
      />

      <SectionCard>
        <Form form={searchForm} onFinish={handleSearch} layout="vertical">
          {/* BASIC SEARCH FILTERS */}
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="id" label={t('ss_studentId')}>
                <Input placeholder="e.g. 20261001" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="departmentCd" label={t('ss_department')} initialValue="all">
                <Select placeholder={t('search')}>
                  <Select.Option value="all">{t('ss_allDepartments')}</Select.Option>
                  <Select.Option value="M">{t('ss_mechanical')}</Select.Option>
                  <Select.Option value="E">{t('ss_electrical')}</Select.Option>
                  <Select.Option value="I">{t('ss_information')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="matchType" label={t('ss_matchType')} initialValue="contains">
                <Select>
                  <Select.Option value="contains">{t('ss_matchContains')}</Select.Option>
                  <Select.Option value="starts">{t('ss_matchStarts')}</Select.Option>
                  <Select.Option value="ends">{t('ss_matchEnds')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6} style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 24 }}>
              <Space>
                <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>{t('search')}</Button>
                <Button onClick={() => { searchForm.resetFields(); setFilteredStudents(sortByIdAsc(mockDb.getStudents())); }} icon={<ClearOutlined />}>{t('reset')}</Button>
                <Button type="link" onClick={() => setShowAdvanced(!showAdvanced)}>
                  {showAdvanced ? t('ss_hideAdvanced') : t('ss_showAdvanced')}
                </Button>
              </Space>
            </Col>
          </Row>

          {/* COLLAPSIBLE ADVANCED SEARCH FILTERS */}
          {showAdvanced && (
            <SectionCard title={t('ss_advancedFiltersTitle')} noMargin style={{ marginTop: space.sm }}>
              <Row gutter={16}>
                <Col span={6}>
                  <Form.Item name="studentClassCd" label={t('ss_studentClass')} initialValue="all">
                    <Select>
                      <Select.Option value="all">{t('ss_allClassifications')}</Select.Option>
                      <Select.Option value="1">{t('ss_undergraduate')}</Select.Option>
                      <Select.Option value="2">{t('ss_graduate')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="grade" label={t('ss_gradeLevel')} initialValue="all">
                    <Select>
                      <Select.Option value="all">{t('ss_allGrades')}</Select.Option>
                      <Select.Option value="1">{t('ss_grade1')}</Select.Option>
                      <Select.Option value="2">{t('ss_grade2')}</Select.Option>
                      <Select.Option value="3">{t('ss_grade3')}</Select.Option>
                      <Select.Option value="4">{t('ss_grade4')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={6}>
                  {/* R207 P04: default is "Enrolled only" (在籍者のみ), not "All" —
                      confirmed default per the design doc's dropdown spec. */}
                  <Form.Item name="statusCd" label={t('ss_enrollmentStatus')} initialValue="active">
                    <Select>
                      <Select.Option value="active">{t('ss_enrolledOnly')}</Select.Option>
                      <Select.Option value="inactive">{t('ss_notEnrolled')}</Select.Option>
                      <Select.Option value="all">{t('ss_all')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="registryCd" label={t('ss_registryClass')} initialValue="all">
                    <Select>
                      <Select.Option value="all">{t('ss_allClasses')}</Select.Option>
                      <Select.Option value="regular">{t('ss_regularStudent')}</Select.Option>
                      <Select.Option value="auditor">{t('ss_auditingStudent')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={6}>
                  <Form.Item name="lastNameKanji" label={t('ss_lastNameKanji')}>
                    <Input placeholder="e.g. 日本" />
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="firstNameKanji" label={t('ss_firstNameKanji')}>
                    <Input placeholder="e.g. 太郎" />
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="lastNameKana" label={t('ss_lastNameKana')}>
                    <Input placeholder="e.g. ﾆﾎﾝ" />
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="firstNameKana" label={t('ss_firstNameKana')}>
                    <Input placeholder="e.g. ﾀﾛｳ" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={6}>
                  <Form.Item name="gender" label={t('ss_gender')} initialValue="all">
                    <Select>
                      <Select.Option value="all">{t('ss_all')}</Select.Option>
                      <Select.Option value="1">{t('ss_male')}</Select.Option>
                      <Select.Option value="2">{t('ss_female')}</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="birthdate" label={t('ss_birthdate')}>
                    <Input placeholder="YYYY-MM-DD" />
                  </Form.Item>
                </Col>
                <Col span={6}>
                  {/* R207 §1.6 filter #20: this is a single checkbox meaning
                      "has a non-blank nationality value" (foreign-national
                      toggle) — NOT a nationality/country picker. Unchecked =
                      no filter applied at all (matches every student). */}
                  <Form.Item name="foreignNationalOnly" label={t('ss_nationality')} valuePropName="checked" initialValue={false}>
                    <Checkbox>{t('ss_internationalOnly')}</Checkbox>
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="originSchool" label={t('ss_highSchoolName')}>
                    <Input placeholder="e.g. Miyashiro HS" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item name="certPrintDateRange" label={t('ss_certPrintDate')}>
                    <Space>
                      <Form.Item name={['certPrintDate', 'from']} noStyle>
                        <Input placeholder="YYYY-MM-DD" />
                      </Form.Item>
                      <span>~</span>
                      <Form.Item name={['certPrintDate', 'to']} noStyle>
                        <Input placeholder="YYYY-MM-DD" />
                      </Form.Item>
                    </Space>
                  </Form.Item>
                </Col>
              </Row>

              <Divider style={{ margin: `${space.sm}px 0` }} orientation="left" plain>
                <Text type="secondary" style={{ fontSize: 12 }}>{t('ss_studentContactCoords')}</Text>
              </Divider>

              <Row gutter={16}>
                <Col span={6}>
                  <Form.Item name="studentPostal" label={t('ss_studentPostal')}>
                    <Input placeholder="1234567" />
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="studentPref" label={t('ss_studentPref')}>
                    <Select placeholder={t('search')} allowClear>
                      {prefectures.map(pref => (
                        <Select.Option key={pref} value={pref}>{pref}</Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="studentCity" label={t('ss_studentCity')}>
                    <Input placeholder="e.g. Miyashiro-machi" />
                  </Form.Item>
                </Col>
              </Row>

              <Divider style={{ margin: `${space.sm}px 0` }} orientation="left" plain>
                <Text type="secondary" style={{ fontSize: 12 }}>{t('ss_guarantorCoords')}</Text>
              </Divider>

              <Row gutter={16}>
                <Col span={6}>
                  <Form.Item name="guarantorPostal" label={t('ss_guarantorPostal')}>
                    <Input placeholder="1234567" />
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="guarantorPref" label={t('ss_guarantorPref')}>
                    <Select placeholder={t('search')} allowClear>
                      {prefectures.map(pref => (
                        <Select.Option key={pref} value={pref}>{pref}</Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="guarantorCity" label={t('ss_guarantorCity')}>
                    <Input placeholder="e.g. Omiya-ku" />
                  </Form.Item>
                </Col>
                <Col span={6}>
                  <Form.Item name="originPref" label={t('ss_originPref')}>
                    <Select placeholder={t('search')} allowClear>
                      {prefectures.map(pref => (
                        <Select.Option key={pref} value={pref}>{pref}</Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
              </Row>
            </SectionCard>
          )}
        </Form>
      </SectionCard>

      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text type="secondary">{t('ss_selectHint')}</Text>
        <Button
          type="primary"
          icon={<PrinterOutlined />}
          disabled={selectedRowKeys.length === 0}
          onClick={() => confirmPrint({ t, detail: t('sl_printConfirm', { count: selectedRowKeys.length }), onOk: navigateToLabels })}
        >
          {t('ss_printSelected', { count: selectedRowKeys.length })}
        </Button>
      </div>

      <Table
        bordered
        size="small"
        rowSelection={{ selectedRowKeys, onChange: onSelectChange }}
        columns={columns}
        dataSource={filteredStudents}
        rowKey="id"
        pagination={{ pageSize: 5 }}
        locale={{ emptyText: t('noResults') }}
      />

      {/* CARD PRINT MODAL */}
      <Modal
        title={t('ss_cardModalTitle')}
        open={isCertModalOpen}
        onCancel={() => setIsCertModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setIsCertModalOpen(false)}>{t('close')}</Button>,
          <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => confirmPrint({ t, detail: t('ss_cardPrintNow'), onOk: () => window.print() })}>{t('ss_printSavePdf')}</Button>
        ]}
      >
        <div className="print-area" style={{ padding: 24, border: '1px solid var(--color-primary)', background: '#fff', borderRadius: 8, maxWidth: 350, margin: '0 auto', color: '#000' }}>
          <div style={{ textAlign: 'center', background: 'var(--color-primary)', padding: 8, color: '#fff', borderRadius: '4px 4px 0 0', fontWeight: 'bold' }}>
            STUDENT IDENTIFICATION CARD
          </div>
          <div style={{ display: 'flex', marginTop: 16 }}>
            <div style={{ width: 100, height: 120, background: '#e6f7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 16 }}>
              <UserOutlined style={{ fontSize: 40, color: 'var(--color-primary)' }} />
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.8 }}>
              <div><strong>ID:</strong> {selectedStudent?.id}</div>
              <div><strong>Name:</strong> {selectedStudent?.firstName} {selectedStudent?.lastName}</div>
              <div><strong>Dept:</strong> {selectedStudent?.departmentCd === 'I' ? 'Information Eng.' : selectedStudent?.departmentCd === 'E' ? 'Electrical Eng.' : 'Mechanical Eng.'}</div>
              <div><strong>Grade:</strong> Year {selectedStudent?.grade}</div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
