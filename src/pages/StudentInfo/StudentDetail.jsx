import React, { useState, useEffect } from 'react';
import { Form, Input, Select, Button, Modal, Tabs, Row, Col, Space, Typography, Divider, message, Checkbox, Table, Tag } from 'antd';
import { PrinterOutlined, EnvironmentOutlined, ArrowLeftOutlined, SaveOutlined, PlusOutlined } from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { mockDb, ENROLLMENT_CATEGORIES, getEnrollmentCategory } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave, confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';
import { space } from './components/tokens';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;

const CERTIFICATES = [
  { key: 'grad_en', labelKey: 'sd_certGraduationLabel', detailKey: 'sd_certGraduationConfirm' },
  { key: 'trans_en', labelKey: 'sd_certTranscriptLabel', detailKey: 'sd_certTranscriptConfirm' },
];

export default function StudentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [student, setStudent] = useState(null);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [certType, setCertType] = useState('');
  const [sameAsStudentAddress, setSameAsStudentAddress] = useState(false);
  const [editForm] = Form.useForm();

  const [enrollmentHistory, setEnrollmentHistory] = useState([]);
  const [enrollmentForm] = Form.useForm();
  const [pendingCategoryCode, setPendingCategoryCode] = useState(undefined);

  const loadEnrollmentHistory = (studentId) => {
    if (!studentId) {
      setEnrollmentHistory([]);
      return;
    }
    setEnrollmentHistory(mockDb.getEnrollmentHistoryByStudent(studentId));
  };

  useEffect(() => {
    if (id === 'new') {
      setStudent(null);
      editForm.resetFields();
      editForm.setFieldsValue({
        genderCd: '1',
        departmentCd: 'M',
        grade: 1,
        statusCd: 'active',
        studentClassCd: 1,
        studentCategory: '学部生',
        academicYear: '2026',
        admissionPeriod: '2026-04-01'
      });
      loadEnrollmentHistory(null);
      return;
    }

    const record = mockDb.getStudentById(id);
    if (record) {
      setStudent(record);
      loadEnrollmentHistory(id);
      editForm.setFieldsValue({
        id: record.id,
        examineeNo: record.examineeNo || '',
        oldStudentId: record.oldStudentId || '',
        academicYear: record.academicYear || '2026',
        admissionPeriod: record.admissionPeriod || '2026-04-01',
        studentCategory: record.studentCategory || '学部生',
        lastName: record.lastName,
        firstName: record.firstName,
        lastNameKana: record.lastNameKana,
        firstNameKana: record.firstNameKana,
        genderCd: record.genderCd,
        birthDate: record.birthDate,
        departmentCd: record.departmentCd,
        grade: record.grade,
        statusCd: record.statusCd,
        studentClassCd: record.studentClassCd || 1,
        postalCode: record.address?.postalCode || '',
        prefecture: record.address?.prefecture || '',
        city: record.address?.city || '',
        street: record.address?.street || '',
        phone: record.address?.phone || '',
        guarantorLastName: record.guarantor?.lastName || '',
        guarantorFirstName: record.guarantor?.firstName || '',
        guarantorPostalCode: record.guarantor?.postalCode || '',
        guarantorPrefecture: record.guarantor?.prefecture || '',
        guarantorCity: record.guarantor?.city || '',
        guarantorStreet: record.guarantor?.street || '',
        guarantorRelation: record.guarantor?.relation || '',
        emergencyName: record.emergencyContact?.name || '',
        emergencyPhone: record.emergencyContact?.phone || '',
        emergencyRelation: record.emergencyContact?.relation || '',
        highSchoolName: record.highSchool?.name || '',
        highSchoolTeacher: record.highSchool?.teacher || '',
        highSchoolActivities: record.highSchool?.activities || ''
      });
    } else {
      message.error(t('sd_studentNotFound'));
      navigate('/students/search');
    }
  }, [id, navigate, editForm]);

  const handlePostalLookup = (type) => {
    const isGuarantor = type === 'guarantor';
    const codeKey = isGuarantor ? 'guarantorPostalCode' : 'postalCode';
    const codeVal = editForm.getFieldValue(codeKey);
    const result = mockDb.lookupPostalCode(codeVal);
    if (result) {
      if (isGuarantor) {
        editForm.setFieldsValue({
          guarantorPrefecture: result.prefecture,
          guarantorCity: result.city,
          guarantorStreet: result.street
        });
      } else {
        editForm.setFieldsValue({
          prefecture: result.prefecture,
          city: result.city,
          street: result.street
        });
      }
      message.success(t('sd_addressAutoCompleted'));
    } else {
      message.warning(t('sd_postalCodeNotFound'));
    }
  };

  const handleSameAsStudentAddress = (checked) => {
    setSameAsStudentAddress(checked);
    if (checked) {
      editForm.setFieldsValue({
        guarantorPostalCode: editForm.getFieldValue('postalCode'),
        guarantorPrefecture: editForm.getFieldValue('prefecture'),
        guarantorCity: editForm.getFieldValue('city'),
        guarantorStreet: editForm.getFieldValue('street')
      });
    }
  };

  const handleSave = (values) => {
    confirmSave({
      t,
      detail: id === 'new' ? t('sd_registerConfirm') : t('sd_saveConfirm'),
      onOk: () => doSave(values),
    });
  };

  const doSave = (values) => {
    // Step ④ DB Existence Check Logic for New Registration
    if (id === 'new') {
      const existing = mockDb.getStudentById(values.id);
      if (existing) {
        message.error(`行目の学籍番号 ”${values.id}” は既にデータベースに存在します。`);
        return;
      }
    }

    // Name Archiving Logic for Updates
    const nameFieldsChanged = student && (
      (values.lastName ?? '') !== (student.lastName ?? '') ||
      (values.firstName ?? '') !== (student.firstName ?? '') ||
      (values.lastNameKana ?? '') !== (student.lastNameKana ?? '') ||
      (values.firstNameKana ?? '') !== (student.firstNameKana ?? '')
    );
    const oldNames = nameFieldsChanged
      ? [
          ...(student.oldNames || []),
          {
            lastName: student.lastName ?? '',
            firstName: student.firstName ?? '',
            lastNameKana: student.lastNameKana ?? '',
            firstNameKana: student.firstNameKana ?? '',
            archivedAt: new Date().toISOString()
          }
        ]
      : (student?.oldNames || []);

    const updated = {
      ...student,
      id: values.id || student?.id,
      examineeNo: values.examineeNo,
      oldStudentId: values.oldStudentId,
      academicYear: values.academicYear,
      admissionPeriod: values.admissionPeriod,
      studentCategory: values.studentCategory,
      lastName: values.lastName,
      firstName: values.firstName,
      lastNameKana: values.lastNameKana,
      firstNameKana: values.firstNameKana,
      oldNames,
      genderCd: values.genderCd,
      birthDate: values.birthDate,
      departmentCd: values.departmentCd,
      grade: parseInt(values.grade),
      statusCd: student?.statusCd || 'active',
      studentClassCd: parseInt(values.studentClassCd),
      address: {
        postalCode: values.postalCode,
        prefecture: values.prefecture,
        city: values.city,
        street: values.street,
        phone: values.phone
      },
      guarantor: {
        lastName: values.guarantorLastName,
        firstName: values.guarantorFirstName,
        postalCode: values.guarantorPostalCode,
        prefecture: values.guarantorPrefecture,
        city: values.guarantorCity,
        street: values.guarantorStreet,
        relation: values.guarantorRelation
      },
      emergencyContact: {
        name: values.emergencyName,
        phone: values.emergencyPhone,
        relation: values.emergencyRelation
      },
      highSchool: {
        name: values.highSchoolName,
        teacher: values.highSchoolTeacher,
        activities: values.highSchoolActivities
      }
    };

    mockDb.saveStudent(updated);
    message.success(id === 'new' ? t('sd_registerSuccess') : t('sd_saveSuccess'));
    navigate('/students/search');
  };

  const handleAddEnrollmentEvent = (values) => {
    if (!student) return;
    const category = getEnrollmentCategory(values.categoryCode);
    if (!category) {
      message.error(t('sd_unrecognizedCategory'));
      return;
    }

    const currentMaxGrade = enrollmentHistory.reduce((max, row) => Math.max(max, row.grade || 0), student.grade || 0);
    const resolvedGrade = category.gradePlusOne ? currentMaxGrade + 1 : parseInt(values.grade, 10);

    const entry = {
      studentId: student.id,
      date: values.date,
      categoryCode: category.code,
      grade: resolvedGrade,
      reason: values.reason || '',
      updatedAt: new Date().toISOString().slice(0, 10),
      updatedBy: 'current_user'
    };

    mockDb.addEnrollmentHistory(entry);

    const updatedStudent = {
      ...student,
      grade: resolvedGrade,
      statusCd: category.enrollmentFlag === '*' ? 'active' : 'inactive',
      enrollmentCategoryCd: category.code
    };
    mockDb.saveStudent(updatedStudent);
    setStudent(updatedStudent);
    editForm.setFieldsValue({ grade: resolvedGrade, statusCd: updatedStudent.statusCd });

    loadEnrollmentHistory(student.id);
    enrollmentForm.resetFields();
    setPendingCategoryCode(undefined);
    message.success(t('sd_enrollmentRecorded'));
  };

  const triggerPrint = (type) => {
    setCertType(type);
    setIsCertModalOpen(true);
  };

  return (
    <div>
      <PageHeader
        title={id === 'new' ? '合格者調査票（新規登録）' : t('sd_titleEdit', { id })}
        action={
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/students/search')}>{t('sd_backToRegistry')}</Button>
        }
      />

      <Form form={editForm} onFinish={handleSave} layout="vertical">
        <Tabs defaultActiveKey="base">
          <TabPane tab={t('sd_tabPersonal')} key="base">
            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="id" label="学籍番号" rules={[{ required: true, message: '学籍番号は必須項目です。' }, { pattern: /^[0-9]{8}$/, message: '学籍番号は8桁の数字で入力してください。' }]}>
                  <Input disabled={id !== 'new'} placeholder="例: 20261016" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="examineeNo" label="受験番号" rules={[{ required: true, message: '受験番号は必須項目です。' }, { max: 10, message: '受験番号は10文字以内で入力してください。' }]}>
                  <Input placeholder="10文字以内" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="oldStudentId" label="旧学籍番号" rules={[{ max: 7, message: '旧学籍番号は7字以内で入力してください。' }]}>
                  <Input placeholder="7字以内" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="academicYear" label="年度" rules={[{ required: true, message: '年度は必須項目です。' }, { max: 4, message: '4字以内で入力してください。' }]}>
                  <Input placeholder="例: 2026" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="admissionPeriod" label="入学時期" rules={[{ required: true, message: '入学時期は必須項目です。' }]}>
                  <Input placeholder="例: 2026-04-01" />
                </Form.Item>
              </Col>
              <Col span={9}>
                <Form.Item name="lastName" label={t('sd_lastName')} rules={[{ required: true, message: '氏名姓（漢字）は必須項目です。' }, { max: 20, message: '20字以内で入力してください。' }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={9}>
                <Form.Item name="firstName" label={t('sd_firstName')} rules={[{ required: true, message: '氏名名（漢字）は必須項目です。' }, { max: 20, message: '20字以内で入力してください。' }]}>
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="genderCd" label={t('sd_gender')}>
                  <Select>
                    <Select.Option value="1">{t('sd_male')}</Select.Option>
                    <Select.Option value="2">{t('sd_female')}</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={9}>
                <Form.Item name="lastNameKana" label={t('sd_lastNameKana')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={9}>
                <Form.Item name="firstNameKana" label={t('sd_firstNameKana')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Divider style={{ margin: `${space.sm}px 0` }} orientation="left" plain>
              <Text type="secondary" style={{ fontSize: 12 }}>{t('sd_classification')}</Text>
            </Divider>

            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="studentClassCd" label={t('sd_studentClass')} rules={[{ required: true, message: '学生分類CDは必須項目です。' }]}>
                  <Select>
                    <Select.Option value={1}>{t('sd_undergraduate')}</Select.Option>
                    <Select.Option value={2}>{t('sd_graduate')}</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="studentCategory" label="学生分類名称" rules={[{ required: true, message: '学生分類名称は必須項目です。' }, { max: 50, message: '50字以内で入力してください。' }]}>
                  <Input placeholder="例: 学部生" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="grade" label={t('sd_gradeLevel')} rules={[{ required: true, message: '学年は必須項目です。' }]}>
                  <Select>
                    <Select.Option value={1}>{t('sd_grade1')}</Select.Option>
                    <Select.Option value={2}>{t('sd_grade2')}</Select.Option>
                    <Select.Option value={3}>{t('sd_grade3')}</Select.Option>
                    <Select.Option value={4}>{t('sd_grade4')}</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="departmentCd" label={t('sd_departmentLabel')} rules={[{ required: true, message: '学科を選択してください。' }]}>
                  <Select>
                    <Select.Option value="M">{t('sd_mechanical')}</Select.Option>
                    <Select.Option value="E">{t('sd_electrical')}</Select.Option>
                    <Select.Option value="I">{t('sd_information')}</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
<Col span={6}>
  <Form.Item name="vitalStatusCd" label="生死区分">
    <Select placeholder="生存">
      <Select.Option value="">生存 (Alive)</Select.Option>
      <Select.Option value="*">* 死亡 (Deceased)</Select.Option>
    </Select>
  </Form.Item>
</Col>
            </Row>
            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="birthDate" label={t('sd_birthdate')}>
                  <Input placeholder="YYYY-MM-DD" />
                </Form.Item>
              </Col>
            </Row>
          </TabPane>

          {id !== 'new' && (
            <TabPane tab={t('sd_tabEnrollmentHistory')} key="enrollmentHistory">
              <Paragraph type="secondary" style={{ marginTop: -8 }}>
                {t('sd_enrollmentHistoryHint')}
              </Paragraph>

              <Form form={enrollmentForm} layout="vertical" onFinish={handleAddEnrollmentEvent}>
                <Row gutter={16}>
                  <Col span={6}>
                    <Form.Item name="date" label={t('sd_date')} rules={[{ required: true, message: '日付は必須です。' }, { pattern: /^\d{4}-\d{2}-\d{2}$/, message: 'YYYY-MM-DD形式で入力してください。' }]}>
                      <Input placeholder="YYYY-MM-DD" />
                    </Form.Item>
                  </Col>
                  <Col span={7}>
                    <Form.Item name="categoryCode" label={t('sd_enrollmentCategory')} rules={[{ required: true, message: '学籍区分を選択してください。' }]}>
                      <Select
                        placeholder={t('sd_selectCategory')}
                        onChange={(val) => setPendingCategoryCode(val)}
                        showSearch
                        optionFilterProp="children"
                      >
                        {ENROLLMENT_CATEGORIES.map(cat => (
                          <Select.Option key={cat.code} value={cat.code}>{cat.label}</Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col span={4}>
                    <Form.Item label={t('sd_enrollmentFlagShort')}>
                      {(() => {
                        const previewCat = getEnrollmentCategory(pendingCategoryCode);
                        if (!previewCat) return <Input disabled placeholder="—" />;
                        return previewCat.enrollmentFlag === '*'
                          ? <Tag color="green" style={{ marginTop: 5 }}>{t('sd_enrolledFlag')}</Tag>
                          : <Tag color="default" style={{ marginTop: 5 }}>{t('sd_notEnrolledFlag')}</Tag>;
                      })()}
                    </Form.Item>
                  </Col>
                  <Col span={4}>
                    <Form.Item
                      name="grade"
                      label={t('sd_gradeParen')}
                      rules={[{ required: !getEnrollmentCategory(pendingCategoryCode)?.gradePlusOne, message: '学年は必須です。' }]}
                    >
                      <Input
                        type="number"
                        min={1}
                        disabled={!!getEnrollmentCategory(pendingCategoryCode)?.gradePlusOne}
                        placeholder={getEnrollmentCategory(pendingCategoryCode)?.gradePlusOne ? t('sd_autoGrade') : t('sd_gradeExample')}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={3}>
                    <Form.Item label=" ">
                      <Button type="primary" icon={<PlusOutlined />} htmlType="submit" style={{ width: '100%' }}>
                        {t('sd_addButton')}
                      </Button>
                    </Form.Item>
                  </Col>
                </Row>
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="reason" label={t('sd_reason')} rules={[{ max: 30, message: '理由30文字以内で入力してください。' }]}>
                      <Input placeholder={t('sd_reasonPlaceholder')} maxLength={30} />
                    </Form.Item>
                  </Col>
                </Row>
              </Form>

              <Divider style={{ margin: `${space.sm}px 0` }} />

              <Table
                size="small"
                rowKey="id"
                dataSource={enrollmentHistory}
                pagination={false}
                columns={[
                  { title: t('sd_colDate'), dataIndex: 'date', key: 'date', width: 120 },
                  {
                    title: t('sd_colCategory'), dataIndex: 'categoryCode', key: 'categoryCode',
                    render: (code) => getEnrollmentCategory(code)?.label || code
                  },
                  {
                    title: t('sd_colEnrollmentFlag'), dataIndex: 'categoryCode', key: 'enrollmentFlag',
                    render: (code) => {
                      const cat = getEnrollmentCategory(code);
                      if (!cat) return '—';
                      return cat.enrollmentFlag === '*'
                        ? <Tag color="green">{t('sd_enrolledFlag')}</Tag>
                        : <Tag color="default">{t('sd_notEnrolledFlag')}</Tag>;
                    }
                  },
                  { title: t('sd_colGrade'), dataIndex: 'grade', key: 'grade', width: 90 },
                  { title: t('sd_colReason'), dataIndex: 'reason', key: 'reason' },
                  { title: t('sd_colUpdated'), dataIndex: 'updatedAt', key: 'updatedAt', width: 120 },
                  { title: t('sd_colUpdatedBy'), dataIndex: 'updatedBy', key: 'updatedBy', width: 130 }
                ]}
                locale={{ emptyText: t('sd_noHistory') }}
              />
            </TabPane>
          )}

          <TabPane tab={t('sd_tabAddress')} key="address">
            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="postalCode" label={t('sd_postalCode')} rules={[{ pattern: /^[0-9]{3}-?[0-9]{4}$/, message: '郵便番号は7桁で入力してください。' }]}>
                  <Space.Compact style={{ width: '100%' }}>
                    <Input placeholder="123-4567" />
                    <Button icon={<EnvironmentOutlined />} onClick={() => handlePostalLookup('student')}>{t('search')}</Button>
                  </Space.Compact>
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="prefecture" label={t('sd_prefecture')}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="city" label={t('sd_city')}>
                  <Input />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={16}>
                <Form.Item name="street" label={t('sd_streetAddress')}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="phone" label={t('sd_phoneNumber')}>
                  <Input />
                </Form.Item>
              </Col>
            </Row>
          </TabPane>
<TabPane tab="学内友人 (Campus Friends)" key="friends">
  <Paragraph type="secondary">
    登録されている学内の友人情報（最大3名まで）を入力・編集します。
  </Paragraph>

  {[1, 2, 3].map((num) => (
    <SectionCard key={num} title={`友人 ${num} (Friend ${num})`} style={{ marginBottom: 16 }}>
      <Row gutter={16}>
        <Col span={8}>
          <Form.Item 
            name={[`friend${num}`, 'name']} 
            label="氏名 (Name)"
            rules={[{ max: 20, message: '20字以内で入力してください。' }]}
          >
            <Input placeholder="例: 山田 太郎" />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item 
            name={[`friend${num}`, 'dept']} 
            label="学科 (Department)"
          >
            <Select placeholder="選択してください" allowClear>
              <Select.Option value="M">M 機械工学科</Select.Option>
              <Select.Option value="E">E 電気電子工学科</Select.Option>
              <Select.Option value="I">I 情報工学科</Select.Option>
              <Select.Option value="C">C 応用化学科</Select.Option>
            </Select>
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item 
            name={[`friend${num}`, 'grade']} 
            label="学年 (Grade)"
          >
            <Select placeholder="学年" allowClear>
              <Select.Option value={1}>1年</Select.Option>
              <Select.Option value={2}>2年</Select.Option>
              <Select.Option value={3}>3年</Select.Option>
              <Select.Option value={4}>4年</Select.Option>
            </Select>
          </Form.Item>
        </Col>
      </Row>
    </SectionCard>
  ))}
</TabPane>
          <TabPane tab={t('sd_tabGuarantor')} key="guarantor">
            <Row gutter={16}>
              <Col span={9}>
                <Form.Item name="guarantorLastName" label={t('sd_guarantorLastName')}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={9}>
                <Form.Item name="guarantorFirstName" label={t('sd_guarantorFirstName')}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="guarantorRelation" label={t('sd_relation')}>
                  <Input />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item>
              <Checkbox checked={sameAsStudentAddress} onChange={(e) => handleSameAsStudentAddress(e.target.checked)}>
                {t('sd_sameAsStudentAddress')}
              </Checkbox>
            </Form.Item>

            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="guarantorPostalCode" label={t('sd_postalCode')} rules={[{ pattern: /^[0-9]{3}-?[0-9]{4}$/, message: '郵便番号は7桁で入力してください。' }]}>
                  <Space.Compact style={{ width: '100%' }}>
                    <Input placeholder="123-4567" />
                    <Button icon={<EnvironmentOutlined />} onClick={() => handlePostalLookup('guarantor')}>{t('search')}</Button>
                  </Space.Compact>
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="guarantorPrefecture" label={t('sd_prefecture')}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="guarantorCity" label={t('sd_city')}>
                  <Input />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="guarantorStreet" label={t('sd_streetAddress')}>
              <Input />
            </Form.Item>
          </TabPane>

          <TabPane tab={t('sd_tabEmergency')} key="emergency">
            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="emergencyName" label={t('sd_emergencyContactName')}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="emergencyPhone" label={t('sd_phoneNumber')}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="emergencyRelation" label={t('sd_relationship')}>
                  <Input />
                </Form.Item>
              </Col>
            </Row>
          </TabPane>

          <TabPane tab={t('sd_tabHighSchool')} key="highSchool">
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="highSchoolName" label={t('sd_highSchoolName')}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="highSchoolTeacher" label={t('sd_homeroomTeacher')}>
                  <Input />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="highSchoolActivities" label={t('sd_activities')}>
              <Input.TextArea rows={3} />
            </Form.Item>
          </TabPane>

          {id !== 'new' && (
            <TabPane tab={t('sd_tabCertificates')} key="print">
              <Paragraph>{t('sd_certificatesHint')}</Paragraph>
              <Space direction="vertical" style={{ width: '100%' }} size="small">
                {CERTIFICATES.map(cert => (
                  <SectionCard key={cert.key} noMargin bodyStyle={{ padding: space.md }}>
                    <Row align="middle" justify="space-between">
                      <Col><Text strong>{t(cert.labelKey)}</Text></Col>
                      <Col><Button type="primary" onClick={() => confirmPrint({ t, detail: t(cert.detailKey), onOk: () => triggerPrint(cert.key) })}>{t('sd_generatePdf')}</Button></Col>
                    </Row>
                  </SectionCard>
                ))}
              </Space>
            </TabPane>
          )}
        </Tabs>

        <Divider />
        <Form.Item style={{ textAlign: 'right' }}>
          <Space>
            <Button onClick={() => navigate('/students/search')}>{t('cancel')}</Button>
            <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>{t('save')}</Button>
          </Space>
        </Form.Item>
      </Form>

      <Modal
        title={t('sd_printPreviewTitle')}
        open={isCertModalOpen}
        onCancel={() => setIsCertModalOpen(false)}
        footer={[
          <Button key="close" onClick={() => setIsCertModalOpen(false)}>{t('close')}</Button>,
          <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => confirmPrint({ t, detail: t('sd_printSavePdfConfirm'), onOk: () => window.print() })}>{t('ss_printSavePdf')}</Button>
        ]}
        width={750}
      >
        <div className="print-area" style={{ padding: 40, border: '1px solid #d9d9d9', background: '#fff', color: '#000', fontFamily: 'serif', minHeight: 500 }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <Title level={2} style={{ fontFamily: 'serif', margin: 0 }}>
              {certType.startsWith('grad') ? t('sd_certGraduation') : t('sd_certTranscript')}
            </Title>
            <div style={{ fontSize: 14 }}>{t('sd_instituteName')}</div>
          </div>

          <div style={{ fontSize: 15, lineHeight: 2.2 }}>
            <Row style={{ marginBottom: 12 }}>
              <Col span={6}>{t('sd_certStudentIdLabel')}</Col>
              <Col span={18} style={{ borderBottom: '1px solid #000' }}>{student?.id}</Col>
            </Row>
            <Row style={{ marginBottom: 12 }}>
              <Col span={6}>{t('sd_certFullNameLabel')}</Col>
              <Col span={18} style={{ borderBottom: '1px solid #000', fontWeight: 'bold' }}>{student?.firstName} {student?.lastName}</Col>
            </Row>
            <Row style={{ marginBottom: 24 }}>
              <Col span={6}>{t('sd_certDepartmentLabel')}</Col>
              <Col span={18} style={{ borderBottom: '1px solid #000' }}>
                {student?.departmentCd === 'I' ? t('sd_certDeptInformation') : student?.departmentCd === 'E' ? t('sd_certDeptElectrical') : t('sd_certDeptMechanical')}
              </Col>
            </Row>
            <Paragraph style={{ marginTop: 30 }}>
              {certType.startsWith('grad') ? t('sd_certGradText') : t('sd_certTransText')}
            </Paragraph>
            <div style={{ textAlign: 'right', marginTop: 80 }}>
              <div>{t('sd_certDateLabel')}</div>
              <div style={{ fontSize: 16, fontWeight: 'bold', marginTop: 10 }}>{t('sd_certPresidentLabel')}</div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}