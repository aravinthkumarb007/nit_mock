import React from 'react';
import { Modal, Button, Row, Col, Typography, Alert } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { confirmPrint } from '../../../utils/confirm';
import { resolveDepartmentName, isReexamEligible, buildReexamHeading } from '../healthLogic';

const { Title } = Typography;

// R08_Cognos_設計書_再検査のお知らせ — Re-examination Notice print. Terminal
// leaf destination (empty ドリルスルー定義/変数 tables — no further
// drill-throughs from here). Eligibility is a derived, non-stored flag: ANY
// of 9 first-round judged fields = "D". See healthLogic.isReexamEligible /
// buildReexamHeading for the exact 9-field OR-condition and the dynamic
// heading-text concatenation (v1.2/SG-00026, the authoritative revision for
// the ECG/X-ray trigger conditions specifically).
export default function ReexamNoticeModal({ open, onClose, student, judgments, findings }) {
  if (!student) return null;
  const eligible = isReexamEligible(judgments);
  const heading = buildReexamHeading(judgments, findings);
  const deptName = resolveDepartmentName(student);

  return (
    <Modal
      title="Re-examination Notice Preview (再検査のお知らせ R08)"
      open={open}
      onCancel={onClose}
      width={760}
      footer={[
        <Button key="close" onClick={onClose}>Close</Button>,
        <Button key="print" type="primary" icon={<PrinterOutlined />} disabled={!eligible} onClick={() => confirmPrint({ detail: 'Print the re-examination notice now?', onOk: () => window.print() })}>
          Print / Save PDF
        </Button>,
      ]}
    >
      {!eligible ? (
        <Alert
          type="info"
          showIcon
          message="Not eligible for a Re-examination Notice"
          description="None of the 9 judged first-round exam fields (LDL, triglycerides post-meal/fasting, GOT, GPT, γ-GTP male/female threshold, ECG, chest X-ray) currently carry grade &quot;D&quot; for this student, so R08's mandatory 再検査=1 filter would exclude this record."
        />
      ) : (
        <div style={{ padding: '24px 32px', border: '3px double #333', background: '#fff', color: '#000', fontFamily: '"Times New Roman", "MS Mincho", serif' }}>
          <div style={{ textAlign: 'center', marginBottom: 16 }}>
            <Title level={4} style={{ margin: 0 }}>再検査のお知らせ</Title>
            <div style={{ fontSize: 12 }}>Re-examination Notice</div>
          </div>

          <Row gutter={16} style={{ marginBottom: 12, fontSize: 13 }}>
            <Col span={12}><strong>Student ID (学籍番号):</strong> {student.id}</Col>
            <Col span={12}><strong>Name (氏名):</strong> {student.lastName} {student.firstName}</Col>
          </Row>
          <Row gutter={16} style={{ marginBottom: 16, fontSize: 13 }}>
            <Col span={12}><strong>Department (学科):</strong> {deptName}</Col>
            <Col span={12}><strong>Grade (学年):</strong> {student.grade}年</Col>
          </Row>

          <div style={{ background: '#fff1f0', border: '1px solid #ffa39e', padding: 10, marginBottom: 16, fontWeight: 'bold' }}>
            {heading || 'Re-examination required (再検査が必要です)'}
          </div>

          <div style={{ fontSize: 12, lineHeight: 1.8 }}>
            The following item(s) require follow-up examination based on your recent health checkup. Please arrange to see a physician at your earliest convenience and bring this notice with you.
          </div>

          <div style={{ marginTop: 24, fontSize: 11, color: '#555' }}>
            Health Management Center — internal extension 2371
          </div>
        </div>
      )}
    </Modal>
  );
}
