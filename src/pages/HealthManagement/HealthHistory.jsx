import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Space, Typography, Row, Col, message, Descriptions, Alert } from 'antd';
import { SearchOutlined, ClearOutlined } from '@ant-design/icons';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import SectionCard from './components/SectionCard';
import HistoryTable from './components/HistoryTable';
import { space } from './components/tokens';
import { resolveDepartmentName, computeBmi, isAbnormalGrade, computeExamFiscalYear, isPostVendorChange } from './healthLogic';

const { Title, Paragraph, Text } = Typography;

// R04_Cognos_設計書_健康診断履歴 (Health Checkup History). Per
// businessRules/healthManagement.js's health-ledger screen notes, R04's own
// ドリルスルー定義/ボタン項目 tables are effectively empty in the source —
// strongly suggesting the SPEC's intent is for this to be a same-page tab
// inside the Ledger (HealthLedger.jsx now has its own "Health Checkup
// History (健診履歴 R04)" tab implementing exactly this). This standalone
// screen is kept working (moduleNav.js still routes /health/history here)
// as a secondary, search-by-ID entry point into the SAME 4 sub-lists, using
// the same shared healthLogic helpers as the Ledger's inline tab — not a
// second, drifted implementation of the same rules.
export default function HealthHistory() {
  const { t } = useLanguage();
  const [studentIdInput, setStudentIdInput] = useState('20261001');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [healthRecord, setHealthRecord] = useState(null);

  const loadStudentHistory = (studentId) => {
    const student = mockDb.getStudents().find((s) => s.id === studentId);
    if (!student) {
      message.error('Student ID not found. (学籍番号が見つかりません。)');
      setSelectedStudent(null);
      setHealthRecord(null);
      return;
    }
    const hr = mockDb.getHealthRecords().find((h) => h.studentId === student.id) || {};
    setSelectedStudent(student);
    setHealthRecord(hr);
  };

  useEffect(() => {
    loadStudentHistory('20261001');
  }, []);

  const handleSearch = () => {
    loadStudentHistory(studentIdInput);
  };

  const getMedicalHistoryRows = () => {
    if (!selectedStudent || !healthRecord) return [];
    return [
      { key: '2026', date: '2026/03', anamnesis: healthRecord.anamnesis || '', symptoms: healthRecord.presentSymptoms || '' },
      { key: '2025', date: '2025/03', anamnesis: '', symptoms: '' },
      { key: '2024', date: '2024/03', anamnesis: '', symptoms: '' },
    ];
  };

  const getHearingHistoryRows = () => {
    if (!selectedStudent || !healthRecord) return [];
    return [
      {
        key: '2026', date: '2026/03',
        hearing: healthRecord.hearingResult === 'A' ? '異常無し' : '所見あり',
        right: healthRecord.hearingRight1000Init === '正常' ? '無' : '有',
        left: healthRecord.hearingLeft1000Init === '正常' ? '無' : '有',
        xray: healthRecord.chestResult === 'A' ? '異常なし' : '所見あり',
        ecg: healthRecord.ecgResult === 'A' ? '異常なし' : '所見あり',
        internal: healthRecord.internalResult === 'A' ? '異常なし' : '所見あり',
      },
      { key: '2025', date: '2025/03', hearing: '異常無し', right: '無', left: '無', xray: '異常なし', ecg: '異常なし', internal: '異常なし' },
      { key: '2024', date: '2024/03', hearing: '異常無し', right: '無', left: '無', xray: '異常なし', ecg: '異常なし', internal: '異常なし' },
    ];
  };

  const getBodyHistoryRows = () => {
    if (!selectedStudent || !healthRecord) return [];
    const heightVal = parseFloat(healthRecord.heightInit ?? healthRecord.height ?? 160.8);
    const weightVal = parseFloat(healthRecord.weightInit ?? healthRecord.weight ?? 75.1);
    const waistVal = parseFloat(healthRecord.waistInit ?? 92.1);
    return [
      { key: '2026', date: '2026/03', height: heightVal.toFixed(1), weight: weightVal.toFixed(1), bmi: computeBmi(heightVal, weightVal), waist: waistVal.toFixed(1), visionRight: healthRecord.visionRight || '', visionLeft: healthRecord.visionLeft || '', correctedRight: healthRecord.correctedRight || '0.9', correctedLeft: healthRecord.correctedLeft || '1.2' },
      { key: '2025', date: '2025/03', height: (heightVal - 1.2).toFixed(1), weight: (weightVal - 2.5).toFixed(1), bmi: computeBmi(heightVal - 1.2, weightVal - 2.5), waist: (waistVal - 1.5).toFixed(1), visionRight: '1.2', visionLeft: '1.2', correctedRight: '0.9', correctedLeft: '1.2' },
      { key: '2024', date: '2024/03', height: (heightVal - 2.8).toFixed(1), weight: (weightVal - 5.0).toFixed(1), bmi: computeBmi(heightVal - 2.8, weightVal - 5.0), waist: (waistVal - 3.0).toFixed(1), visionRight: '1.5', visionLeft: '1.2', correctedRight: '0.9', correctedLeft: '1.2' },
    ];
  };

  // R04 red-flag rules (see businessRules/healthManagement.js, health-history
  // screenBehavior): LDL/TG/GOT/GPT flag on judgment="D"; γ-GTP is
  // sex-conditional; urine protein/sugar/urobilin/occult and BP
  // systolic/diastolic each share ONE judgment column across several
  // displayed fields, and abnormal-flag thresholds widen to D/D1/D2/E from
  // FY2023 onward (isAbnormalGrade below already encodes that).
  const getBloodHistoryRows = () => {
    if (!selectedStudent || !healthRecord) return [];
    const examFY = computeExamFiscalYear(healthRecord.inspectionDate || healthRecord.date);
    const postVendor = isPostVendorChange(examFY);
    const gtpJudgment = selectedStudent.genderCd === '2' ? healthRecord.gtpJudgmentF : healthRecord.gtpJudgmentM;
    return [
      {
        key: '2026', date: '2026/03',
        ldl: postVendor ? '' : healthRecord.ldl, ldlJudgment: healthRecord.ldlJudgment,
        tgPost: postVendor ? '' : healthRecord.tgPost,
        tgFasting: postVendor ? '' : healthRecord.tgFasting,
        got: postVendor ? '' : healthRecord.got,
        gpt: postVendor ? '' : healthRecord.gpt,
        gtp: postVendor ? '' : healthRecord.gtp, gtpJudgment,
        protein: healthRecord.urineProteinSignInit || '-',
        sugar: healthRecord.urineSugarSignInit || '-',
        urobilin: healthRecord.urineUrobilinSignInit || '-',
        occult: healthRecord.urineOccultSignInit || '-',
        urineJudgment: healthRecord.urineResult,
        bpSystolic: healthRecord.bpSystolicInit,
        bpDiastolic: healthRecord.bpDiastolicInit,
        bpJudgment: healthRecord.bpResult,
      },
      { key: '2025', date: '2025/03', ldl: '', tgPost: '', tgFasting: '', got: '', gpt: '', gtp: '', protein: '-', sugar: '-', urobilin: '-', occult: '-', bpSystolic: '120', bpDiastolic: '76' },
      { key: '2024', date: '2024/03', ldl: '', tgPost: '', tgFasting: '', got: '', gpt: '', gtp: '', protein: '-', sugar: '-', urobilin: '-', occult: '-', bpSystolic: '118', bpDiastolic: '74' },
    ];
  };

  const flagStyle = { color: '#c0392b', fontWeight: 'bold' };

  const medicalColumns = [
    { title: 'Date (検査年月)', dataIndex: 'date', key: 'date', width: '20%' },
    { title: 'Past Illnesses (既往症)', dataIndex: 'anamnesis', key: 'anamnesis' },
    { title: 'Current Symptoms (現症)', dataIndex: 'symptoms', key: 'symptoms' },
  ];

  const hearingColumns = [
    { title: 'Date (検査年月)', dataIndex: 'date', key: 'date' },
    { title: 'Hearing (聴覚)', dataIndex: 'hearing', key: 'hearing' },
    { title: 'Right (聴覚右)', dataIndex: 'right', key: 'right' },
    { title: 'Left (聴覚左)', dataIndex: 'left', key: 'left' },
    { title: 'Chest X-Ray (間接X線)', dataIndex: 'xray', key: 'xray' },
    { title: 'ECG (心電図)', dataIndex: 'ecg', key: 'ecg' },
    { title: 'Internal Medicine (内科所見)', dataIndex: 'internal', key: 'internal' },
  ];

  const bodyColumns = [
    { title: 'Date (検査年月)', dataIndex: 'date', key: 'date' },
    { title: 'Height (身長)', dataIndex: 'height', key: 'height', render: (val) => `${val} cm` },
    { title: 'Weight (体重)', dataIndex: 'weight', key: 'weight', render: (val) => `${val} kg` },
    { title: 'BMI', dataIndex: 'bmi', key: 'bmi' },
    { title: 'Waist (腹囲)', dataIndex: 'waist', key: 'waist', render: (val) => `${val} cm` },
    { title: 'Unaided R/L (裸眼右/左)', key: 'vision', render: (_, r) => `${r.visionRight || '-'}/${r.visionLeft || '-'}` },
    { title: 'Corrected R/L (矯正右/左)', key: 'corrected', render: (_, r) => `${r.correctedRight || '-'}/${r.correctedLeft || '-'}` },
  ];

  const bloodColumns = [
    { title: 'Date (検査年月)', dataIndex: 'date', key: 'date' },
    { title: 'LDL (ｺﾚｽﾃﾛｰﾙ)', dataIndex: 'ldl', key: 'ldl', render: (v, r) => <span style={isAbnormalGrade(r.ldlJudgment) ? flagStyle : undefined}>{v || '-'}</span> },
    { title: 'TG Post/Fast (中性脂肪)', key: 'tg', render: (_, r) => `${r.tgPost || '-'}/${r.tgFasting || '-'}` },
    { title: 'GOT/GPT/γ-GTP', key: 'liver', render: (_, r) => <span style={isAbnormalGrade(r.gtpJudgment) ? flagStyle : undefined}>{`${r.got || '-'}/${r.gpt || '-'}/${r.gtp || '-'}`}</span> },
    { title: 'Protein/Sugar (蛋白/糖)', key: 'urine', render: (_, r) => <span style={isAbnormalGrade(r.urineJudgment) ? flagStyle : undefined}>{`${r.protein || '-'}/${r.sugar || '-'}`}</span> },
    { title: 'Urobilin/Occult (ｳﾛﾋﾞﾘ/潜血)', key: 'urineSigns', render: (_, r) => <span style={isAbnormalGrade(r.urineJudgment) ? flagStyle : undefined}>{`${r.urobilin || '-'}/${r.occult || '-'}`}</span> },
    // R09's own field table labels these in reverse of convention — see
    // businessRules/healthManagement.js, 'health-history' screen fieldRules.
    // Kept as plain "Upper/Lower" here (no Systolic/Diastolic qualifier)
    // for the same reason the R09 certificate print omits one.
    { title: 'BP Upper (血圧上)', dataIndex: 'bpSystolic', key: 'bpSystolic', render: (text, r) => <Text type={isAbnormalGrade(r.bpJudgment) ? 'danger' : undefined}>{text}</Text> },
    { title: 'BP Lower (血圧下)', dataIndex: 'bpDiastolic', key: 'bpDiastolic', render: (text, r) => <Text type={isAbnormalGrade(r.bpJudgment) ? 'danger' : undefined}>{text}</Text> },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <Title level={2}>Health Checkup History (R04)</Title>
        <Paragraph>
          Access and trace historical records of students' physical examinations, clinical diagnostics, and vital measurements.
        </Paragraph>
        <Alert
          type="info"
          showIcon
          message="This same data is also available as a tab on the Health Ledger detail screen (学生健康管理 &gt; 健診履歴 R04) — R04's own drill-through definition is empty in the source spec, suggesting it's meant as an inline view rather than a standalone destination. This screen remains available as a direct search-by-ID entry point."
          style={{ marginBottom: 16 }}
        />
      </div>

      <SectionCard title="Student Lookup">
        <Row gutter={16} align="middle">
          <Col xs={24} md={8}>
            <Form.Item label="Student ID (学籍番号)" style={{ margin: 0 }}>
              <Input placeholder="e.g. 20261001" value={studentIdInput} onChange={(e) => setStudentIdInput(e.target.value)} onPressEnter={handleSearch} />
            </Form.Item>
          </Col>
          <Col xs={24} md={16}>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>{t('search')}</Button>
              <Button icon={<ClearOutlined />} onClick={() => { setStudentIdInput(''); setSelectedStudent(null); setHealthRecord(null); }}>{t('reset')}</Button>
            </Space>
          </Col>
        </Row>
      </SectionCard>

      {selectedStudent && healthRecord && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: space.lg }}>
          <SectionCard title="Student Profile Summary" noMargin>
            <Descriptions bordered size="small" column={4}>
              <Descriptions.Item label="Student ID">{selectedStudent.id}</Descriptions.Item>
              <Descriptions.Item label="Name">{selectedStudent.lastName} {selectedStudent.firstName}</Descriptions.Item>
              <Descriptions.Item label="Grade">{selectedStudent.grade}年</Descriptions.Item>
              <Descriptions.Item label="Gender">{selectedStudent.genderCd === '1' ? '男性 (Male)' : '女性 (Female)'}</Descriptions.Item>
              <Descriptions.Item label="Birthdate" span={2}>{selectedStudent.birthDate}</Descriptions.Item>
              <Descriptions.Item label="Department" span={2}>{resolveDepartmentName(selectedStudent)}</Descriptions.Item>
            </Descriptions>
          </SectionCard>

          <HistoryTable title="Medical History & Anamnesis (既往歴等)" dataSource={getMedicalHistoryRows()} columns={medicalColumns} style={{ marginBottom: 0 }} />
          <HistoryTable title="Hearing & Diagnostic Results (聴覚等)" dataSource={getHearingHistoryRows()} columns={hearingColumns} scroll={{ x: 'max-content' }} style={{ marginBottom: 0 }} />
          <HistoryTable title="Physical Measurements (体格等)" dataSource={getBodyHistoryRows()} columns={bodyColumns} scroll={{ x: 'max-content' }} style={{ marginBottom: 0 }} />
          <HistoryTable title="Blood Chemistry & Vital Measurements (血液検査・尿・血圧等)" dataSource={getBloodHistoryRows()} columns={bloodColumns} scroll={{ x: 'max-content' }} style={{ marginBottom: 0 }} />
        </div>
      )}
    </div>
  );
}
