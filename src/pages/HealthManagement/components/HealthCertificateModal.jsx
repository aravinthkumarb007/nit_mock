import React from 'react';
import { Modal, Button, Row, Col, Typography } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { confirmPrint } from '../../../utils/confirm';
import {
  resolveDepartmentName,
  computeExamFiscalYear,
  r09VisionPrecision,
  r09HearingDelimiter,
  r09ChestXrayAbnormalLabel,
} from '../healthLogic';

const { Title } = Typography;

// R09_Cognos_設計書_健康診断証明書 — Health Certificate print. Drill-through
// target from the Ledger's own button; prompt page always shown even via
// drill-through ("プロンプトページを常時表示"). Confirmed to have NO
// certificate-serial-number / issuance-log mechanism anywhere in the source
// (exhaustive search — zero hits), unlike a similar certificate elsewhere
// in this app (Student Info's R242). As of v1.6/H-C-00205 the Gender field
// was deliberately removed from the printed layout — intentionally NOT
// rendered below, not an oversight. Blood-pressure row deliberately omits a
// "Systolic/Diastolic" qualifier — see businessRules/healthManagement.js,
// 'health-history' screen, for why (label-inversion flag, unresolved in
// the source, printed externally).
export default function HealthCertificateModal({ open, onClose, student, healthRecord }) {
  if (!student) return null;
  const examFiscalYear = computeExamFiscalYear(healthRecord?.inspectionDate);
  const visionPrecision = r09VisionPrecision(examFiscalYear);
  const hearingDelim = r09HearingDelimiter(examFiscalYear);
  const xrayAbnormalLabel = r09ChestXrayAbnormalLabel(examFiscalYear);
  const deptName = resolveDepartmentName(student);

  const fmtVision = (v) => {
    const n = parseFloat(v);
    if (Number.isNaN(n)) return v || '';
    if (n <= 0.1) return '0.1 or below (0.1以下)';
    return n.toFixed(visionPrecision);
  };

  return (
    <Modal
      title="Health Examination Certificate Preview (健康診断証明書 R09)"
      open={open}
      onCancel={onClose}
      width={800}
      footer={[
        <Button key="close" onClick={onClose}>Close</Button>,
        <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => confirmPrint({ detail: 'Print / save the health examination certificate as PDF now?', onOk: () => window.print() })}>
          Print / Save PDF
        </Button>,
      ]}
    >
      <div className="print-area" style={{ padding: '30px 40px', border: '3px double #333', background: '#fff', color: '#000', fontFamily: '"Times New Roman", "MS Mincho", serif' }}>
        <div style={{ textAlign: 'center', marginBottom: 25 }}>
          <Title level={3} style={{ fontFamily: '"MS Mincho", serif', fontWeight: 'bold', margin: 0, letterSpacing: 4 }}>健康診断証明書</Title>
          <div style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginTop: 4 }}>Health Examination Certificate</div>
        </div>

        <div style={{ borderBottom: '1px solid #333', paddingBottom: 15, marginBottom: 20 }}>
          <Row gutter={16} style={{ marginBottom: 8, fontSize: 13 }}>
            <Col span={12}><strong>学籍番号 (Student ID):</strong> <span style={{ textDecoration: 'underline', paddingLeft: 8 }}>{student.id}</span></Col>
            <Col span={12}><strong>学年 (Grade):</strong> <span style={{ textDecoration: 'underline', paddingLeft: 8 }}>{student.grade}年</span></Col>
          </Row>
          <Row gutter={16} style={{ marginBottom: 8, fontSize: 13 }}>
            <Col span={12}><strong>氏名 (Name):</strong> <span style={{ textDecoration: 'underline', paddingLeft: 8, fontWeight: 'bold' }}>{student.lastName} {student.firstName}</span></Col>
            <Col span={12}><strong>学科 (Department):</strong> <span style={{ textDecoration: 'underline', paddingLeft: 8 }}>{deptName}</span></Col>
          </Row>
          <Row gutter={16} style={{ fontSize: 13 }}>
            <Col span={12}><strong>生年月日 (Birthdate):</strong> <span style={{ textDecoration: 'underline', paddingLeft: 8 }}>{student.birthDate}</span></Col>
            <Col span={12}>{/* Gender field intentionally omitted — removed from printed layout as of v1.6/H-C-00205 */}</Col>
          </Row>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginBottom: 25 }}>
          <thead>
            <tr style={{ background: '#f4f4f5' }}>
              <th style={{ border: '1px solid #333', padding: 8, textAlign: 'left' }}>検査項目 (Test Items)</th>
              <th style={{ border: '1px solid #333', padding: 8, textAlign: 'center', width: '30%' }}>検査結果 (Results)</th>
              <th style={{ border: '1px solid #333', padding: 8, textAlign: 'center', width: '20%' }}>判定 (Decision)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={cellStyle}>身長 (Height)</td>
              <td style={cellStyleCenter}>{healthRecord?.heightInit} cm</td>
              <td rowSpan={3} style={{ ...cellStyleCenter, fontWeight: 'bold' }}>{healthRecord?.physicalResult}</td>
            </tr>
            <tr><td style={cellStyle}>体重 (Weight)</td><td style={cellStyleCenter}>{healthRecord?.weightInit} kg</td></tr>
            <tr><td style={cellStyle}>腹囲 (Waist)</td><td style={cellStyleCenter}>{healthRecord?.waistInit} cm</td></tr>
            <tr>
              <td style={cellStyle}>視力 (Vision)</td>
              <td style={cellStyleCenter}>右: {fmtVision(healthRecord?.visionRight)} / 左: {fmtVision(healthRecord?.visionLeft)}</td>
              <td style={{ ...cellStyleCenter, fontWeight: 'bold' }}>{healthRecord?.visionResult}</td>
            </tr>
            <tr>
              <td style={cellStyle}>聴力 (Hearing)</td>
              <td style={cellStyleCenter}>1000Hz{hearingDelim}4000Hz: {healthRecord?.hearingRight1000Init}{hearingDelim}{healthRecord?.hearingRight4000Init}</td>
              <td style={{ ...cellStyleCenter, fontWeight: 'bold' }}>{healthRecord?.hearingResult}</td>
            </tr>
            <tr>
              <td style={cellStyle}>尿検査 (Urinalysis)</td>
              <td style={cellStyleCenter}>蛋白: {healthRecord?.urineProteinSignInit} / 糖: {healthRecord?.urineSugarSignInit}</td>
              <td style={{ ...cellStyleCenter, fontWeight: 'bold' }}>{healthRecord?.urineResult}</td>
            </tr>
            <tr>
              <td style={cellStyle}>血圧 (Blood Pressure)</td>
              <td style={cellStyleCenter}>{healthRecord?.bpSystolicInit}/{healthRecord?.bpDiastolicInit} mmHg</td>
              <td style={{ ...cellStyleCenter, fontWeight: 'bold' }}>{healthRecord?.bpResult}</td>
            </tr>
            <tr>
              <td style={cellStyle}>胸部X線検査 (Chest X-Ray)</td>
              <td style={cellStyleCenter}>{healthRecord?.chestNotes}{healthRecord?.chestResult && ['D', 'D1', 'E'].includes(healthRecord.chestResult) ? ` (${xrayAbnormalLabel})` : ''}</td>
              <td style={{ ...cellStyleCenter, fontWeight: 'bold' }}>{healthRecord?.chestResult}</td>
            </tr>
            <tr>
              <td style={cellStyle}>心電図 (ECG)</td>
              <td style={cellStyleCenter}>{healthRecord?.ecgNotes}</td>
              <td style={{ ...cellStyleCenter, fontWeight: 'bold' }}>{healthRecord?.ecgResult}</td>
            </tr>
          </tbody>
        </table>

        <div style={{ marginTop: 15, fontSize: 13 }}>
          <strong>総合所見 (Overall Findings):</strong>
          <div style={{ border: '1px solid #333', minHeight: 60, padding: 8, marginTop: 4, background: '#fafafa' }}>
            {healthRecord?.remarks || '特記すべき異常なし (No significant abnormalities detected.)'}
          </div>
        </div>

        <div style={{ marginTop: 35, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 13 }}>
          <div>
            <strong>証明書発行日 (Date of Issue):</strong> {new Date().toLocaleDateString('en-CA')}
          </div>
          <div style={{ textAlign: 'right', borderTop: '1px solid #333', paddingTop: 6, width: '45%' }}>
            <div style={{ fontSize: 14, fontWeight: 'bold' }}>日本工業大学 保健管理センター長</div>
            <div style={{ fontSize: 11, fontStyle: 'italic', color: '#555' }}>Industrial Physician (産業医) — name placeholder; see businessRules/healthManagement.js for the source-doc name inconsistency (3 different names across revisions)</div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

const cellStyle = { border: '1px solid #333', padding: 8 };
const cellStyleCenter = { ...cellStyle, textAlign: 'center' };
