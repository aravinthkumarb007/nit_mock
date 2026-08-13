import React, { useState } from 'react';
import { Form, Input, Select, Button, Row, Col, Space, message } from 'antd';
import { SaveOutlined, ClearOutlined } from '@ant-design/icons';
import {
  mockDb,
  UNDERGRAD_EXAM_TYPE_MASTER,
  UNDERGRAD_EXAM_DEPT_MASTER,
  GRAD_EXAM_TYPE_MASTER,
  GRAD_EXAM_DEPT_MASTER,
  encodeExamNo,
} from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';

// R201 — B01 大学院生等 新規登録, drill-through D02: "- | - | - | ○" — the
// ONE destination that passes NO parameters at all (every other button
// passes the full current search criteria). Route: /candidates/new, always
// opened with a blank URL. §合格者調査票（新規） per the drill-through
// table's destination name — this mock builds a single combined form
// (rather than the register/update/confirm 3-screen split R215 uses for
// enrollment history) since R201 gives no further screen breakdown for
// this destination beyond naming it.
export default function CandidatesNew() {
  const { t } = useLanguage();
  const [form] = Form.useForm();
  const [studentClassCd, setStudentClassCd] = useState(2);

  const isUndergrad = studentClassCd === 1;
  const examTypeOptions = isUndergrad ? UNDERGRAD_EXAM_TYPE_MASTER : GRAD_EXAM_TYPE_MASTER;
  const examDeptOptions = isUndergrad ? UNDERGRAD_EXAM_DEPT_MASTER : GRAD_EXAM_DEPT_MASTER;

  const handleSave = (values) => {
    confirmSave({
      t,
      onOk: () => {
        const examNo = encodeExamNo({
          studentClassCd,
          examTypeCd: values.examTypeCd,
          examDeptCd: values.examDeptCd,
          // A real sequence-number allocator would need to know the highest
          // existing seq for this (studentClassCd, examTypeCd, examDeptCd)
          // combination — not modeled here since R201 never describes the
          // numbering AUTHORITY, only the numbering SCHEME (【別紙】受験番号
          // 採番ロジック covers digit layout, not who assigns the sequence).
          seq: Math.floor(Math.random() * 900) + 1,
        });
        mockDb.saveCandidate({
          examNo,
          year: values.year,
          term: values.term,
          studentClassCd,
          examTypeCd: values.examTypeCd,
          examDeptCd: values.examDeptCd,
          departmentCd: examDeptOptions.find(o => o.code === values.examDeptCd)?.departmentCd || null,
          lastName: values.lastName,
          firstName: values.firstName,
          lastNameKana: values.lastNameKana,
          firstNameKana: values.firstNameKana,
          processingCategory: '',
          dataProcessing: '',
          declineFlag: '0',
          surveyCompleted: false,
          status: 'Passed',
          guarantor: null,
        });
        message.success(t('cand_newRegistrationSuccess', { examNo }));
        form.resetFields();
      },
    });
  };

  return (
    <div>
      <PageHeader title={t('cand_btnNewRegistration')} subtitle={t('cand_newSubtitle')} />

      <SectionCard>
        <Form form={form} layout="vertical" onFinish={handleSave} initialValues={{ studentClassCd: 2, term: '4月' }}>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="year" label={t('cand_year')} rules={[{ required: true }]}>
                <Input placeholder="2026" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="term" label={t('cand_term')} rules={[{ required: true }]}>
                <Select>
                  <Select.Option value="4月">4月</Select.Option>
                  <Select.Option value="10月">10月</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="studentClassCd" label={t('cand_studentClass')} rules={[{ required: true }]}>
                <Select value={studentClassCd} onChange={setStudentClassCd}>
                  <Select.Option value={1}>1 {t('sch_undergraduate')}</Select.Option>
                  <Select.Option value={2}>2 {t('sch_graduate')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="examTypeCd" label={isUndergrad ? t('cand_examTypeUndergrad') : t('cand_examTypeGrad')} rules={[{ required: true }]}>
                <Select placeholder={t('cand_selectPlaceholder')}>
                  {examTypeOptions.map(o => <Select.Option key={o.code} value={o.code}>{o.code} {o.label}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="examDeptCd" label={isUndergrad ? t('cand_examDeptUndergrad') : t('cand_examDeptGrad')} rules={[{ required: true }]}>
                <Select placeholder={t('cand_selectPlaceholder')}>
                  {examDeptOptions.map(o => <Select.Option key={o.code} value={o.code}>{o.code} {o.label}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="lastName" label={t('cand_lastNameKanji')} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="firstName" label={t('cand_firstNameKanji')} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="lastNameKana" label={t('cand_lastNameKana')} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="firstNameKana" label={t('cand_firstNameKana')} rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row justify="end">
            <Space>
              <Button icon={<ClearOutlined />} onClick={() => form.resetFields()}>{t('reset')}</Button>
              <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>{t('save')}</Button>
            </Space>
          </Row>
        </Form>
      </SectionCard>
    </div>
  );
}
