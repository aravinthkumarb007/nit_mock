import React, { useState, useEffect } from 'react';
import { Form, Input, Select, Button, Modal, Tabs, Row, Col, Space, Typography, Divider, message, Checkbox, Table, Tag, InputNumber } from 'antd';
import { PrinterOutlined, EnvironmentOutlined, ArrowLeftOutlined, SaveOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { mockDb, ENROLLMENT_CATEGORIES, getEnrollmentCategory, QUESTIONNAIRE_SECTIONS } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave, confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';
import { space } from './components/tokens';

const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;

// R242 【学生情報】卒業・学業成績証明書: 4 document variants selected by
// 証明書CD (1=JP transcript, 2=JP graduation cert, 3=EN graduation cert,
// 4=EN transcript) — replaces the previous 2-button (grad_en/trans_en) stub.
const CERTIFICATES = [
  { certCd: '2', key: 'jp_grad', labelKey: 'sd_certJpGradLabel', detailKey: 'sd_certJpGradConfirm', lang: 'ja' },
  { certCd: '1', key: 'jp_transcript', labelKey: 'sd_certJpTranscriptLabel', detailKey: 'sd_certJpTranscriptConfirm', lang: 'ja' },
  { certCd: '3', key: 'en_grad', labelKey: 'sd_certEnGradLabel', detailKey: 'sd_certEnGradConfirm', lang: 'en' },
  { certCd: '4', key: 'en_transcript', labelKey: 'sd_certEnTranscriptLabel', detailKey: 'sd_certEnTranscriptConfirm', lang: 'en' },
];

// R242 rule 6: undergraduate/graduate degree names switch at the historical
// cutover date 1992-03-02 (legacy 工学士/工学修士/工学博士 before, current
// 学士（工学）/修士（工学）/博士（工学） on/after).
const DEGREE_CUTOVER_DATE = '1992-03-02';

// R242 rule 5: department-name historical overrides keyed on the student ID's
// leading admission year — dept 'E' (this mock's stand-in for 電気工学科/
// Electrical Engineering, real doc dept code 2) uses the legacy name for
// admission years <=1983; dept 'I' (stand-in for the doc's dept code 4,
// システム工学科/Systems Engineering) uses the legacy name for years <=2008.
// [ASSUMED mapping — the mock only models M/E/I departments, not the real
// numeric 001_TBL_学科 codes the design doc uses; this reproduces the
// *mechanism* (date-sensitive legacy department names), not the literal
// dept-code-to-cutover-year pairing from the source spec.]
function resolveCertificateDeptName(departmentCd, studentId, lang) {
  const admissionYear = parseInt(String(studentId || '').slice(0, 4), 10) || 9999;
  if (departmentCd === 'E' && admissionYear <= 1983) return lang === 'en' ? 'Department of Electrical Engineering (legacy)' : '電気工学科';
  if (departmentCd === 'I' && admissionYear <= 2008) return lang === 'en' ? 'Department of Systems Engineering (legacy)' : 'システム工学科';
  const names = {
    M: { ja: '機械工学科', en: 'Department of Mechanical Engineering' },
    E: { ja: '電気電子工学科', en: 'Department of Electrical and Electronic Engineering' },
    I: { ja: '情報工学科', en: 'Department of Information Engineering' },
  };
  return (names[departmentCd] || { ja: departmentCd, en: departmentCd })[lang === 'en' ? 'en' : 'ja'];
}

// R242 rule 8: grading-scale legend/tally splits at student-ID-prefix year
// 2000/2001 — <=2000 uses a 3-tier A/B/C scale, >=2001 uses a 4-tier AA/A/B/C
// scale. Sample transcript rows are illustrative — the mock has no real
// per-subject grades data model, so this demonstrates the documented display
// rule (grade-code mapping + zero-credit display) on representative rows
// rather than a real transcript.
const SAMPLE_TRANSCRIPT_ROWS = [
  { subject: 'Calculus I', credits: 2, grade: 'A' },
  { subject: 'Engineering Design Fundamentals', credits: 0, grade: 'N' },
  { subject: 'Technical English Communication', credits: 1, grade: 'T' },
];

// R242 rule 7: 評価='N' displays as 'P' (EN) / '合' (JP); 評価='T' displays as
// 'T' (EN) / '認' (JP); every other grade code passes through unchanged.
function mapCertificateGrade(grade, lang) {
  if (grade === 'N') return lang === 'en' ? 'P' : '合';
  if (grade === 'T') return lang === 'en' ? 'T' : '認';
  return grade;
}

function getGradingScaleLegend(studentId, lang) {
  const year = parseInt(String(studentId || '').slice(0, 4), 10) || 9999;
  if (year <= 2000) {
    return lang === 'en' ? 'A=80-100  B=70-79  C=60-69' : 'A=80～100　B=70～79　C=60～69';
  }
  return lang === 'en' ? 'AA=90-100  A=80-89  B=70-79  C=60-69' : 'AA=90～100　A=80～89　B=70～79　C=60～69';
}

function getCertificateNumberPrefix(isGraduate, hasGraduated) {
  if (!isGraduate && hasGraduated) return '卒証第';
  if (!isGraduate && !hasGraduated) return 'そ証第';
  if (isGraduate && hasGraduated) return '院修証第';
  return '院卒証第';
}

export default function StudentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [student, setStudent] = useState(null);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [certType, setCertType] = useState('');
  const [certNumber, setCertNumber] = useState(null);
  const [sameAsStudentAddress, setSameAsStudentAddress] = useState(false);
  // R209 I06: reciprocal "same as guarantor address" checkbox on the
  // student's OWN address tab (copies guarantor -> student, the mirror
  // image of the Guarantor tab's "same as student address" checkbox).
  const [sameAsGuarantorAddress, setSameAsGuarantorAddress] = useState(false);
  const [editForm] = Form.useForm();

  const [enrollmentHistory, setEnrollmentHistory] = useState([]);
  const [enrollmentForm] = Form.useForm();
  const [pendingCategoryCode, setPendingCategoryCode] = useState(undefined);

  // R212 資格免許: genuinely list-like (variable qualification count per
  // student), so it gets its own local state + inline add form, mirroring
  // the enrollmentHistory tab's pattern rather than living in the big
  // unified editForm.
  const [qualifications, setQualifications] = useState([]);
  const [qualificationForm] = Form.useForm();

  // R213 家族構成: fixed 5-slot wide-row model, update-only, no add/remove —
  // its own Form so it can be saved independently of the Personal tab.
  const [familyForm] = Form.useForm();

  // R243 アンケート: read-only, single record per student (or none at all —
  // this is a real, expected state per the design doc, not an error), with a
  // structured-answers / scanned-paper-form view toggle mirroring the source
  // design's two report pages (03_1 display screen vs. 03_2 survey-paper
  // sheet with its embedded PDF).
  const [questionnaire, setQuestionnaire] = useState(null);
  const [questionnaireView, setQuestionnaireView] = useState('structured');

  const loadQualifications = (record) => setQualifications(record?.qualifications || []);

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
      setQuestionnaire(null);
      return;
    }

    const record = mockDb.getStudentById(id);
    if (record) {
      setStudent(record);
      loadEnrollmentHistory(id);
      loadQualifications(record);
      setQuestionnaire(mockDb.getQuestionnaireByStudent(id));
      setQuestionnaireView('structured');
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
        // R211: hobbies (own MST table), blood type/RH/relation-to-guardian
        // (columns on 学籍基本情報MST), published-name variant, name-change
        // date — none of these had a home in the Personal tab before.
        hobbies: record.hobbies || '',
        bloodType: record.bloodType || '',
        rhType: record.rhType || '',
        relationToGuardian: record.relationToGuardian || '',
        publishedLastName: record.publishedLastName || '',
        publishedFirstName: record.publishedFirstName || '',
        nameChangeDate: record.nameChangeDate || '',
        postalCode: record.address?.postalCode || '',
        prefecture: record.address?.prefecture || '',
        city: record.address?.city || '',
        street: record.address?.street || '',
        phone: record.address?.phone || '',
        housingType: record.address?.housingType || '',
        guarantorLastName: record.guarantor?.lastName || '',
        guarantorFirstName: record.guarantor?.firstName || '',
        guarantorLastNameKana: record.guarantor?.lastNameKana || '',
        guarantorFirstNameKana: record.guarantor?.firstNameKana || '',
        guarantorBirthDate: record.guarantor?.birthDate || '',
        guarantorGenderCd: record.guarantor?.genderCd || '',
        guarantorPostalCode: record.guarantor?.postalCode || '',
        guarantorPrefecture: record.guarantor?.prefecture || '',
        guarantorCity: record.guarantor?.city || '',
        guarantorStreet: record.guarantor?.street || '',
        guarantorRelation: record.guarantor?.relation || '',
        guarantorPhone: record.guarantor?.phone || '',
        guarantorMobilePhone: record.guarantor?.mobilePhone || '',
        guarantorOccupation: record.guarantor?.occupation || '',
        guarantorEmploymentType: record.guarantor?.employmentType || '',
        guarantorEmployer: record.guarantor?.employer || '',
        guarantorEmployerDept: record.guarantor?.employerDept || '',
        guarantorJobTitle: record.guarantor?.jobTitle || '',
        guarantorEmployerPhone: record.guarantor?.employerPhone || '',
        emergencyLastName: record.emergencyContact?.lastName || '',
        emergencyFirstName: record.emergencyContact?.firstName || '',
        emergencyLastNameKana: record.emergencyContact?.lastNameKana || '',
        emergencyFirstNameKana: record.emergencyContact?.firstNameKana || '',
        emergencyRelationToGuarantor: record.emergencyContact?.relationToGuarantor || '',
        emergencyRelationToStudent: record.emergencyContact?.relationToStudent || '',
        emergencyPhone: record.emergencyContact?.phone || '',
        emergencyMobilePhone: record.emergencyContact?.mobilePhone || '',
        highSchoolName: record.highSchool?.name || '',
        highSchoolTeacher: record.highSchool?.teacher || '',
        highSchoolActivities: record.highSchool?.activities || '',
        homeroomTeacher1: record.highSchool?.homeroomTeacher1 || record.highSchool?.teacher || '',
        homeroomTeacher2: record.highSchool?.homeroomTeacher2 || '',
        homeroomTeacher3: record.highSchool?.homeroomTeacher3 || '',
        closestTeacher: record.highSchool?.closestTeacher || '',
        club1Type: record.highSchool?.clubs?.[0]?.type || '',
        club1Scope: record.highSchool?.clubs?.[0]?.scope || '',
        club1OrgName: record.highSchool?.clubs?.[0]?.orgName || '',
        club1Position: record.highSchool?.clubs?.[0]?.position || '',
        club2Type: record.highSchool?.clubs?.[1]?.type || '',
        club2Scope: record.highSchool?.clubs?.[1]?.scope || '',
        club2OrgName: record.highSchool?.clubs?.[1]?.orgName || '',
        club2Position: record.highSchool?.clubs?.[1]?.position || '',
        club3Type: record.highSchool?.clubs?.[2]?.type || '',
        club3Scope: record.highSchool?.clubs?.[2]?.scope || '',
        club3OrgName: record.highSchool?.clubs?.[2]?.orgName || '',
        club3Position: record.highSchool?.clubs?.[2]?.position || ''
      });

      // R213: exactly 5 fixed family-member slots, padded from whatever
      // length the stored array happens to be.
      const familySlots = Array.from({ length: 5 }, (_, i) => record.family?.[i] || {});
      const familyValues = {};
      familySlots.forEach((slot, i) => {
        familyValues[`family${i}Name`] = slot.name || '';
        familyValues[`family${i}Relation`] = slot.relation || '';
        familyValues[`family${i}OccupationSchool`] = slot.occupationSchool || '';
        familyValues[`family${i}Age`] = slot.age ?? undefined;
        familyValues[`family${i}Remarks`] = slot.remarks || '';
      });
      familyForm.setFieldsValue(familyValues);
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

  // R209 I06: mirror-image checkbox on the student's own Address tab — when
  // checked, copies the guarantor's address INTO the student's current
  // address (per R209's confirm-screen mapping notes, which the analysis
  // took as authoritative over the checkbox's own reversed-sounding tooltip
  // text — see businessRules/studentInfo.js).
  const handleSameAsGuarantorAddress = (checked) => {
    setSameAsGuarantorAddress(checked);
    if (checked) {
      editForm.setFieldsValue({
        postalCode: editForm.getFieldValue('guarantorPostalCode'),
        prefecture: editForm.getFieldValue('guarantorPrefecture'),
        city: editForm.getFieldValue('guarantorCity'),
        street: editForm.getFieldValue('guarantorStreet')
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
      // R211 fields with no other maintenance-screen home.
      hobbies: values.hobbies,
      bloodType: values.bloodType,
      rhType: values.rhType,
      relationToGuardian: values.relationToGuardian,
      publishedLastName: values.publishedLastName,
      publishedFirstName: values.publishedFirstName,
      nameChangeDate: values.nameChangeDate,
      address: {
        postalCode: values.postalCode,
        prefecture: values.prefecture,
        city: values.city,
        street: values.street,
        phone: values.phone,
        housingType: values.housingType
      },
      guarantor: {
        lastName: values.guarantorLastName,
        firstName: values.guarantorFirstName,
        lastNameKana: values.guarantorLastNameKana,
        firstNameKana: values.guarantorFirstNameKana,
        birthDate: values.guarantorBirthDate,
        genderCd: values.guarantorGenderCd,
        postalCode: values.guarantorPostalCode,
        prefecture: values.guarantorPrefecture,
        city: values.guarantorCity,
        street: values.guarantorStreet,
        relation: values.guarantorRelation,
        phone: values.guarantorPhone,
        mobilePhone: values.guarantorMobilePhone,
        occupation: values.guarantorOccupation,
        employmentType: values.guarantorEmploymentType,
        employer: values.guarantorEmployer,
        employerDept: values.guarantorEmployerDept,
        jobTitle: values.guarantorJobTitle,
        employerPhone: values.guarantorEmployerPhone
      },
      emergencyContact: {
        lastName: values.emergencyLastName,
        firstName: values.emergencyFirstName,
        lastNameKana: values.emergencyLastNameKana,
        firstNameKana: values.emergencyFirstNameKana,
        relationToGuarantor: values.emergencyRelationToGuarantor,
        relationToStudent: values.emergencyRelationToStudent,
        phone: values.emergencyPhone,
        mobilePhone: values.emergencyMobilePhone
      },
      highSchool: {
        name: values.highSchoolName,
        teacher: values.highSchoolTeacher,
        activities: values.highSchoolActivities,
        prefecture: student?.highSchool?.prefecture,
        homeroomTeacher1: values.homeroomTeacher1,
        homeroomTeacher2: values.homeroomTeacher2,
        homeroomTeacher3: values.homeroomTeacher3,
        closestTeacher: values.closestTeacher,
        clubs: [
          { type: values.club1Type, scope: values.club1Scope, orgName: values.club1OrgName, position: values.club1Position },
          { type: values.club2Type, scope: values.club2Scope, orgName: values.club2OrgName, position: values.club2Position },
          { type: values.club3Type, scope: values.club3Scope, orgName: values.club3OrgName, position: values.club3Position }
        ],
        remarks: student?.highSchool?.remarks || []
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

  // R212 資格免許: 資格内容 required (<=28 chars), 取得年 optional positive
  // integer (<=4 digits) — see field table in businessRules/studentInfo.js.
  const handleAddQualification = (values) => {
    if (!student) return;
    const entry = { title: values.title, date: `${values.yearObtained || new Date().getFullYear()}-01-01`, code: '' };
    mockDb.addQualification(student.id, entry);
    loadQualifications(mockDb.getStudentById(student.id));
    qualificationForm.resetFields();
    message.success(t('sd_qualificationAdded'));
  };

  const handleDeleteQualification = (index) => {
    if (!student) return;
    mockDb.deleteQualification(student.id, index);
    loadQualifications(mockDb.getStudentById(student.id));
    message.success(t('sd_qualificationDeleted'));
  };

  // R213 家族構成: update-only, exactly 5 fixed slots, every field optional —
  // saved independently of the Personal tab's own Save button, matching the
  // screen's own single戻る/保存 confirm flow rather than the unified form.
  const handleSaveFamily = (values) => {
    confirmSave({
      t,
      detail: t('sd_familySaveConfirm'),
      onOk: () => {
        const family = Array.from({ length: 5 }, (_, i) => ({
          name: values[`family${i}Name`] || '',
          relation: values[`family${i}Relation`] || '',
          occupationSchool: values[`family${i}OccupationSchool`] || '',
          age: values[`family${i}Age`] ?? '',
          remarks: values[`family${i}Remarks`] || ''
        }));
        const updatedStudent = { ...student, family };
        mockDb.saveStudent(updatedStudent);
        setStudent(updatedStudent);
        message.success(t('sd_familySaveSuccess'));
      },
    });
  };

  // R242 rule 11 / Node_設計書_証明書番号管理: certificate numbers are issued
  // from a counter scoped per (証明書CD, 現在年度) — every issuance consumes
  // the next number, there is no "look up the existing number" path.
  const triggerPrint = (type) => {
    const cert = CERTIFICATES.find(c => c.key === type);
    const fiscalYear = new Date().getFullYear();
    const number = mockDb.getNextCertificateNumber(cert?.certCd, fiscalYear);
    setCertNumber(number);
    setCertType(type);
    setIsCertModalOpen(true);
  };

  const activeCert = CERTIFICATES.find(c => c.key === certType);
  const isGraduateCohort = student?.studentClassCd === 2 || student?.studentClassCd === 3;
  // [ASSUMED] the mock has no explicit 卒業判定CD field — a student is
  // treated as "graduated" for certificate purposes when their latest
  // enrollment-history category is one of the graduating categories.
  const hasGraduatedCohort = ['GRADUATE', 'COMPLETE', 'EARLY_COMPLETE', 'TERMINATE'].includes(student?.enrollmentCategoryCd);

  return (
    <div>
      <PageHeader
        title={id === 'new' ? t('sd_titleNew') : t('sd_titleEdit', { id })}
        action={
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/students/search')}>{t('sd_backToRegistry')}</Button>
        }
      />

      <Form form={editForm} onFinish={handleSave} layout="vertical">
        <Tabs defaultActiveKey="base">
          <TabPane tab={t('sd_tabPersonal')} key="base">
            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="id" label={t('sd_studentId')} rules={[{ required: true, message: '学籍番号は必須項目です。' }, { pattern: /^[0-9]{8}$/, message: '学籍番号は8桁の数字で入力してください。' }]}>
                  <Input disabled={id !== 'new'} placeholder="例: 20261016" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="examineeNo" label={t('sd_examineeNo')} rules={[{ required: true, message: '受験番号は必須項目です。' }, { max: 10, message: '受験番号は10文字以内で入力してください。' }]}>
                  <Input placeholder="10文字以内" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="oldStudentId" label={t('sd_oldStudentId')} rules={[{ max: 7, message: '旧学籍番号は7字以内で入力してください。' }]}>
                  <Input placeholder="7字以内" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="academicYear" label={t('sd_academicYear')} rules={[{ required: true, message: '年度は必須項目です。' }, { max: 4, message: '4字以内で入力してください。' }]}>
                  <Input placeholder="例: 2026" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="admissionPeriod" label={t('sd_admissionPeriod')} rules={[{ required: true, message: '入学時期は必須項目です。' }]}>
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
                <Form.Item name="studentCategory" label={t('sd_studentCategoryName')} rules={[{ required: true, message: '学生分類名称は必須項目です。' }, { max: 50, message: '50字以内で入力してください。' }]}>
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
  <Form.Item name="vitalStatusCd" label={t('sd_vitalStatus')}>
    <Select placeholder={t('sd_alive')}>
      <Select.Option value="">{t('sd_alive')}</Select.Option>
      <Select.Option value="*">* {t('sd_deceased')}</Select.Option>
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
              <Col span={8}>
                <Form.Item name="nameChangeDate" label={t('sd_nameChangeDate')}>
                  <Input placeholder="YYYY-MM-DD" />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="relationToGuardian" label={t('sd_relationToGuardian')} rules={[{ max: 4, message: '4字以内で入力してください。' }]}>
                  <Input placeholder="例: 長男" maxLength={4} />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="bloodType" label={t('sd_bloodType')}>
                  <Select allowClear placeholder="-">
                    <Select.Option value="A">A</Select.Option>
                    <Select.Option value="B">B</Select.Option>
                    <Select.Option value="O">O</Select.Option>
                    <Select.Option value="AB">AB</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="rhType" label={t('sd_rhType')}>
                  <Select allowClear placeholder="-">
                    <Select.Option value="+">+</Select.Option>
                    <Select.Option value="-">-</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="hobbies" label={t('sd_hobbies')} rules={[{ max: 50, message: '50字以内で入力してください。' }]}>
                  <Input maxLength={50} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={9}>
                <Form.Item name="publishedLastName" label={t('sd_publishedLastName')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={9}>
                <Form.Item name="publishedFirstName" label={t('sd_publishedFirstName')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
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
            {/* R209 I06: reciprocal of the Guarantor tab's "same as student
                address" checkbox — checking this copies the guarantor's
                address into the student's own current-address fields. */}
            <Form.Item>
              <Checkbox checked={sameAsGuarantorAddress} onChange={(e) => handleSameAsGuarantorAddress(e.target.checked)}>
                {t('sd_sameAsGuarantorAddress')}
              </Checkbox>
            </Form.Item>
            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="postalCode" label={t('sd_postalCode')} rules={[{ pattern: /^[0-9]{3}-?[0-9]{4}$/, message: '郵便番号は7桁で入力してください。' }]}>
                  <Space.Compact style={{ width: '100%' }}>
                    <Input placeholder="123-4567" maxLength={8} />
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
                <Form.Item name="city" label={t('sd_city')} rules={[{ max: 16, message: '16字以内で入力してください。' }]}>
                  <Input maxLength={16} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={16}>
                <Form.Item name="street" label={t('sd_streetAddress')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="phone" label={t('sd_phoneNumber')} rules={[{ max: 15, message: '15字以内で入力してください。' }]}>
                  <Input maxLength={15} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={8}>
                {/* R209 I13: housing-type dropdown — 5 non-blank options per
                    the v1.1 change (H-C-00019). */}
                <Form.Item name="housingType" label={t('sd_housingType')}>
                  <Select allowClear placeholder="-">
                    <Select.Option value="自宅">自宅 (Own home)</Select.Option>
                    <Select.Option value="マンション">マンション (Condo)</Select.Option>
                    <Select.Option value="アパート">アパート (Apartment)</Select.Option>
                    <Select.Option value="親戚">親戚 (Relative's home)</Select.Option>
                    <Select.Option value="貸家">貸家 (Rented house)</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
            </Row>
          </TabPane>
<TabPane tab={t('sd_tabCampusFriends')} key="friends">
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
              <Col span={6}>
                <Form.Item name="guarantorLastName" label={t('sd_guarantorLastName')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="guarantorFirstName" label={t('sd_guarantorFirstName')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="guarantorLastNameKana" label={t('sd_guarantorLastNameKana')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="guarantorFirstNameKana" label={t('sd_guarantorFirstNameKana')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="guarantorRelation" label={t('sd_relation')} rules={[{ max: 6, message: '6字以内で入力してください。' }]}>
                  <Input maxLength={6} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="guarantorBirthDate" label={t('sd_guarantorBirthDate')}>
                  <Input placeholder="YYYY-MM-DD" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="guarantorGenderCd" label={t('sd_gender')}>
                  <Select allowClear>
                    <Select.Option value="1">{t('sd_male')}</Select.Option>
                    <Select.Option value="2">{t('sd_female')}</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="guarantorMobilePhone" label={t('sd_guarantorMobilePhone')} rules={[{ max: 15, message: '15字以内で入力してください。' }]}>
                  <Input maxLength={15} />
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
                    <Input placeholder="123-4567" maxLength={8} />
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
                <Form.Item name="guarantorCity" label={t('sd_city')} rules={[{ max: 16, message: '16字以内で入力してください。' }]}>
                  <Input maxLength={16} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={16}>
                <Form.Item name="guarantorStreet" label={t('sd_streetAddress')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="guarantorPhone" label={t('sd_phoneNumber')} rules={[{ max: 15, message: '15字以内で入力してください。' }]}>
                  <Input maxLength={15} />
                </Form.Item>
              </Col>
            </Row>

            <Divider style={{ margin: `${space.sm}px 0` }} orientation="left" plain>
              <Text type="secondary" style={{ fontSize: 12 }}>{t('sd_occupationEmployer')}</Text>
            </Divider>
            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="guarantorOccupation" label={t('sd_guarantorOccupation')} rules={[{ max: 10, message: '10字以内で入力してください。' }]}>
                  <Input maxLength={10} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="guarantorEmploymentType" label={t('sd_guarantorEmploymentType')}>
                  <Select allowClear placeholder="-">
                    <Select.Option value="自営">自営 (Self-employed)</Select.Option>
                    <Select.Option value="勤務">勤務 (Employed)</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="guarantorJobTitle" label={t('sd_guarantorJobTitle')} rules={[{ max: 18, message: '18字以内で入力してください。' }]}>
                  <Input maxLength={18} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={10}>
                <Form.Item name="guarantorEmployer" label={t('sd_guarantorEmployer')} rules={[{ max: 40, message: '40字以内で入力してください。' }]}>
                  <Input maxLength={40} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="guarantorEmployerDept" label={t('sd_guarantorEmployerDept')} rules={[{ max: 30, message: '30字以内で入力してください。' }]}>
                  <Input maxLength={30} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="guarantorEmployerPhone" label={t('sd_guarantorEmployerPhone')} rules={[{ max: 15, message: '15字以内で入力してください。' }]}>
                  <Input maxLength={15} />
                </Form.Item>
              </Col>
            </Row>
          </TabPane>

          <TabPane tab={t('sd_tabEmergency')} key="emergency">
            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="emergencyLastName" label={t('sd_emergencyLastName')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="emergencyFirstName" label={t('sd_emergencyFirstName')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="emergencyLastNameKana" label={t('sd_emergencyLastNameKana')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="emergencyFirstNameKana" label={t('sd_emergencyFirstNameKana')} rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                  <Input maxLength={20} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="emergencyPhone" label={t('sd_phoneNumber')} rules={[{ max: 15, message: '15字以内で入力してください。' }]}>
                  <Input maxLength={15} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="emergencyMobilePhone" label={t('sd_emergencyMobilePhone')} rules={[{ max: 15, message: '15字以内で入力してください。' }]}>
                  <Input maxLength={15} />
                </Form.Item>
              </Col>
              <Col span={6}>
                {/* R211 R33: possibly the "正保証人" field referenced by the
                    H/K role restrictions — see businessRules/studentInfo.js. */}
                <Form.Item name="emergencyRelationToGuarantor" label={t('sd_emergencyRelationToGuarantor')} rules={[{ max: 10, message: '10字以内で入力してください。' }]}>
                  <Input maxLength={10} />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="emergencyRelationToStudent" label={t('sd_emergencyRelationToStudent')} rules={[{ max: 10, message: '10字以内で入力してください。' }]}>
                  <Input maxLength={10} />
                </Form.Item>
              </Col>
            </Row>
          </TabPane>

          <TabPane tab="資格免許 (Qualifications) R212" key="qualifications">
            <Paragraph type="secondary" style={{ marginTop: -8 }}>
              学生の資格・免許を登録します。資格内容ごとに複数件登録できます（上限なし）。
            </Paragraph>
            <Form form={qualificationForm} layout="vertical" onFinish={handleAddQualification}>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item name="title" label="資格内容 (Qualification Content)" rules={[{ required: true, message: '資格内容は必須項目です。' }, { max: 28, message: '28字以内で入力してください。' }]}>
                    <Input maxLength={28} placeholder="例: Fundamental IT Engineer" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="yearObtained" label="取得年 (Year Obtained)" rules={[{ pattern: /^[0-9]{1,4}$/, message: '4桁以内の数字で入力してください。' }]}>
                    <Input placeholder="例: 2026" maxLength={4} />
                  </Form.Item>
                </Col>
                <Col span={4}>
                  <Form.Item label=" ">
                    <Button type="primary" icon={<PlusOutlined />} htmlType="submit" style={{ width: '100%' }}>{t('sd_addButton')}</Button>
                  </Form.Item>
                </Col>
              </Row>
            </Form>
            <Divider style={{ margin: `${space.sm}px 0` }} />
            <Table
              size="small"
              rowKey={(r, i) => i}
              dataSource={qualifications}
              pagination={false}
              columns={[
                { title: '取得年', dataIndex: 'date', key: 'date', width: 100, render: (d) => d ? d.slice(0, 4) : '-' },
                { title: '資格内容', dataIndex: 'title', key: 'title' },
                {
                  title: t('ss_colActions'), key: 'actions', width: 100,
                  render: (_, __, index) => (
                    <Button danger size="small" icon={<DeleteOutlined />} onClick={() => handleDeleteQualification(index)} />
                  )
                }
              ]}
              locale={{ emptyText: t('sd_noHistory') }}
            />
          </TabPane>

          <TabPane tab="家族構成 (Family Structure) R213" key="family">
            <Paragraph type="secondary" style={{ marginTop: -8 }}>
              家族構成は最大5名まで、既存の5枠を更新します（追加・削除はできません）。全項目任意入力です。
            </Paragraph>
            <Form form={familyForm} layout="vertical" onFinish={handleSaveFamily}>
              {[0, 1, 2, 3, 4].map(i => (
                <SectionCard key={i} title={`家族 ${i + 1} (Family Member ${i + 1})`} style={{ marginBottom: 16 }}>
                  <Row gutter={16}>
                    <Col span={6}>
                      <Form.Item name={`family${i}Name`} label="氏名 (Name)" rules={[{ max: 16, message: '16字以内で入力してください。' }]}>
                        <Input maxLength={16} />
                      </Form.Item>
                    </Col>
                    <Col span={5}>
                      <Form.Item name={`family${i}Relation`} label="続柄 (Relation)" rules={[{ max: 6, message: '6字以内で入力してください。' }]}>
                        <Input maxLength={6} placeholder="例: 父" />
                      </Form.Item>
                    </Col>
                    <Col span={6}>
                      <Form.Item name={`family${i}OccupationSchool`} label="職業又は学校 (Occupation/School)" rules={[{ max: 10, message: '10字以内で入力してください。' }]}>
                        <Input maxLength={10} />
                      </Form.Item>
                    </Col>
                    <Col span={3}>
                      <Form.Item name={`family${i}Age`} label="年齢 (Age)">
                        <InputNumber min={0} max={999} style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                    <Col span={4}>
                      <Form.Item name={`family${i}Remarks`} label="備考 (Remarks)" rules={[{ max: 36, message: '36字以内で入力してください。' }]}>
                        <Input maxLength={36} />
                      </Form.Item>
                    </Col>
                  </Row>
                </SectionCard>
              ))}
              <Form.Item style={{ textAlign: 'right' }}>
                <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>{t('save')}</Button>
              </Form.Item>
            </Form>
          </TabPane>

          <TabPane tab={t('sd_tabHighSchool')} key="highSchool">
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="highSchoolName" label={t('sd_highSchoolName')}>
                  <Input />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="homeroomTeacher1" label="1年担任 (Grade 1 Homeroom Teacher)" rules={[{ max: 40, message: '40字以内で入力してください。' }]}>
                  <Input maxLength={40} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={8}>
                <Form.Item name="homeroomTeacher2" label="2年担任 (Grade 2 Homeroom Teacher)" rules={[{ max: 40, message: '40字以内で入力してください。' }]}>
                  <Input maxLength={40} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="homeroomTeacher3" label="3年担任 (Grade 3 Homeroom Teacher)" rules={[{ max: 40, message: '40字以内で入力してください。' }]}>
                  <Input maxLength={40} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="closestTeacher" label="最も親しい先生 (Closest Teacher)" rules={[{ max: 40, message: '40字以内で入力してください。' }]}>
                  <Input maxLength={40} />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="highSchoolActivities" label={t('sd_activities')}>
              <Input.TextArea rows={2} />
            </Form.Item>

            <Divider style={{ margin: `${space.sm}px 0` }} orientation="left" plain>
              <Text type="secondary" style={{ fontSize: 12 }}>クラブ活動 (Club Activities, up to 3)</Text>
            </Divider>
            {[1, 2, 3].map(num => (
              <Row gutter={16} key={num}>
                <Col span={6}>
                  <Form.Item name={`club${num}Type`} label={`クラブ種別${num} (Club Type)`}>
                    <Select allowClear placeholder="-">
                      <Select.Option value="体育系">体育系 (Athletics)</Select.Option>
                      <Select.Option value="文化会系">文化会系 (Culture)</Select.Option>
                      <Select.Option value="学内委員">学内委員 (In-school committee)</Select.Option>
                      <Select.Option value="生徒会">生徒会 (Student council)</Select.Option>
                      <Select.Option value="同好会">同好会 (Hobby club)</Select.Option>
                      <Select.Option value="奉仕活動">奉仕活動 (Volunteer)</Select.Option>
                      <Select.Option value="その他">その他 (Other)</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={5}>
                  <Form.Item name={`club${num}Scope`} label="学内外区分 (On/Off Campus)">
                    <Select allowClear placeholder="-">
                      <Select.Option value="学内">学内 (On-campus)</Select.Option>
                      <Select.Option value="学外">学外 (Off-campus)</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name={`club${num}OrgName`} label="所属クラブ・団体名 (Club/Org Name)" rules={[{ max: 20, message: '20字以内で入力してください。' }]}>
                    <Input maxLength={20} />
                  </Form.Item>
                </Col>
                <Col span={5}>
                  <Form.Item name={`club${num}Position`} label="役職名 (Position)" rules={[{ max: 10, message: '10字以内で入力してください。' }]}>
                    <Input maxLength={10} />
                  </Form.Item>
                </Col>
              </Row>
            ))}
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

          {id !== 'new' && (
            <TabPane tab={t('sd_tabQuestionnaire')} key="questionnaire">
              <Paragraph type="secondary">{t('sd_questionnaireIntro')}</Paragraph>

              {!questionnaire ? (
                <SectionCard noMargin>
                  <Text type="secondary">{t('sd_questionnaireNoRecord')}</Text>
                </SectionCard>
              ) : (
                <>
                  <Space style={{ marginBottom: space.md }}>
                    <Text strong>{t('sd_questionnaireViewToggle')}:</Text>
                    <Select value={questionnaireView} onChange={setQuestionnaireView} style={{ width: 220 }}>
                      <Select.Option value="structured">{t('sd_questionnaireViewStructured')}</Select.Option>
                      <Select.Option value="scan">{t('sd_questionnaireViewScan')}</Select.Option>
                    </Select>
                  </Space>

                  {questionnaireView === 'structured' ? (
                    <Space direction="vertical" style={{ width: '100%' }} size="middle">
                      {QUESTIONNAIRE_SECTIONS.map(section => (
                        <SectionCard key={section.key} title={t(section.labelKey)} noMargin bodyStyle={{ padding: 0 }}>
                          <Table
                            size="small"
                            bordered
                            pagination={false}
                            rowKey="code"
                            dataSource={section.fields.map(f => ({
                              code: f.code,
                              label: f.label,
                              value: questionnaire.answers?.[f.code] ?? '—',
                            }))}
                            columns={[
                              { title: t('sd_questionnaireFieldNo'), dataIndex: 'code', width: 70 },
                              { title: t('sd_questionnaireFieldLabel'), dataIndex: 'label' },
                              { title: t('sd_questionnaireFieldValue'), dataIndex: 'value', width: '38%' },
                            ]}
                          />
                        </SectionCard>
                      ))}
                    </Space>
                  ) : (
                    // R243 §03_2 O01: source design embeds the scanned original
                    // paper survey via <iframe src="survey/入学前アンケートPDF.pdf">.
                    // No real scanned files exist in this mock environment, so
                    // this pane documents the embed point rather than faking a
                    // PDF viewer.
                    <SectionCard noMargin>
                      <div style={{ padding: space.lg, textAlign: 'center', background: 'var(--color-hover)', borderRadius: 4 }}>
                        <Text type="secondary">{t('sd_questionnaireScanPlaceholder')}</Text>
                      </div>
                    </SectionCard>
                  )}
                </>
              )}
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
        {(() => {
          if (!student || !activeCert) return null;
          const lang = activeCert.lang;
          const isGrad = activeCert.key === 'jp_grad' || activeCert.key === 'en_grad';
          const deptName = resolveCertificateDeptName(student.departmentCd, student.id, lang);
          // [ASSUMED] no explicit graduation-date field exists in the mock —
          // the latest graduating enrollment-history row's date is used when
          // present, else "today" stands in so the 1992-03-02 cutover branch
          // is at least exercised.
          const gradRow = enrollmentHistory.find(r => ['GRADUATE', 'COMPLETE'].includes(r.categoryCode));
          const graduationDate = gradRow?.date || new Date().toISOString().slice(0, 10);
          const isPostCutover = graduationDate >= DEGREE_CUTOVER_DATE;

          // [ASSUMED] the source doc only spells out the 4 cohort-specific
          // prefix strings in Japanese; no English equivalent is documented,
          // so English variants use a plain "Cert. No." prefix instead of a
          // translated cohort prefix.
          const certPrefix = lang === 'en' ? 'Cert. No. ' : (isGrad ? getCertificateNumberPrefix(isGraduateCohort, hasGraduatedCohort) : '証第');
          const certNoDisplay = `${certPrefix}${String(certNumber || 1).padStart(4, '0')}${lang === 'en' ? '' : '号'}`;

          let title;
          if (isGrad) {
            if (!hasGraduatedCohort) title = lang === 'en' ? 'Certificate of Enrollment Period' : '在籍期間証明書';
            else title = isGraduateCohort ? (lang === 'en' ? 'Graduate School Completion Certificate' : '大学院修了証明書') : (lang === 'en' ? 'Graduation Certificate' : '卒業証明書');
            // v1.6: English graduation cert title is just "Certificate".
            if (lang === 'en') title = 'Certificate';
          } else {
            title = lang === 'en' ? 'Academic Transcript' : '学 業 成 績 証 明 書';
          }

          let degreeLine;
          if (isGrad) {
            if (!hasGraduatedCohort) {
              degreeLine = { label: lang === 'en' ? 'Status' : '異動種別', value: getEnrollmentCategory(student.enrollmentCategoryCd)?.label || (lang === 'en' ? 'Currently Enrolled' : '在学中') };
            } else if (isGraduateCohort) {
              degreeLine = { label: lang === 'en' ? 'Conferred Degree' : '学位', value: isPostCutover ? (lang === 'en' ? 'Master of Engineering' : '修士（工学）') : (lang === 'en' ? 'Master of Engineering (legacy)' : '工学修士') };
            } else {
              degreeLine = { label: lang === 'en' ? 'Conferred Degree' : '学位', value: isPostCutover ? (lang === 'en' ? 'Bachelor of Engineering' : '学士（工学）') : (lang === 'en' ? 'Bachelor of Engineering (legacy)' : '工学士') };
            }
          }

          const gradingLegend = getGradingScaleLegend(student.id, lang);

          return (
            <div className="print-area" style={{ padding: 40, border: '1px solid #d9d9d9', background: '#fff', color: '#000', fontFamily: 'serif', minHeight: 500 }}>
              <div style={{ textAlign: 'center', marginBottom: 8 }}>
                <Text style={{ fontSize: 13 }}>{certNoDisplay}</Text>
              </div>
              <div style={{ textAlign: 'center', marginBottom: 32 }}>
                <Title level={2} style={{ fontFamily: 'serif', margin: 0 }}>{title}</Title>
                <div style={{ fontSize: 14 }}>{lang === 'en' ? 'Nippon Institute of Technology' : t('sd_instituteName')}</div>
              </div>

              <div style={{ fontSize: 15, lineHeight: 2.2 }}>
                <Row style={{ marginBottom: 12 }}>
                  <Col span={6}>{t('sd_certStudentIdLabel')}</Col>
                  <Col span={18} style={{ borderBottom: '1px solid #000' }}>{student.id}</Col>
                </Row>
                <Row style={{ marginBottom: 12 }}>
                  <Col span={6}>{t('sd_certFullNameLabel')}</Col>
                  <Col span={18} style={{ borderBottom: '1px solid #000', fontWeight: 'bold' }}>
                    {lang === 'en' ? (student.nameRomaji || `${student.firstName} ${student.lastName}`) : `${student.lastName} ${student.firstName}`}
                  </Col>
                </Row>
                <Row style={{ marginBottom: 12 }}>
                  <Col span={6}>{t('sd_certDepartmentLabel')}</Col>
                  <Col span={18} style={{ borderBottom: '1px solid #000' }}>{deptName}</Col>
                </Row>
                {/* R242 rule: only the English fields carry a "Sex" line at
                    all. R54 (English Transcript ONLY) has a confirmed,
                    still-live legacy typo — "Mail" instead of "Male" — which
                    the English Graduation Certificate's equivalent field does
                    NOT have. Reproduced here for legacy parity per the
                    open question already tracked in businessRules/
                    studentInfo.js (byte-for-byte parity vs. fixing it is a
                    stakeholder decision, not one this pass makes silently). */}
                {lang === 'en' && (
                  <Row style={{ marginBottom: 12 }}>
                    <Col span={6}>Sex</Col>
                    <Col span={18} style={{ borderBottom: '1px solid #000' }}>
                      {student.genderCd === '1'
                        ? (!isGrad ? 'Mail' : 'Male')
                        : 'Female'}
                    </Col>
                  </Row>
                )}
                {isGrad && degreeLine && (
                  <Row style={{ marginBottom: 24 }}>
                    <Col span={6}>{degreeLine.label}</Col>
                    <Col span={18} style={{ borderBottom: '1px solid #000' }}>{degreeLine.value}</Col>
                  </Row>
                )}

                {!isGrad && (
                  <>
                    <Table
                      size="small"
                      style={{ marginBottom: 8 }}
                      pagination={false}
                      dataSource={SAMPLE_TRANSCRIPT_ROWS}
                      rowKey="subject"
                      columns={[
                        { title: lang === 'en' ? 'Subject' : '科目名', dataIndex: 'subject', key: 'subject' },
                        { title: lang === 'en' ? 'Credit' : '単位', dataIndex: 'credits', key: 'credits', width: 80, render: (c) => c },
                        { title: lang === 'en' ? 'Grade' : '評価', dataIndex: 'grade', key: 'grade', width: 80, render: (g) => mapCertificateGrade(g, lang) }
                      ]}
                    />
                    <Paragraph type="secondary" style={{ fontSize: 12 }}>
                      {lang === 'en' ? `Grading System: ${gradingLegend}` : `評価基準: ${gradingLegend}`}
                    </Paragraph>
                    <Paragraph type="secondary" style={{ fontSize: 11 }}>
                      {lang === 'en'
                        ? '(Illustrative sample rows — the mock has no real per-subject grades data model.)'
                        : '（サンプル行です。実際の成績データモデルは未実装です。）'}
                    </Paragraph>
                  </>
                )}

                <Paragraph style={{ marginTop: 30 }}>
                  {!isGrad
                    ? (lang === 'en' ? 'This is to certify that the above is a true record of the grades earned by the above-named student.' : t('sd_certTransText'))
                    : hasGraduatedCohort
                    ? (lang === 'en' ? 'This is to certify that the above-named person has completed the prescribed course of study at this institute as described above.' : t('sd_certGradText'))
                    : (lang === 'en' ? 'This is to certify that the above-named person is currently enrolled at this institute as described above.' : '上記の者は本学に在学中であることを証明します。')}
                </Paragraph>
                <div style={{ textAlign: 'right', marginTop: 80 }}>
                  <div>{lang === 'en' ? `Date: ${new Date().toISOString().slice(0, 10)}` : t('sd_certDateLabel')}</div>
                  <div style={{ fontSize: 16, fontWeight: 'bold', marginTop: 10 }}>
                    {lang === 'en' ? 'President, Nippon Institute of Technology' : t('sd_certPresidentLabel')}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}