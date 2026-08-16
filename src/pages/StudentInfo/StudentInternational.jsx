import React, { useState, useEffect } from 'react';
import { Table, Form, Input, Select, Button, Space, Tag, Row, Col, Modal, message, Divider, Typography } from 'antd';
import { SearchOutlined, UserAddOutlined, EditOutlined, ClearOutlined } from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';

const { Text } = Typography;

export default function StudentInternational() {
  const { t } = useLanguage();
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [searchForm] = Form.useForm();
  const [editForm] = Form.useForm();

  useEffect(() => {
    // Load initial student database
    const allStudents = mockDb.getStudents();
    setStudents(allStudents);
    // R241: per the Cognos design, this screen's base population is a LEFT
    // JOIN that shows ALL students (most of whom have blank international
    // columns) — it is NOT scoped to non-Japanese nationality in the source
    // design. The hard-filter below to non-JP nationality is a
    // deliberate-looking deviation from that LEFT JOIN base population. Not
    // silently changing this — it's a business-scope decision for the client
    // to confirm (keep the narrower "international students only" view, or
    // restore the full LEFT JOIN population) — so the filter stays as-is
    // pending that confirmation.
    const internationalOnly = allStudents.filter(s => s.nationality && s.nationality !== 'JP');
    setFilteredStudents(internationalOnly);
  }, []);

  const handleSearch = (values) => {
    const list = students.filter(s => {
      // Basic Search Match
      const matchId = !values.studentId || (
        values.matchType === 'starts' ? s.id.startsWith(values.studentId) :
        values.matchType === 'ends' ? s.id.endsWith(values.studentId) :
        s.id.includes(values.studentId)
      );

      // Name Kanji Search
      const matchLastNameKanji = !values.lastNameKanji || s.lastName.includes(values.lastNameKanji);
      const matchFirstNameKanji = !values.firstNameKanji || s.firstName.includes(values.firstNameKanji);

      // Name Kana Search
      const matchLastNameKana = !values.lastNameKana || s.lastNameKana.includes(values.lastNameKana);
      const matchFirstNameKana = !values.firstNameKana || s.firstNameKana.includes(values.firstNameKana);

      // Other Prompts
      const matchNationality = !values.nationality || (s.nationality && s.nationality.toLowerCase().includes(values.nationality.toLowerCase()));
      const matchVisa = !values.visaType || values.visaType === 'all' || s.visaType === values.visaType;
      const matchAdmission = !values.admissionDate || s.admissionDate === values.admissionDate;
      const matchStatus = !values.statusCd || values.statusCd === 'all' || s.statusCd === values.statusCd;

      // R241: missing 在留資格満了日 (residence-status expiry) From/To
      // date-range filter, added following the same From/To range pattern
      // used elsewhere (e.g. student ID range in StudentPhotos.jsx).
      const matchExpiryFrom = !values.visaExpiryFrom || (s.visaExpiry && s.visaExpiry >= values.visaExpiryFrom);
      const matchExpiryTo = !values.visaExpiryTo || (s.visaExpiry && s.visaExpiry <= values.visaExpiryTo);

      return matchId && matchLastNameKanji && matchFirstNameKanji &&
             matchLastNameKana && matchFirstNameKana &&
             matchNationality && matchVisa && matchAdmission && matchStatus &&
             matchExpiryFrom && matchExpiryTo;
    });

    setFilteredStudents(list);
    message.success(t('si_searchCompleted', { count: list.length }));
  };

  const handleOpenAddModal = () => {
    setEditingRecord(null);
    editForm.resetFields();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (record) => {
    setEditingRecord(record);
    editForm.setFieldsValue({
      id: record.id,
      lastName: record.lastName,
      firstName: record.firstName,
      lastNameKana: record.lastNameKana,
      firstNameKana: record.firstNameKana,
      grade: record.grade,
      departmentCd: record.departmentCd,
      genderCd: record.genderCd,
      nationality: record.nationality,
      nameRomaji: record.nameRomaji || '',
      visaType: record.visaType || '留学',
      residencePeriodText: record.residencePeriodText || '',
      residenceStartDate: record.residenceStartDate || '',
      visaExpiry: record.visaExpiry || '2027-09-30',
      residenceCardNo: record.residenceCardNo || '',
      housingInsurance: record.housingInsurance || '',
      housingInsuranceExpiry: record.housingInsuranceExpiry || '',
      activityOutsideStatus: record.activityOutsideStatus || '',
      specialNotes: record.specialNotes || ''
    });
    setIsModalOpen(true);
  };

  const handleSaveRecord = (values) => {
    confirmSave({
      t,
      detail: editingRecord ? t('si_updateConfirm') : t('si_registerConfirm'),
      onOk: () => doSaveRecord(values),
    });
  };

  // R239/R240: 学生分類CD and 学籍番号 are the composite key and are marked
  // "更新不可" (immutable once set) — 国籍 (nationality) is likewise owned by
  // 002_学籍基本情報MST, not editable from this screen, so it is never
  // written here even though it is still shown for context.
  const internationalFields = (values) => ({
    nameRomaji: values.nameRomaji,
    visaType: values.visaType,
    residencePeriodText: values.residencePeriodText,
    residenceStartDate: values.residenceStartDate,
    visaExpiry: values.visaExpiry,
    residenceCardNo: values.residenceCardNo,
    housingInsurance: values.housingInsurance,
    housingInsuranceExpiry: values.housingInsuranceExpiry,
    activityOutsideStatus: values.activityOutsideStatus,
    specialNotes: values.specialNotes,
    // Node DBマッピング rows 10/37: 更新日時/更新者 are always server-computed
    // from "now" + the logged-in user, never taken from client input.
    internationalUpdatedAt: new Date().toISOString(),
    internationalUpdatedBy: 'current_user'
  });

  const doSaveRecord = (values) => {
    if (editingRecord) {
      // Find and update the existing student object in mockDb
      const studentToUpdate = students.find(s => s.id === editingRecord.id);
      if (studentToUpdate) {
        const updatedStudent = { ...studentToUpdate, ...internationalFields(values) };
        mockDb.saveStudent(updatedStudent);

        // Refresh local state from mockDb
        const refreshed = mockDb.getStudents();
        setStudents(refreshed);
        setFilteredStudents(refreshed.filter(s => s.nationality && s.nationality !== 'JP'));
        message.success(t('si_updateSuccess'));
      }
    } else {
      // R240 New Registration: per the design doc this creates the FIRST
      // 留学生 row for an existing student — 学籍番号/学生分類CD/氏名/nationality
      // here stand in for that "resolve an existing student" step, since the
      // mock has no separate student-lookup-then-attach flow.
      const newStudent = {
        id: values.id,
        lastName: values.lastName,
        firstName: values.firstName,
        lastNameKana: 'ﾘｭｳｶﾞｸ',
        firstNameKana: 'ｾｲ',
        grade: 1,
        departmentCd: 'I',
        statusCd: 'active',
        studentClassCd: 1,
        nationality: values.nationality,
        ...internationalFields(values),
        address: { postalCode: '', prefecture: '', city: '', street: '', phone: '' },
        guarantor: { lastName: '', firstName: '', postalCode: '', prefecture: '', city: '', street: '', relation: '' },
        emergencyContact: { lastName: '', firstName: '', lastNameKana: '', firstNameKana: '', relationToGuarantor: '', relationToStudent: '', phone: '', mobilePhone: '' },
        highSchool: { name: '', prefecture: '', teacher: '', activities: '' }
      };
      mockDb.saveStudent(newStudent);

      // Refresh local state from mockDb
      const refreshed = mockDb.getStudents();
      setStudents(refreshed);
      setFilteredStudents(refreshed.filter(s => s.nationality && s.nationality !== 'JP'));
      message.success(t('si_registerSuccess'));
    }
    setIsModalOpen(false);
  };

  const columns = [
    { title: t('si_colStudentId'), dataIndex: 'id', key: 'id' },
    { title: t('si_colNameKanji'), key: 'nameKanji', render: (_, r) => `${r.lastName} ${r.firstName}` },
    { title: t('si_colNameKana'), key: 'nameKana', render: (_, r) => `${r.lastNameKana} ${r.firstNameKana}` },
    { title: t('si_colNationality'), dataIndex: 'nationality', key: 'nationality', render: (val) => <Tag color="blue">{val}</Tag> },
    { title: t('si_colVisaStatus'), dataIndex: 'visaType', key: 'visaType', render: (val) => val || '留学' },
    { title: t('si_colVisaExpiry'), dataIndex: 'visaExpiry', key: 'visaExpiry', render: (val) => val || '2027-09-30' },
    { title: t('si_colActions'), key: 'actions', render: (_, record) => (
        <Button icon={<EditOutlined />} onClick={() => handleOpenEditModal(record)}>{t('edit')}</Button>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title={t('si_title')}
        subtitle={t('si_subtitle')}
        action={
          <Button type="primary" icon={<UserAddOutlined />} onClick={handleOpenAddModal}>
            {t('si_addButton')}
          </Button>
        }
      />

      {/* SEARCH PROMPTS CARD */}
      <SectionCard title={t('si_queryTitle')}>
        <Form form={searchForm} onFinish={handleSearch} layout="vertical">
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="studentId" label={t('si_studentId')}>
                <Input placeholder={t('si_studentIdPlaceholder')} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="nationality" label={t('si_nationality')}>
                <Input placeholder={t('si_nationalityPlaceholder')} />
              </Form.Item>
            </Col>
            <Col span={6}>
              {/* R241: replaced the invented/incomplete visa-status list with
                  the exact 4 documented 在留資格 values. */}
              <Form.Item name="visaType" label={t('si_visaStatus')} initialValue="all">
                <Select>
                  <Select.Option value="all">{t('si_allStatuses')}</Select.Option>
                  <Select.Option value="留学">{t('si_visaStudent')}</Select.Option>
                  <Select.Option value="定住">{t('si_visaLongTerm')}</Select.Option>
                  <Select.Option value="永住">{t('si_visaPermanent')}</Select.Option>
                  <Select.Option value="家族滞在">{t('si_visaFamily')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="matchType" label={t('si_matchType')} initialValue="contains">
                <Select>
                  <Select.Option value="contains">{t('si_matchContains')}</Select.Option>
                  <Select.Option value="starts">{t('si_matchStarts')}</Select.Option>
                  <Select.Option value="ends">{t('si_matchEnds')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="lastNameKanji" label={t('si_lastNameKanji')}>
                <Input placeholder="e.g. 張" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="firstNameKanji" label={t('si_firstNameKanji')}>
                <Input placeholder="e.g. 敏" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="lastNameKana" label={t('si_lastNameKana')}>
                <Input placeholder="e.g. ﾁｮｳ" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="firstNameKana" label={t('si_firstNameKana')}>
                <Input placeholder="e.g. ﾋﾞﾝ" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="admissionDate" label={t('si_admissionDate')}>
                <Input placeholder="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="statusCd" label={t('si_enrollmentStatus')} initialValue="all">
                <Select>
                  <Select.Option value="all">{t('si_all')}</Select.Option>
                  <Select.Option value="active">{t('si_enrolled')}</Select.Option>
                  <Select.Option value="inactive">{t('si_inactive')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            {/* R241: missing 在留資格満了日 (residence-status expiry) From/To
                date-range filter, following the same From/To range pattern
                used for the Student ID range in StudentPhotos.jsx. */}
            <Col span={6}>
              <Form.Item name="visaExpiryFrom" label={t('si_expiryFrom')}>
                <Input placeholder="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="visaExpiryTo" label={t('si_expiryTo')}>
                <Input placeholder="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col span={12} style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 24 }}>
              <Space>
                <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>{t('search')}</Button>
                <Button onClick={() => { searchForm.resetFields(); setFilteredStudents(students.filter(s => s.nationality !== 'JP')); }} icon={<ClearOutlined />}>{t('reset')}</Button>
              </Space>
            </Col>
          </Row>
        </Form>
      </SectionCard>

      {/* RESULTS LIST TABLE */}
      <SectionCard title={t('si_resultsTitle', { count: filteredStudents.length })} noMargin bodyStyle={{ padding: 0 }}>
        <Table
          bordered
          size="small"
          columns={columns}
          dataSource={filteredStudents}
          rowKey="id"
          pagination={{ pageSize: 10 }}
          locale={{ emptyText: t('noResults') }}
        />
      </SectionCard>

      {/* MAINTENANCE EDIT/ADD MODAL (留学生情報 登録・更新, R239/R240) */}
      <Modal
        title={editingRecord ? t('si_modalTitleUpdate') : t('si_modalTitleNew')}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        width={700}
        footer={[
          <Button key="cancel" onClick={() => setIsModalOpen(false)}>{t('cancel')}</Button>,
          <Button key="submit" type="primary" onClick={() => editForm.submit()}>{t('save')}</Button>
        ]}
      >
        <Form form={editForm} onFinish={handleSaveRecord} layout="vertical">
          {!editingRecord && (
            <>
              <Form.Item name="id" label={t('si_studentId')} rules={[{ required: true, message: 'Student ID is required (e.g. 20261901).' }, { pattern: /^[0-9]{8}$/, message: 'Student ID must be 8 digits.' }]}>
                <Input placeholder="e.g. 20261901" />
              </Form.Item>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item name="lastName" label={t('si_lastName')} rules={[{ required: true, message: 'Last Name (surname) is required.' }]}>
                    <Input placeholder="e.g. 張" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="firstName" label={t('si_firstName')} rules={[{ required: true, message: 'First Name (given name) is required.' }]}>
                    <Input placeholder="e.g. 敏" />
                  </Form.Item>
                </Col>
              </Row>
            </>
          )}

          {/* R239/R240 R03-R08: read-only student context (department/grade/
              gender/kana-name) — display only, no input, matching the spec's
              header block. Only rendered once a student record exists. */}
          {editingRecord && (
            <SectionCard noMargin style={{ marginBottom: 16 }} bodyStyle={{ padding: 12 }}>
              <Row gutter={16}>
                <Col span={6}><Text type="secondary">{t('si_gradeContext')}</Text><div>{editingRecord.grade}</div></Col>
                <Col span={6}><Text type="secondary">{t('si_deptContext')}</Text><div>{editingRecord.departmentCd}</div></Col>
                <Col span={6}><Text type="secondary">{t('si_genderContext')}</Text><div>{editingRecord.genderCd === '1' ? t('si_maleShort') : t('si_femaleShort')}</div></Col>
                <Col span={6}><Text type="secondary">{t('si_kanaContext')}</Text><div>{editingRecord.lastNameKana} {editingRecord.firstNameKana}</div></Col>
              </Row>
            </SectionCard>
          )}

          {/* R239/R240 Business Rule: 国籍 (nationality) belongs to
              002_学籍基本情報MST, not to this screen — shown read-only here,
              never submitted from this form. */}
          <Form.Item name="nationality" label={t('si_nationality')} rules={[{ required: true, message: 'Nationality is required.' }]}>
            <Input placeholder={t('si_nationalityPlaceholder')} disabled={!!editingRecord} />
          </Form.Item>

          <Form.Item name="nameRomaji" label={t('si_nameRomaji')} rules={[{ max: 50, message: '50文字以内で入力してください。' }]}>
            <Input placeholder="e.g. ZHANG MIN" maxLength={50} />
          </Form.Item>

          <Divider style={{ margin: '12px 0' }} />

          <Row gutter={16}>
            <Col span={12}>
              {/* R239/R240 I10: 6 documented values including blank/その他. */}
              <Form.Item name="visaType" label={t('si_visaStatus')}>
                <Select allowClear>
                  <Select.Option value="留学">{t('si_visaStudent')}</Select.Option>
                  <Select.Option value="定住">{t('si_visaLongTerm')}</Select.Option>
                  <Select.Option value="永住">{t('si_visaPermanent')}</Select.Option>
                  <Select.Option value="家族滞在">{t('si_visaFamily')}</Select.Option>
                  <Select.Option value="その他">{t('si_visaOther')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="residencePeriodText" label={t('si_residencePeriod')} rules={[{ max: 10, message: '10文字以内で入力してください。' }]}>
                <Input placeholder="e.g. 4年3か月" maxLength={10} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="residenceStartDate" label={t('si_residenceStart')} rules={[{ pattern: /^\d{4}-\d{2}-\d{2}$/, message: 'YYYY-MM-DD形式で入力してください。' }]}>
                <Input placeholder="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="visaExpiry" label={t('si_residenceEnd')} rules={[{ pattern: /^\d{4}-\d{2}-\d{2}$/, message: 'YYYY-MM-DD形式で入力してください。' }]}>
                <Input placeholder="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="residenceCardNo" label={t('si_residenceCardNo')} rules={[{ max: 15, message: '15文字以内で入力してください。' }]}>
            <Input placeholder="e.g. EF20261016992" maxLength={15} />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="housingInsurance" label={t('si_housingInsurance')} rules={[{ max: 10, message: '10文字以内で入力してください。' }]}>
                <Select allowClear placeholder={t('si_selectPlaceholder')}>
                  <Select.Option value="加入">{t('si_insuranceEnrolled')}</Select.Option>
                  <Select.Option value="未加入">{t('si_insuranceNotEnrolled')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="housingInsuranceExpiry" label={t('si_housingInsuranceExpiry')} rules={[{ pattern: /^\d{4}-\d{2}-\d{2}$/, message: 'YYYY-MM-DD形式で入力してください。' }]}>
                <Input placeholder="YYYY-MM-DD" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="activityOutsideStatus" label={t('si_activityOutside')}>
            <Select allowClear placeholder={t('si_selectPlaceholder')}>
              <Select.Option value="有">{t('si_activityYes')}</Select.Option>
              <Select.Option value="無">{t('si_activityNo')}</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="specialNotes" label={t('si_specialNotes')} rules={[{ max: 80, message: '80文字以内で入力してください。' }]}>
            <Input.TextArea rows={2} maxLength={80} placeholder={t('si_specialNotesPlaceholder')} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
