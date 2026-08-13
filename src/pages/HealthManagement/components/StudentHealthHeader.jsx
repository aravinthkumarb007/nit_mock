import React from 'react';
import { Row, Col, Typography, Tag } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { colors, space, radius } from './tokens';
import { resolveDepartmentName } from '../healthLogic';

const { Text } = Typography;

// R02～R09_Cognos_設計書_学生健康管理ヘッダー共通 — the ONE shared header
// component used identically by the Ledger (R02) and all 4 print
// specs (R07/R08/R09) plus the inline Health Checkup History tab (R04).
// Per the workbook's own R01-R09 field table this is exactly 9 read-only
// display fields + a student photo:
//   R01 学籍番号 (Student ID)      R02 氏名 (Name, kanji)
//   R03 氏名・カナ (Name, kana)     R04 生年月日 (Birthdate, format yyyy/mm/dd
//                                    — the ONLY field with an explicit format)
//   R05 国籍名 (Nationality)       R06 学生分類 (Student classification)
//   R07 学科 (Department)          R08 学年 (Grade, concatenated with "年")
//   R09 性別 (Gender)
//
// Photo path convention: ../Reportimages/students/{学籍番号}.jpg — no
// missing-photo fallback/placeholder behavior is documented anywhere in the
// source, so the icon-avatar fallback below is this app's own choice, not a
// spec-driven one.
//
// IMPORTANT — flagged in businessRules/healthManagement.js, not silently
// assumed: this header spec does NOT document any allergy/medical-alert
// warning indicator, badge, or color flag. The only flag-like field in the
// whole spec (別居フラグ, cohabitation/separate-residence) is used ONLY as a
// silent drill-through parameter to child reports — never rendered here.
export default function StudentHealthHeader({ student, style }) {
  if (!student) return null;
  const genderLabel = student.genderCd === '1' ? 'Male (男性)' : student.genderCd === '2' ? 'Female (女性)' : student.genderCd || '';
  const deptName = resolveDepartmentName(student);

  return (
    <div
      style={{
        background: 'var(--color-hover)',
        border: '1px solid var(--color-border)',
        borderLeft: `4px solid ${colors.primary}`,
        borderRadius: radius.md,
        padding: space.lg,
        marginBottom: space.md,
        ...style,
      }}
    >
      <Row gutter={16} align="middle">
        <Col span={19}>
          <Row gutter={[16, 12]}>
            <Col span={8}>
              <Text type="secondary">Student ID (学籍番号):</Text> <Text strong>{student.id}</Text>
            </Col>
            <Col span={8}>
              <Text type="secondary">Name (氏名):</Text> <Text strong>{student.lastName} {student.firstName}</Text>
            </Col>
            <Col span={8}>
              <Text type="secondary">Name Kana (氏名・カナ):</Text> <Text>{student.lastNameKana} {student.firstNameKana}</Text>
            </Col>
            <Col span={8}>
              <Text type="secondary">Birthdate (生年月日):</Text> <Text>{student.birthDate}</Text>
            </Col>
            <Col span={8}>
              <Text type="secondary">Nationality (国籍名):</Text> <Text>{student.nationality || 'Japan (日本)'}</Text>
            </Col>
            <Col span={8}>
              <Text type="secondary">Student Class (学生分類):</Text> <Text>{student.studentClassCd}</Text>
            </Col>
            <Col span={8}>
              <Text type="secondary">Department (学科):</Text> <Text strong>{deptName}</Text>
            </Col>
            <Col span={8}>
              <Text type="secondary">Grade (学年):</Text> <Text>{student.grade}年</Text>
            </Col>
            <Col span={8}>
              <Text type="secondary">Gender (性別):</Text> <Text>{genderLabel}</Text>
            </Col>
          </Row>
        </Col>
        <Col span={5} style={{ textAlign: 'center' }}>
          {/* Photo path per spec: ../Reportimages/students/{学籍番号}.jpg —
              this mock has no such asset directory, so it always falls back
              to the icon avatar. No missing-photo behavior is documented in
              the source; this fallback is this app's own choice. */}
          <div
            style={{
              width: 100,
              height: 120,
              background: '#e6f7ff',
              border: '1px solid #d9d9d9',
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
              flexDirection: 'column',
            }}
          >
            <UserOutlined style={{ fontSize: 40, color: 'var(--color-primary)' }} />
            <div style={{ fontSize: 10, color: '#8c8c8c', marginTop: 4 }}>Photo (顔写真)</div>
          </div>
        </Col>
      </Row>
    </div>
  );
}
