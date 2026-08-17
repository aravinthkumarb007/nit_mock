import React, { useState, useEffect, useCallback } from 'react';
import {
  Table, Form, Input, Select, DatePicker, InputNumber,
  Button, Space, Typography, message, Row, Col, Checkbox
} from 'antd';
import { ArrowLeftOutlined, PrinterOutlined, SaveOutlined } from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { mockDb, R24_HANDLER_MASTER } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave, confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';

const { Text } = Typography;
const WEEKDAYS_JA = ['日', '月', '火', '水', '木', '金', '土'];

function getWeekday(dateStr) {
  if (!dateStr) return '';
  const d = dayjs(String(dateStr).replace(/\//g, '-'));
  return d.isValid() ? WEEKDAYS_JA[d.day()] : '';
}

export default function ConsultationCard() {
  const { t, locale } = useLanguage();
  const isJa = locale === 'ja';
  const { studentId } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [history, setHistory] = useState([]);
  const [perfForm] = Form.useForm();
  const [noteForm] = Form.useForm();

  const load = useCallback(() => {
    const s = mockDb.getStudentById(studentId);
    if (!s) {
      message.error(t('cc_notFound', { id: studentId }));
      navigate('/learning-support');
      return;
    }
    setStudent(s);
    const perf = mockDb.getAcademicPerformance(studentId);
    setPerformance(perf);
    perfForm.setFieldsValue({
      springCredits: perf?.springCredits ?? null,
      springGpa: perf?.springGpa ?? null,
      fallCredits: perf?.fallCredits ?? null,
      fallGpa: perf?.fallGpa ?? null,
      placementResult: perf?.placementResult ?? '',
      remarks: perf?.remarks ?? '',
    });
    setHistory(mockDb.getCounselingHistoryByStudent(studentId));
  }, [studentId, navigate, perfForm, t]);

  useEffect(() => { load(); }, [load]);

  if (!student) return null;

  const departments = {
    M: '機械工学科',
    E: '電気電子工学科',
    I: '情報工学科'
  };

  const handleSavePerformance = () => {
    perfForm.validateFields().then((values) => {
      confirmSave({
        t,
        detail: t('cc_confirmSavePerformance'),
        onOk: () => {
          mockDb.saveAcademicPerformance(studentId, values);
          message.success(t('cc_performanceSaved'));
          load();
        },
      });
    });
  };

  const handleAddNote = () => {
    noteForm.validateFields().then((values) => {
      if (values.notes && values.notes.length > 2400) {
        message.error(t('cc_noteTooLong'));
        return;
      }
      confirmSave({
        t,
        detail: t('cc_confirmAddNote'),
        onOk: () => {
          mockDb.saveCounselingHistory({
            studentId,
            receiptDate: values.receiptDate ? values.receiptDate.format('YYYY/MM/DD') : dayjs().format('YYYY/MM/DD'),
            handler: values.handler,
            notes: values.notes || '',
          });
          message.success(t('cc_noteSaved'));
          noteForm.resetFields();
          noteForm.setFieldsValue({ receiptDate: dayjs() });
          load();
        },
      });
    });
  };

  const historyColumns = [
    { 
      title: t('cc_colDate'), 
      dataIndex: 'receiptDate', 
      key: 'receiptDate', 
      width: 140,
      render: (d) => <a style={{ textDecoration: 'underline' }}>{d}</a>
    },
    { title: t('cc_colWeekday'), key: 'weekday', width: 80, render: (_, r) => getWeekday(r.receiptDate) },
    { title: t('cc_colHandler'), dataIndex: 'handler', key: 'handler', width: 120 },
    { title: t('cc_colNotes'), dataIndex: 'notes', key: 'notes', render: (n) => <span style={{ whiteSpace: 'pre-wrap' }}>{n}</span> },
  ];

  const getRelationText = (val) => {
    if (!val) return '—';
    if (isJa) return val;
    const map = {
      '子': 'Child',
      '母': 'Mother',
      '父': 'Father',
      '配偶者': 'Spouse',
      '祖母': 'Grandmother',
      '長男': 'First Son',
      '長女': 'First Daughter',
      '弟': 'Brother',
      '姉': 'Sister',
      '兄': 'Brother',
      '妹': 'Sister'
    };
    return map[val] || val;
  };

  const getRelationToGuarantorText = (val) => {
    if (!val) return '—';
    if (isJa) return val;
    const map = {
      '配偶者': 'Spouse',
      '子': 'Child'
    };
    return map[val] || val;
  };

  // Profile fallbacks matching the screenshots (125M084 profile details)
  const f_examineeNo = student.examineeNo || '521001';
  const f_oldStudentId = student.oldStudentId || '—';
  const f_admissionPeriod = student.admissionPeriod ? String(student.admissionPeriod).replace(/-/g, '/') : '2025/04/01';
  const f_admissionType = student.admissionType ? (isJa ? student.admissionType : (student.admissionType === '学校推薦' ? 'Recommendation' : student.admissionType)) : (isJa ? '学校推薦' : 'Recommendation');
  const f_studentCardExpiryDate = student.studentCardExpiryDate || '2029/03/31';
  const f_icCardId = student.icCardId || '55515E6D';
  const f_studentCardIssueDate = student.studentCardIssueDate || '2025/03/29';
  const f_thesisStartDate = student.thesisStartDate || '—';
  const f_hobbies = student.hobbies || (isJa ? '読書 卓球 計算' : 'Reading, Table Tennis, Calculation');
  const f_lockerNo = student.lockerNo || '—';
  const f_residenceStatus = student.residenceStatus || '—';
  const f_nationality = student.nationality ? (isJa ? student.nationality : (student.nationality === '日本' ? 'Japan' : student.nationality)) : (isJa ? '日本' : 'Japan');
  const f_studentClassLabel = student.studentClassCd === 1 ? (isJa ? '1 学部生' : '1 Undergraduate') : (isJa ? '2 大学院生' : '2 Graduate');
  const f_gender = student.genderCd === '1' ? (isJa ? '男' : 'Male') : (isJa ? '女' : 'Female');
  const f_enrollmentStatus = student.statusCd === 'active' ? (isJa ? '復学' : 'Re-admitted') : (isJa ? '在籍者以外' : 'Non-Enrolled');
  const f_vitalStatus = student.vitalStatusCd === '*' ? (isJa ? '死亡' : 'Deceased') : (isJa ? '生' : 'Alive');
  const f_relationToGuardian = getRelationText(student.relationToGuardian || '子');
  const f_bloodType = student.bloodType || 'A';
  const f_rhType = student.rhType || '+';
  const f_criticalHealthNotes = student.criticalHealthNotes || '—';
  const f_labName = student.labName || '—';
  const f_freshmanSeminarTeacher = student.freshmanSeminarTeacher || student.highSchool?.teacher || '丹澤 祥晃';
  const f_residencePeriodExpiryDate = student.residencePeriodExpiryDate || '—';
  const rawBirth = student.birthDate || student.birthdate;
  const f_birthDate = rawBirth ? String(rawBirth).replace(/-/g, '/') : '1998/09/24';

  // Address fallbacks
  const f_postalCode = student.address?.postalCode || '343-0027';
  const f_housingType = student.address?.housingType ? (isJa ? student.address.housingType : (student.address.housingType === '保証人と同居' ? 'Living with Guarantor' : student.address.housingType)) : (isJa ? '保証人と同居' : 'Living with Guarantor');
  const f_phone = student.address?.phone || '080-2158-6962';
  const f_address1 = student.address ? `${student.address.prefecture || ''} ${student.address.city || ''}`.trim() : (isJa ? '埼玉県 越谷市 大房 1006-3' : 'Saitama Koshigaya Oofusa 1006-3');
  const f_address2 = student.address?.street || (isJa ? 'ｼｬﾙﾑ北越谷B棟211号室' : 'Charm Kita-Koshigaya B-211');
  const f_phone2 = student.address?.phone2 || '048-975-4272';
  const f_callType = student.address?.callType || '—';

  // Guarantor fallbacks
  const f_gNameKanji = student.guarantor ? `${student.guarantor.lastName || ''} ${student.guarantor.firstName || ''}` : (isJa ? '柴崎 孝子' : 'Takako Shibazaki');
  const f_gNameKana = student.guarantor ? `${student.guarantor.lastNameKana || ''} ${student.guarantor.firstNameKana || ''}` : 'ｼﾊﾞ ｻﾞｷ ﾀｶｺ';
  const f_gRelation = getRelationText(student.guarantor?.relation || '母');
  const f_gGender = student.guarantor?.genderCd === '2' ? (isJa ? '女' : 'Female') : (isJa ? '男' : 'Male');
  const f_gPhone = student.guarantor?.phone || '048-975-4272';
  const f_gBirthDate = student.guarantor?.birthDate ? String(student.guarantor.birthDate).replace(/-/g, '/') : '1968/10/16';
  const f_gMobilePhone = student.guarantor?.mobilePhone || '090-5996-1837';
  const f_gPostalCode = student.guarantor?.postalCode || '343-0027';
  const f_gAddress = student.guarantor ? `${student.guarantor.prefecture || ''} ${student.guarantor.city || ''} ${student.guarantor.street || ''}` : (isJa ? '埼玉県 越谷市 大房 1006-3 ｼｬﾙﾑ北越谷B棟211号室' : 'Saitama Koshigaya Oofusa 1006-3 Charm Kita-Koshigaya B-211');
  const f_gOccupation = student.guarantor?.occupation ? (isJa ? student.guarantor.occupation : (student.guarantor.occupation === '勤務' ? 'Employed' : student.guarantor.occupation)) : (isJa ? '勤務' : 'Employed');
  const f_gEmployer = student.guarantor?.employer || (isJa ? 'かっぱ寿司大里店' : 'Kappa Sushi Oosato');

  // Family Table fallbacks
  const familyData = (student.family && student.family.length > 0) ? student.family.map(f => ({
    name: f.name || '',
    relation: getRelationText(f.relation || ''),
    occupationSchool: f.occupationSchool || f.job || '',
    age: f.age || '',
    remarks: f.remarks || ''
  })) : [
    { name: isJa ? '柴崎 孝子' : 'Takako Shibazaki', relation: isJa ? '母' : 'Mother', occupationSchool: isJa ? 'パート' : 'Part-time', age: 56, remarks: '' },
    { name: isJa ? '柴崎 畝那' : 'Una Shibazaki', relation: isJa ? '弟' : 'Brother', occupationSchool: isJa ? '大学生' : 'University Student', age: 22, remarks: '' },
    { name: isJa ? '柴崎 忠彦' : 'Tadahiko Shibazaki', relation: isJa ? '父' : 'Father', occupationSchool: isJa ? '自営業' : 'Self-employed', age: 50, remarks: '' },
  ];

  // Emergency Contact fallbacks
  const f_eNameKanji = student.emergencyContact ? `${student.emergencyContact.lastName || ''} ${student.emergencyContact.firstName || ''}` : (isJa ? '柴崎 紗喜子' : 'Sakiko Shibazaki');
  const f_eNameKana = student.emergencyContact ? `${student.emergencyContact.lastNameKana || ''} ${student.emergencyContact.firstNameKana || ''}` : 'ｼﾊﾞ ｻﾞｷ ｻｷｺ';
  const f_eRelationToGuarantor = getRelationToGuarantorText(student.emergencyContact?.relationToGuarantor || '—');
  const f_eRelationToStudent = getRelationText(student.emergencyContact?.relationToStudent || '祖母');
  const f_ePhone = student.emergencyContact?.phone || '048-592-4631';
  const f_eMobilePhone = student.emergencyContact?.mobilePhone || '090-8015-3881';

  // Enrollment History fallbacks
  const enrollmentHistoryData = (history && history.length > 0) ? history.map(h => ({
    date: h.receiptDate || h.date || '',
    grade: h.grade || '1',
    category: isJa ? (h.categoryCode || '復学') : (h.categoryCode === '復学' ? 'Re-admitted' : (h.categoryCode === '休学' ? 'Temporary Leave' : h.categoryCode)),
    reason: isJa ? (h.reason || '') : (h.reason === '～2026/03/31 病気療養（メンタル）' ? 'Medical treatment until 2026/03/31 (Mental)' : h.reason || '')
  })) : [
    { date: '2026/04/01', grade: 1, category: isJa ? '復学' : 'Re-admitted', reason: '' },
    { date: '2025/09/21', grade: 1, category: isJa ? '休学' : 'Temporary Leave', reason: isJa ? '～2026/03/31 病気療養（メンタル）' : 'Medical treatment until 2026/03/31 (Mental)' }
  ];

  // Clubs fallbacks
  const clubData = mockDb.getClubMembers ? mockDb.getClubMembers().filter(m => m.studentId === student.id) : [];

  // Qualifications fallbacks
  const qualificationsData = student.qualifications || [];

  // Friends fallbacks
  const friendsData = student.friends || [];

  // Scholarships fallbacks
  const scholarshipsData = mockDb.getScholarshipsByStudent ? mockDb.getScholarshipsByStudent(student.id) : [];
  const processedScholarships = scholarshipsData.length > 0 ? scholarshipsData : [
    { change: '', combined: '', name: isJa ? '入試奨学金' : 'Entrance Scholarship', type: '', classification: '', breakdown: '', no: '2025-入-113', guarantee: isJa ? '給付' : 'Grant', recruitment: isJa ? '年額' : 'Annual', loan: '', interest: '', amount: '200,000', start: '2025/04', end: '2026/03', final: '' }
  ];

  // Health checkups fallbacks
  const healthData = [
    { date: '2026/03/31', height: 159.3, weight: 51.5, history: isJa ? '精神疾患(治療中)' : 'Mental illness (under treatment)', current: '' },
    { date: '2025/04/05', height: 159.3, weight: 52.4, history: '', current: '' }
  ];

  // High School Activities fallbacks
  const f_hsName = student.highSchool?.name || (isJa ? '埼玉県 公立 越谷' : 'Saitama Prefectural Koshigaya');
  const f_hsGrad = isJa ? '定時 2025/03卒業' : 'Part-time, Graduated 2025/03';
  const f_hsT1 = student.highSchool?.homeroomTeacher1 || '吉木';
  const f_hsT2 = student.highSchool?.homeroomTeacher2 || '吉木';
  const f_hsT3 = student.highSchool?.homeroomTeacher3 || '久保田';
  const f_hsClose = student.highSchool?.closestTeacher || '久保田';
  const hsClubs = student.highSchool?.clubs || [];

  return (
    <div>
      <style dangerouslySetInnerHTML={{
        __html: `
        .cc-top-banner {
          background-color: #b4c7eb;
          padding: 8px 12px;
          font-weight: bold;
          font-size: 15px;
          color: #000000;
          border: 1px solid #99b4e6;
          margin-bottom: 16px;
        }
        .cc-profile-grid {
          display: flex;
          gap: 16px;
          margin-bottom: 16px;
        }
        .cc-profile-col-left {
          flex: 4;
        }
        .cc-profile-col-middle {
          flex: 4;
        }
        .cc-profile-col-right {
          flex: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }
        .cc-photo-img {
          width: 140px;
          height: 165px;
          border: 1px solid #bbbbbb;
          object-fit: cover;
          background-color: #f0f0f0;
        }
        .cc-btn-panel {
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 100%;
        }
        .cc-btn-blue {
          background-color: #1d427d !important;
          color: #ffffff !important;
          border: none !important;
          border-radius: 2px !important;
          height: 32px;
          font-weight: bold;
          font-size: 13px;
          width: 100%;
          text-align: center;
          cursor: pointer;
        }
        .cc-btn-blue:hover {
          background-color: #2b5fa8 !important;
        }
        .cc-btn-white {
          background-color: #ffffff !important;
          color: #333333 !important;
          border: 1px solid #bbbbbb !important;
          border-radius: 2px !important;
          height: 32px;
          font-weight: bold;
          font-size: 13px;
          width: 100%;
          text-align: center;
          cursor: pointer;
        }
        .cc-btn-white:hover {
          border-color: #1d427d !important;
          color: #1d427d !important;
        }
        .cc-table {
          width: 100%;
          border-collapse: collapse;
          border: 1px solid #bbbbbb;
          margin-bottom: 8px;
        }
        .cc-table td, .cc-table th {
          border: 1px solid #bbbbbb;
          padding: 4px 8px;
          vertical-align: middle;
          height: 32px;
          font-size: 13px;
          text-align: left;
        }
        .cc-table th {
          background-color: #e8e8e8;
          font-weight: bold;
          color: #333333;
        }
        .cc-label {
          background-color: #e8e8e8;
          color: #333333;
          width: 130px;
        }
        .cc-value {
          background-color: #ffffff;
          color: #000000;
        }
        .cc-section-banner-blue {
          background-color: #dbe5f9;
          border: 1px solid #b4c7eb;
          padding: 4px 8px;
          font-weight: bold;
          font-size: 14px;
          color: #1d427d;
          margin-top: 16px;
          margin-bottom: 8px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .cc-section-banner-grey {
          background-color: #e2e2e2;
          border: 1px solid #cccccc;
          padding: 4px 8px;
          font-weight: bold;
          font-size: 14px;
          color: #333333;
          margin-top: 16px;
          margin-bottom: 8px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .cc-section-banner-text {
          font-size: 12px;
          font-weight: normal;
          color: #666666;
        }
        .cc-split-grid {
          display: flex;
          gap: 16px;
        }
        .cc-split-col {
          flex: 1;
        }
        .cc-input-cell {
          background-color: #ffffff;
          padding: 2px 4px !important;
        }
      `}} />

      <div className="cc-top-banner">
        {t('cc_banner_title')}
      </div>

      <div style={{ marginBottom: 12 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/learning-support')} style={{ marginRight: 8 }}>
          {t('cc_backToSearch')}
        </Button>
      </div>

      <SectionCard title={t('cc_profileTitle')} noMargin>
        <div className="cc-profile-grid">
          <div className="cc-profile-col-left">
            <table className="cc-table">
              <tbody>
                <tr>
                  <td className="cc-label">{t('cc_studentId')}</td>
                  <td className="cc-value">{student.id}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_nameKanji')}</td>
                  <td className="cc-value">{student.lastName} {student.firstName}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_nameKana')}</td>
                  <td className="cc-value">{student.lastNameKana} {student.firstNameKana}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_birthDate')}</td>
                  <td className="cc-value">{f_birthDate}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_admissionDate')}</td>
                  <td className="cc-value">{f_admissionPeriod}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_admissionType')}</td>
                  <td className="cc-value">{f_admissionType}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_examineeNo')}</td>
                  <td className="cc-value">{f_examineeNo}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_studentCardExpiry')}</td>
                  <td className="cc-value">{f_studentCardExpiryDate}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_icCardId')}</td>
                  <td className="cc-value">{f_icCardId}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_studentCardIssue')}</td>
                  <td className="cc-value">{f_studentCardIssueDate}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_thesisStart')}</td>
                  <td className="cc-value">{f_thesisStartDate}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_hobbies')}</td>
                  <td className="cc-value">{f_hobbies}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_lockerNo')}</td>
                  <td className="cc-value">{f_lockerNo}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_residenceStatus')}</td>
                  <td className="cc-value">{f_residenceStatus}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="cc-profile-col-middle">
            <table className="cc-table">
              <tbody>
                <tr>
                  <td className="cc-label">{t('cc_nationality')}</td>
                  <td className="cc-value">{f_nationality}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_studentClass')}</td>
                  <td className="cc-value">{f_studentClassLabel}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_department')}</td>
                  <td className="cc-value">{departments[student.departmentCd] || student.departmentCd}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_grade')}</td>
                  <td className="cc-value">{isJa ? `${student.grade}年` : `Year ${student.grade}`}</td>
                  <td className="cc-label" style={{ width: '80px' }}>{t('cc_gender')}</td>
                  <td className="cc-value">{f_gender}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_enrollmentCategory')}</td>
                  <td className="cc-value">{f_enrollmentStatus}</td>
                  <td className="cc-label" style={{ width: '80px' }}>{t('cc_vitalStatus')}</td>
                  <td className="cc-value">{f_vitalStatus}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_relation')}</td>
                  <td className="cc-value">{f_relationToGuardian}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_bloodType')}</td>
                  <td className="cc-value">{f_bloodType}</td>
                  <td className="cc-label" style={{ width: '80px' }}>{t('cc_rh')}</td>
                  <td className="cc-value">{f_rhType}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_criticalHealth')}</td>
                  <td className="cc-value">{f_criticalHealthNotes}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_labName')}</td>
                  <td className="cc-value">{f_labName}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_freshmanTeacher')}</td>
                  <td className="cc-value">{f_freshmanSeminarTeacher}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_residenceExpiry')}</td>
                  <td className="cc-value">{f_residencePeriodExpiryDate}</td>
                </tr>
                <tr>
                  <td className="cc-label">{t('cc_oldStudentId')}</td>
                  <td className="cc-value">{f_oldStudentId}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="cc-profile-col-right">
            <img src={student.avatarUrl || '/avatars/student_m1.jpg'} className="cc-photo-img" alt="Student Photo" />
            <div className="cc-btn-panel">
              <Button className="cc-btn-blue" onClick={() => message.success(t('cc_updateSuccess'))}>{t('cc_btnUpdate')}</Button>
              <Button className="cc-btn-white" onClick={() => confirmPrint({ t, detail: t('cc_confirmPrint'), onOk: () => message.success(t('cc_printSent')) })}>{t('cc_btnPrint')}</Button>
              <Button className="cc-btn-blue" onClick={() => message.success(t('cc_printEnrollmentSuccess'))}>{t('cc_btnPrintEnrollment')}</Button>
              <Button className="cc-btn-blue" onClick={() => message.success(t('cc_printIkueikaiSuccess'))}>{t('cc_btnIkueikai')}</Button>
            </div>
          </div>
        </div>
      </SectionCard>

      <div className="cc-section-banner-blue">
        <span>{t('cc_studentAddressBanner')}</span>
        <span className="cc-section-banner-text">更新：2025/04/11 bt_52_01</span>
      </div>
      <table className="cc-table">
        <tbody>
          <tr>
            <td className="cc-label" style={{ width: '120px' }}>{t('cc_postalCode')}</td>
            <td className="cc-value" style={{ width: '180px' }}>{f_postalCode}</td>
            <td className="cc-label" style={{ width: '100px' }}>{t('cc_address')}</td>
            <td className="cc-value" colSpan={3}>{f_address1}</td>
          </tr>
          <tr>
            <td className="cc-label">{t('cc_addressCategory')}</td>
            <td className="cc-value">{f_housingType}</td>
            <td className="cc-label"></td>
            <td className="cc-value" colSpan={3}>{f_address2}</td>
          </tr>
          <tr>
            <td className="cc-label">{t('cc_phone')}</td>
            <td className="cc-value">{f_phone}</td>
            <td className="cc-label">{t('cc_phone2')}</td>
            <td className="cc-value" style={{ width: '180px' }}>{f_phone2}</td>
            <td className="cc-label" style={{ width: '100px' }}>{t('cc_callType')}</td>
            <td className="cc-value">{f_callType}</td>
          </tr>
        </tbody>
      </table>

      <div className="cc-section-banner-grey">
        <span>{t('cc_guarantorBanner')}</span>
        <span className="cc-section-banner-text">更新：2025/04/01 bt_51_01</span>
      </div>
      <table className="cc-table">
        <tbody>
          <tr>
            <td className="cc-label" rowSpan={2}>{t('cc_nameKanji')}</td>
            <td className="cc-value" style={{ width: '300px' }}>
              <div>{f_gNameKana}</div>
              <div>{f_gNameKanji}</div>
            </td>
            <td className="cc-label" style={{ width: '100px' }}>{t('cc_relation')}</td>
            <td className="cc-value" style={{ width: '100px' }}>{f_gRelation}</td>
            <td className="cc-label" style={{ width: '100px' }}>{t('cc_gender')}</td>
            <td className="cc-value" style={{ width: '100px' }}>{f_gGender}</td>
            <td className="cc-label" style={{ width: '100px' }}>{t('cc_phone')}</td>
            <td className="cc-value">{f_gPhone}</td>
          </tr>
          <tr>
            <td className="cc-label">{t('cc_birthDate')}</td>
            <td className="cc-value">{f_gBirthDate}</td>
            <td className="cc-label" colSpan={2}>{t('cc_mobilePhone')}</td>
            <td className="cc-value" colSpan={2}>{f_gMobilePhone}</td>
          </tr>
          <tr>
            <td className="cc-label">{t('cc_postalCode')}</td>
            <td className="cc-value">{f_gPostalCode}</td>
            <td className="cc-label">{t('cc_address')}</td>
            <td className="cc-value" colSpan={5}>{f_gAddress}</td>
          </tr>
          <tr>
            <td className="cc-label">{t('cc_occupation')}</td>
            <td className="cc-value">{f_gOccupation}</td>
            <td className="cc-label">{t('cc_employer')}</td>
            <td className="cc-value" colSpan={5}>{f_gEmployer}</td>
          </tr>
        </tbody>
      </table>

      <div className="cc-split-grid">
        <div className="cc-split-col">
          <div className="cc-section-banner-blue">
            <span>{t('cc_familyTitle')}</span>
            <span className="cc-section-banner-text">更新：2025/04/11 bt_52_04_2</span>
          </div>
          <table className="cc-table">
            <thead>
              <tr>
                <th>{t('cc_nameKanji')}</th>
                <th>{t('cc_relation')}</th>
                <th>{t('cc_colOccupationSchool')}</th>
                <th style={{ width: '60px' }}>{t('cc_colAge')}</th>
                <th>{t('cc_colRemarks')}</th>
              </tr>
            </thead>
            <tbody>
              {familyData.map((f, i) => (
                <tr key={i}>
                  <td className="cc-value">{f.name}</td>
                  <td className="cc-value">{f.relation}</td>
                  <td className="cc-value">{f.occupationSchool}</td>
                  <td className="cc-value">{f.age}</td>
                  <td className="cc-value">{f.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cc-section-banner-grey">
        <span>{t('cc_emergencyContactBanner')}</span>
        <span className="cc-section-banner-text">更新：2025/04/07 bt_51_03</span>
      </div>
      <table className="cc-table">
        <tbody>
          <tr>
            <td className="cc-label" rowSpan={2} style={{ width: '130px' }}>{t('cc_nameKanji')}</td>
            <td className="cc-value" style={{ width: '300px' }}>
              <div>{f_eNameKana}</div>
              <div>{f_eNameKanji}</div>
            </td>
            <td className="cc-label" style={{ width: '150px' }}>{t('cc_relationToGuarantor')}</td>
            <td className="cc-value" style={{ width: '100px' }}>{f_eRelationToGuarantor}</td>
            <td className="cc-label" style={{ width: '100px' }}>{t('cc_phone')}</td>
            <td className="cc-value">{f_ePhone}</td>
          </tr>
          <tr>
            <td className="cc-label">{t('cc_relationToStudent')}</td>
            <td className="cc-value">{f_eRelationToStudent}</td>
            <td className="cc-label">{t('cc_mobilePhone')}</td>
            <td className="cc-value">{f_eMobilePhone}</td>
          </tr>
        </tbody>
      </table>

      <div className="cc-split-grid">
        <div className="cc-split-col">
          <div className="cc-section-banner-blue">
            <span>{t('cc_enrollmentHistoryBanner')}</span>
            <span className="cc-section-banner-text">更新：2026/04/17 bt_51_02_MST登録①_学籍MST_2</span>
          </div>
          <table className="cc-table">
            <thead>
              <tr>
                <th>{t('cc_colDate')}</th>
                <th>{t('cc_grade')}</th>
                <th>{t('cc_enrollmentCategory')}</th>
                <th>{t('cc_colReason')}</th>
              </tr>
            </thead>
            <tbody>
              {enrollmentHistoryData.map((h, i) => (
                <tr key={i}>
                  <td className="cc-value">{h.date}</td>
                  <td className="cc-value">{h.grade}</td>
                  <td className="cc-value">{h.category}</td>
                  <td className="cc-value">{h.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="cc-split-col">
          <div className="cc-section-banner-blue">
            <span>{t('cc_clubsBanner')}</span>
            <span className="cc-section-banner-text">更新：—</span>
          </div>
          <table className="cc-table">
            <thead>
              <tr>
                <th>{t('cc_colChangeDate')}</th>
                <th>{t('cc_colClubName')}</th>
                <th>{t('cc_colPosition')}</th>
              </tr>
            </thead>
            <tbody>
              {clubData.length > 0 ? clubData.map((c, i) => (
                <tr key={i}>
                  <td className="cc-value">{c.joinDate}</td>
                  <td className="cc-value">{c.clubName}</td>
                  <td className="cc-value">{c.position}</td>
                </tr>
              )) : (
                <tr>
                  <td className="cc-value" colSpan={3} style={{ textAlign: 'center', color: '#999' }}>{t('cc_noClubs')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cc-split-grid">
        <div className="cc-split-col">
          <div className="cc-section-banner-grey">
            <span>{t('cc_qualificationsBanner')}</span>
            <span className="cc-section-banner-text">更新：—</span>
          </div>
          <table className="cc-table">
            <thead>
              <tr>
                <th style={{ width: '120px' }}>{t('cc_colDate')}</th>
                <th>{t('cc_colNotes')}</th>
              </tr>
            </thead>
            <tbody>
              {qualificationsData.length > 0 ? qualificationsData.map((q, i) => (
                <tr key={i}>
                  <td className="cc-value">{q.date ? q.date.slice(0, 4) : ''}</td>
                  <td className="cc-value">{q.title}</td>
                </tr>
              )) : (
                <tr>
                  <td className="cc-value" colSpan={2} style={{ textAlign: 'center', color: '#999' }}>{t('cc_noQualifications')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="cc-split-col">
          <div className="cc-section-banner-grey">
            <span>{t('cc_friendsBanner')}</span>
            <span className="cc-section-banner-text">更新：—</span>
          </div>
          <table className="cc-table">
            <thead>
              <tr>
                <th>{t('cc_colFriendName')}</th>
                <th>{t('cc_department')}</th>
                <th>{t('cc_grade')}</th>
              </tr>
            </thead>
            <tbody>
              {friendsData.length > 0 ? friendsData.map((f, i) => (
                <tr key={i}>
                  <td className="cc-value">{f.name}</td>
                  <td className="cc-value">{f.department}</td>
                  <td className="cc-value">{f.grade}</td>
                </tr>
              )) : (
                <tr>
                  <td className="cc-value" colSpan={3} style={{ textAlign: 'center', color: '#999' }}>{t('cc_noFriends')}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cc-section-banner-blue">
        <span>{t('cc_scholarshipsBanner')}</span>
        <span className="cc-section-banner-text">更新：2025/05/08 hashimoto.yuki</span>
      </div>
      <table className="cc-table">
        <thead>
          <tr>
            <th>{isJa ? '異動' : 'Change'}</th>
            <th>{isJa ? '併用' : 'Comb.'}</th>
            <th>{t('cc_scholarshipsBanner')}</th>
            <th>{isJa ? '種別' : 'Type'}</th>
            <th>{isJa ? '区分' : 'Class'}</th>
            <th>{isJa ? '内訳' : 'Break.'}</th>
            <th>{isJa ? '奨学金№' : 'Scholarship No.'}</th>
            <th>{isJa ? '保証' : 'Guar.'}</th>
            <th>{isJa ? '採用' : 'Recruit'}</th>
            <th>{isJa ? '貸与' : 'Loan'}</th>
            <th>{isJa ? '金利' : 'Rate'}</th>
            <th>{isJa ? '貸与額' : 'Amount'}</th>
            <th>{isJa ? '開始' : 'Start'}</th>
            <th>{isJa ? '終了' : 'End'}</th>
            <th>{isJa ? '最終交付' : 'Final'}</th>
          </tr>
        </thead>
        <tbody>
          {processedScholarships.map((s, i) => (
            <tr key={i}>
              <td className="cc-value">{s.change || ''}</td>
              <td className="cc-value">{s.combined || ''}</td>
              <td className="cc-value">{s.name || s.scholarshipNo || ''}</td>
              <td className="cc-value">{s.type || ''}</td>
              <td className="cc-value">{s.classification || ''}</td>
              <td className="cc-value">{s.breakdown || ''}</td>
              <td className="cc-value">{s.no || s.scholarshipNo || ''}</td>
              <td className="cc-value">{s.guarantee || (isJa ? '給付' : 'Grant')}</td>
              <td className="cc-value">{s.recruitment || (isJa ? '年額' : 'Annual')}</td>
              <td className="cc-value">{s.loan || ''}</td>
              <td className="cc-value">{s.interest || ''}</td>
              <td className="cc-value">{s.amount || '200,000'}</td>
              <td className="cc-value">{s.start || ''}</td>
              <td className="cc-value">{s.end || ''}</td>
              <td className="cc-value">{s.final || ''}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cc-section-banner-grey">
        <span>{t('cc_healthCheckBanner')}</span>
        <span className="cc-section-banner-text">更新：2026/04/23 CSV取込 imai.issei</span>
      </div>
      <table className="cc-table">
        <thead>
          <tr>
            <th>{t('cc_colExamDate')}</th>
            <th>{t('cc_colHeight')}</th>
            <th>{t('cc_colWeight')}</th>
            <th>{t('cc_colHistory')}</th>
            <th>{t('cc_colCurrent')}</th>
          </tr>
        </thead>
        <tbody>
          {healthData.map((h, i) => (
            <tr key={i}>
              <td className="cc-value">{h.date}</td>
              <td className="cc-value">{h.height}</td>
              <td className="cc-value">{h.weight}</td>
              <td className="cc-value">{h.history}</td>
              <td className="cc-value">{h.current}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cc-section-banner-blue">
        <span>{t('cc_highSchoolBanner')}</span>
        <span className="cc-section-banner-text">更新：2025/04/11 bt_52_05_2</span>
      </div>
      <table className="cc-table" style={{ marginBottom: 0 }}>
        <tbody>
          <tr>
            <td className="cc-label" style={{ width: '120px' }}>{t('cc_highSchool')}</td>
            <td className="cc-value" style={{ width: '300px' }}>{f_hsName}</td>
            <td className="cc-label" style={{ width: '100px' }}>{t('cc_homeroomTeacher1')}</td>
            <td className="cc-value" style={{ width: '120px' }}>{f_hsT1}</td>
            <td className="cc-label" style={{ width: '100px' }}>{t('cc_homeroomTeacher2')}</td>
            <td className="cc-value" style={{ width: '120px' }}>{f_hsT2}</td>
          </tr>
          <tr>
            <td className="cc-label"></td>
            <td className="cc-value">{f_hsGrad}</td>
            <td className="cc-label">{t('cc_homeroomTeacher3')}</td>
            <td className="cc-value">{f_hsT3}</td>
            <td className="cc-label">{t('cc_closestTeacher')}</td>
            <td className="cc-value">{f_hsClose}</td>
          </tr>
        </tbody>
      </table>
      <table className="cc-table" style={{ borderTop: 'none' }}>
        <thead>
          <tr style={{ backgroundColor: '#f0f0f0' }}>
            <th>{t('cc_colClubType')}</th>
            <th>{t('cc_colScope')}</th>
            <th>{t('cc_colOrgName')}</th>
            <th>{t('cc_colPositionName')}</th>
          </tr>
        </thead>
        <tbody>
          {hsClubs.length > 0 ? hsClubs.map((c, i) => (
            <tr key={i}>
              <td className="cc-value">{c.type}</td>
              <td className="cc-value">{c.scope}</td>
              <td className="cc-value">{c.orgName}</td>
              <td className="cc-value">{c.position}</td>
            </tr>
          )) : (
            <tr>
              <td className="cc-value" colSpan={4} style={{ textAlign: 'center', color: '#999' }}>{t('cc_noHighSchoolActivities')}</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Maintain Academic Performance editing capability */}
      {/* <SectionCard title={t('cc_performanceTitle')} style={{ marginTop: 16 }}>
        <Form form={perfForm} layout="vertical">
          <Row gutter={16}>
            <Col span={4}>
              <Form.Item
                name="springCredits" label={t('cc_springCredits')}
                rules={[{ type: 'number', max: 999, message: t('cc_errInt3') }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} max={999} precision={0} />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item
                name="springGpa" label={t('cc_springGpa')}
                rules={[{ type: 'number', max: 9.999, message: t('cc_errGpa') }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} max={9.999} step={0.001} precision={3} />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item
                name="fallCredits" label={t('cc_fallCredits')}
                rules={[{ type: 'number', max: 999, message: t('cc_errInt3') }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} max={999} precision={0} />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item
                name="fallGpa" label={t('cc_fallGpa')}
                rules={[{ type: 'number', max: 9.999, message: t('cc_errGpa') }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} max={9.999} step={0.001} precision={3} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="placementResult" label={t('cc_placementResult')}
                rules={[{ max: 258, message: t('cc_errChars', { n: 258 }) }]}
              >
                <Input maxLength={258} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={20}>
              <Form.Item name="remarks" label={t('cc_remarks')} rules={[{ max: 208, message: t('cc_errChars', { n: 208 }) }]}>
                <Input.TextArea rows={2} maxLength={208} showCount />
              </Form.Item>
            </Col>
            <Col span={4} style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 24 }}>
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSavePerformance}>{t('save')}</Button>
            </Col>
          </Row>
        </Form>
      </SectionCard> */}

      {/* Counseling History Logging */}
      <div className="cc-section-banner-blue">
        <span>{t('cc_addNoteBanner')}</span>
      </div>
      <Form form={noteForm} onFinish={handleAddNote} layout="vertical">
        <table className="cc-table">
          <thead>
            <tr style={{ backgroundColor: '#e8e8e8' }}>
              <th style={{ width: '200px' }}>{t('cc_colDate')}</th>
              <th style={{ width: '200px' }}>{t('cc_colHandler')}</th>
              <th>{t('cc_colNotes')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="cc-input-cell">
                <Form.Item name="receiptDate" style={{ marginBottom: 0 }}>
                  <DatePicker style={{ width: '100%' }} format="YYYY/MM/DD" />
                </Form.Item>
              </td>
              <td className="cc-input-cell">
                <Form.Item
                  name="handler"
                  rules={[{ required: true, message: t('cc_handlerRequired') }]}
                  style={{ marginBottom: 0 }}
                >
                  <Select style={{ width: '100%' }}>
                    {R24_HANDLER_MASTER.map((h) => (<Select.Option key={h} value={h}>{h}</Select.Option>))}
                  </Select>
                </Form.Item>
              </td>
              <td className="cc-input-cell">
                <Form.Item name="notes" style={{ marginBottom: 0 }}>
                  <Input.TextArea rows={2} maxLength={2400} placeholder={t('cc_notesPlaceholder')} style={{ width: '100%' }} />
                </Form.Item>
              </td>
            </tr>
          </tbody>
        </table>
        <div style={{ textAlign: 'right', marginBottom: 16 }}>
          <Button type="primary" htmlType="submit" className="cc-btn-blue" style={{ width: '120px' }}>
            {t('cc_btnRegister')}
          </Button>
        </div>
      </Form>

      <div className="cc-section-banner-grey">
        <span>{t('cc_historyTitle')}</span>
      </div>
      <Table
        rowKey="autoNo"
        columns={historyColumns}
        dataSource={history}
        pagination={{ pageSize: 5 }}
        locale={{ emptyText: t('cc_noHistory') }}
      />
    </div>
  );
}
