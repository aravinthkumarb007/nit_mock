import React from 'react';
import { Modal, Button, Row, Col, Typography } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { confirmPrint } from '../../../utils/confirm';
import { resolveDepartmentName, resolveR07Template, isOverseasPrefecture } from '../healthLogic';

const { Title } = Typography;

// R07_Cognos_設計書_健康診断結果通知書 — Health Results Notification print.
// 4 page templates, selected per-record (see healthLogic.resolveR07Template):
//   cohabiting       — student + guarantor share an address, 2 addressees
//   apart_student     — addresses differ, addressed to student only
//   apart_guarantor    — addresses differ, addressed to guarantor only (mailed separately)
//   research          — student classification code = 5; NO blood-test items at all
// Prefecture-code exclusion (>=98, overseas) applies to direct/bulk print
// runs only — SKIPPED here because this is always reached via single-
// student drill-through from the Ledger's own button (PRM_ドリルスルー='1').
export default function HealthResultsNotificationModal({ open, onClose, student, healthRecord }) {
  if (!student) return null;
  const template = resolveR07Template(student);
  const deptName = resolveDepartmentName(student);
  const overseasExcludedNote = isOverseasPrefecture(student?.address?.prefectureCd)
    ? 'Note: this record would be excluded from a bulk/direct print run (overseas address), but drill-through single-student printing always bypasses that exclusion.'
    : null;

  const templateLabel = {
    cohabiting: 'Cohabiting (同居) — addressed to student + guarantor',
    apart_student: 'Living Apart – Student copy (別居_本人)',
    apart_guarantor: 'Living Apart – Guarantor copy (別居_保証人, mailed separately)',
    research: 'Research Student (研究生) — no blood-test items',
  }[template];

  return (
    <Modal
      title="Health Results Notification Preview (健康診断結果通知書 R07)"
      open={open}
      onCancel={onClose}
      width={800}
      footer={[
        <Button key="close" onClick={onClose}>Close</Button>,
        <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => confirmPrint({ detail: 'Print the health results notification now?', onOk: () => window.print() })}>
          Print / Save PDF
        </Button>,
      ]}
    >
      <div style={{ padding: '24px 32px', border: '3px double #333', background: '#fff', color: '#000', fontFamily: '"Times New Roman", "MS Mincho", serif' }}>
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <Title level={4} style={{ margin: 0 }}>健康診断結果通知書</Title>
          <div style={{ fontSize: 12 }}>Health Examination Results Notification</div>
          <Tag_ template={templateLabel} />
        </div>

        {overseasExcludedNote && (
          <div style={{ fontSize: 11, color: '#d46b08', marginBottom: 12, background: '#fffbe6', padding: 6, border: '1px solid #ffe58f' }}>{overseasExcludedNote}</div>
        )}

        <Row gutter={16} style={{ marginBottom: 12, fontSize: 13 }}>
          <Col span={12}><strong>Student ID (学籍番号):</strong> {student.id}</Col>
          <Col span={12}><strong>Name (氏名):</strong> {student.lastName} {student.firstName}</Col>
        </Row>
        <Row gutter={16} style={{ marginBottom: 12, fontSize: 13 }}>
          <Col span={12}><strong>Department (学科):</strong> {deptName}</Col>
          <Col span={12}><strong>Grade (学年):</strong> {student.grade}年</Col>
        </Row>

        {template === 'apart_guarantor' && (
          <div style={{ fontSize: 12, marginBottom: 12, color: '#555' }}>Addressed to: {student.guarantor?.lastName} {student.guarantor?.firstName} (Guarantor)</div>
        )}
        {(template === 'cohabiting' || template === 'apart_student') && (
          <div style={{ fontSize: 12, marginBottom: 12, color: '#555' }}>Addressed to: {student.lastName} {student.firstName}{template === 'cohabiting' ? ` and ${student.guarantor?.lastName || ''} ${student.guarantor?.firstName || ''} (Guarantor)` : ''}</div>
        )}

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: '#f4f4f5' }}>
              <th style={{ border: '1px solid #333', padding: 6 }}>Test Item (検査項目)</th>
              <th style={{ border: '1px solid #333', padding: 6 }}>Result (結果)</th>
              <th style={{ border: '1px solid #333', padding: 6 }}>Judgment (判定)</th>
            </tr>
          </thead>
          <tbody>
            <tr><td style={cellStyle}>Height / Weight / BMI (身長・体重・BMI)</td><td style={cellStyle}>{healthRecord?.heightInit} cm / {healthRecord?.weightInit} kg / {healthRecord?.bmiInit}</td><td style={cellStyle}>{healthRecord?.physicalResult}</td></tr>
            <tr><td style={cellStyle}>Vision (視力)</td><td style={cellStyle}>R {healthRecord?.visionRight} / L {healthRecord?.visionLeft}</td><td style={cellStyle}>{healthRecord?.visionResult}</td></tr>
            <tr><td style={cellStyle}>Hearing (聴覚)</td><td style={cellStyle}>—</td><td style={cellStyle}>{healthRecord?.hearingResult}</td></tr>
            <tr><td style={cellStyle}>Urinalysis (尿検査)</td><td style={cellStyle}>Protein {healthRecord?.urineProteinSignInit} / Sugar {healthRecord?.urineSugarSignInit}</td><td style={cellStyle}>{healthRecord?.urineResult}</td></tr>
            <tr><td style={cellStyle}>Blood Pressure (血圧)</td><td style={cellStyle}>{healthRecord?.bpSystolicInit}/{healthRecord?.bpDiastolicInit} mmHg</td><td style={cellStyle}>{healthRecord?.bpResult}</td></tr>
            <tr><td style={cellStyle}>Chest X-Ray (胸部X線)</td><td style={cellStyle}>{healthRecord?.chestNotes}</td><td style={cellStyle}>{healthRecord?.chestResult}</td></tr>
            <tr><td style={cellStyle}>ECG (心電図)</td><td style={cellStyle}>{healthRecord?.ecgNotes}</td><td style={cellStyle}>{healthRecord?.ecgResult}</td></tr>
            {template !== 'research' && (
              <>
                <tr><td style={cellStyle}>LDL Cholesterol (LDLコレステロール)</td><td style={cellStyle}>{healthRecord?.ldl || '—'}</td><td style={cellStyle}>{healthRecord?.ldlJudgment || '—'}</td></tr>
                <tr><td style={cellStyle}>Triglycerides (中性脂肪)</td><td style={cellStyle}>{healthRecord?.tgPost || healthRecord?.tgFasting || '—'}</td><td style={cellStyle}>{healthRecord?.tgJudgment || '—'}</td></tr>
                <tr><td style={cellStyle}>GOT / GPT / γ-GTP</td><td style={cellStyle}>{healthRecord?.got || '—'} / {healthRecord?.gpt || '—'} / {healthRecord?.gtp || '—'}</td><td style={cellStyle}>{healthRecord?.liverJudgment || '—'}</td></tr>
              </>
            )}
            {template === 'research' && (
              <tr><td colSpan={3} style={{ ...cellStyle, textAlign: 'center', color: '#8c8c8c' }}>Blood-test items omitted for Research Student template (研究生のため血液検査項目省略)</td></tr>
            )}
          </tbody>
        </table>

        <div style={{ marginTop: 20, fontSize: 11, color: '#555' }}>
          Signed: 健康管理センター長 (Center Director) — 医師 (Physician)
        </div>
      </div>
    </Modal>
  );
}

function Tag_({ template }) {
  return <div style={{ fontSize: 10, color: '#8c8c8c', marginTop: 4 }}>[{template}]</div>;
}

const cellStyle = { border: '1px solid #333', padding: 6 };
