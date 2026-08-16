import React, { useState, useEffect, useCallback } from 'react';
import {
  Descriptions, Table, Form, Input, Select, DatePicker, InputNumber,
  Button, Space, Typography, message, Row, Col,
} from 'antd';
import { ArrowLeftOutlined, PrinterOutlined, SaveOutlined, PlusOutlined } from '@ant-design/icons';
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

// R24 (学修支援対応票): the Consultation Card. Displays the FULL student
// profile (mirrors R208's field list R01-R184 — identity, address,
// guarantor, family, high school, health-relevant flags) purely so Learning
// Support Center staff have context while working with this student, PLUS
// two genuinely R24-specific data sets: academic-performance fields
// (008_学生相談基本情報 — insert-or-update, one row per student) and a
// free-text counseling-note history log (008_学生相談履歴 — insert-only,
// sorted newest-first). Reached only via drillthrough D1 from R25 (Search)
// with PRM_学籍番号 + PRM_学生分類CD, matching the source design exactly —
// there is no independent "browse all consultation cards" screen.
export default function ConsultationCard() {
  const { t } = useLanguage();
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

  const departments = { M: t('ss_mechanical'), E: t('ss_electrical'), I: t('ss_information') };

  // R24 I01-I07 field checks (02_4 sheet): spring/fall credits are integer,
  // max 3 digits (Node: 3桁以内); spring/fall GPA are numeric with 1 integer
  // digit + 3 decimal digits (Node: 整数1桁、小数3桁); placement result max
  // 258 chars; remarks (備考/"画面上特記事項") max 208 chars.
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

  // R24 I01-I04 (02_3 sheet): 対応日付 optional (yyyy/mm/dd); 担当者 is
  // labeled optional in the field-spec table but the backend CHK_担当者入力
  // formula flags a blank value as an error — functionally mandatory,
  // enforced as required here. 対応内容 optional, max 2,400 chars (UI-facing
  // spec; see businessRules for the 3-way length-limit contradiction).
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
    { title: t('cc_colDate'), dataIndex: 'receiptDate', key: 'receiptDate', width: 120 },
    { title: t('cc_colWeekday'), key: 'weekday', width: 80, render: (_, r) => getWeekday(r.receiptDate) },
    { title: t('cc_colHandler'), dataIndex: 'handler', key: 'handler', width: 100 },
    { title: t('cc_colNotes'), dataIndex: 'notes', key: 'notes', render: (n) => <span style={{ whiteSpace: 'pre-wrap' }}>{n}</span> },
  ];

  return (
    <div>
      <PageHeader
        title={t('cc_title')}
        subtitle={t('cc_subtitle', { id: student.id, name: `${student.lastName} ${student.firstName}` })}
        action={
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/learning-support')}>{t('cc_backToSearch')}</Button>
            <Button
              icon={<PrinterOutlined />}
              onClick={() => confirmPrint({ t, detail: t('cc_confirmPrint'), onOk: () => message.success(t('cc_printSent')) })}
            >
              {t('print')}
            </Button>
          </Space>
        }
      />

      {/* R24 R01-R179: full student-profile context block (mirrors R208) */}
      <SectionCard title={t('cc_profileTitle')}>
        <Descriptions bordered size="small" column={2}>
          <Descriptions.Item label={t('cc_studentId')}>{student.id}</Descriptions.Item>
          <Descriptions.Item label={t('cc_department')}>{departments[student.departmentCd] || student.departmentCd}</Descriptions.Item>
          <Descriptions.Item label={t('cc_nameKanji')}>{student.lastName} {student.firstName}</Descriptions.Item>
          <Descriptions.Item label={t('cc_grade')}>{student.grade}</Descriptions.Item>
          <Descriptions.Item label={t('cc_nameKana')}>{student.lastNameKana} {student.firstNameKana}</Descriptions.Item>
          <Descriptions.Item label={t('cc_enrollmentStatus')}>{student.statusCd === 'active' ? t('cs_enrolled') : t('cs_notEnrolled')}</Descriptions.Item>
          <Descriptions.Item label={t('cc_birthDate')}>{student.birthdate || '—'}</Descriptions.Item>
          <Descriptions.Item label={t('cc_gender')}>{student.gender === 'M' ? t('cc_male') : t('cc_female')}</Descriptions.Item>
          <Descriptions.Item label={t('cc_hobbies')}>{student.hobbies || '—'}</Descriptions.Item>
          <Descriptions.Item label={t('cc_lockerNo')}>{student.lockerNo || '—'}</Descriptions.Item>
        </Descriptions>
      </SectionCard>

      <Row gutter={16}>
        <Col span={12}>
          <SectionCard title={t('cc_addressTitle')} noMargin>
            <Descriptions bordered size="small" column={1}>
              <Descriptions.Item label={t('cc_postalCode')}>{student.address?.postalCode || '—'}</Descriptions.Item>
              <Descriptions.Item label={t('cc_address')}>
                {student.address ? `${student.address.prefecture || ''}${student.address.city || ''}${student.address.street || ''}` : '—'}
              </Descriptions.Item>
              <Descriptions.Item label={t('cc_phone')}>{student.address?.phone || '—'}</Descriptions.Item>
            </Descriptions>
          </SectionCard>
        </Col>
        <Col span={12}>
          <SectionCard title={t('cc_guarantorTitle')} noMargin>
            <Descriptions bordered size="small" column={1}>
              <Descriptions.Item label={t('cc_guarantorName')}>
                {student.guarantor ? `${student.guarantor.lastName || ''} ${student.guarantor.firstName || ''}` : '—'}
              </Descriptions.Item>
              <Descriptions.Item label={t('cc_relation')}>{student.guarantor?.relation || '—'}</Descriptions.Item>
              <Descriptions.Item label={t('cc_address')}>
                {student.guarantor ? `${student.guarantor.prefecture || ''}${student.guarantor.city || ''}${student.guarantor.street || ''}` : '—'}
              </Descriptions.Item>
            </Descriptions>
          </SectionCard>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <SectionCard title={t('cc_familyTitle')} noMargin>
            <Table
              size="small"
              rowKey={(r, i) => i}
              pagination={false}
              dataSource={student.family || []}
              columns={[
                { title: t('cc_colName'), dataIndex: 'name', key: 'name' },
                { title: t('cc_colRelation'), dataIndex: 'relation', key: 'relation' },
                { title: t('cc_colJob'), dataIndex: 'job', key: 'job' },
                { title: t('cc_colAge'), dataIndex: 'age', key: 'age', width: 70 },
              ]}
              locale={{ emptyText: t('cc_noFamilyData') }}
            />
          </SectionCard>
        </Col>
        <Col span={12}>
          <SectionCard title={t('cc_highSchoolTitle')} noMargin>
            <Descriptions bordered size="small" column={1}>
              <Descriptions.Item label={t('cc_highSchoolName')}>{student.highSchool?.name || '—'}</Descriptions.Item>
              <Descriptions.Item label={t('cc_teacher')}>{student.highSchool?.teacher || '—'}</Descriptions.Item>
              <Descriptions.Item label={t('cc_activities')}>{student.highSchool?.activities || '—'}</Descriptions.Item>
            </Descriptions>
          </SectionCard>
        </Col>
      </Row>

      {/* R24 R180-R184 + I01-I07 (02_1/02_4): the true R24-specific data —
          academic performance (insert-or-update, one row/student) */}
      <SectionCard title={t('cc_performanceTitle')}>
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
      </SectionCard>

      {/* R24 R180-R184 + I01-I03/I04 (02_1/02_3 sheets): counseling-note
          history — free-text, insert-only, newest-first */}
      <SectionCard title={t('cc_historyTitle')}>
        <Form form={noteForm} layout="vertical" initialValues={{ receiptDate: dayjs(), handler: R24_HANDLER_MASTER[0] }}>
          <Row gutter={16}>
            <Col span={4}>
              <Form.Item name="receiptDate" label={t('cc_colDate')}>
                <DatePicker style={{ width: '100%' }} format="YYYY/MM/DD" />
              </Form.Item>
            </Col>
            <Col span={4}>
              {/* R24 dropdownRules: hardcoded 8-name list, NOT the
                  008_TBL_対応者 master (that table backs R26/R27/R28 only). */}
              <Form.Item
                name="handler" label={t('cc_colHandler')}
                rules={[{ required: true, message: t('cc_handlerRequired') }]}
              >
                <Select>
                  {R24_HANDLER_MASTER.map((h) => (<Select.Option key={h} value={h}>{h}</Select.Option>))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="notes" label={t('cc_colNotes')}>
                <Input.TextArea rows={2} maxLength={2400} showCount placeholder={t('cc_notesPlaceholder')} />
              </Form.Item>
            </Col>
            <Col span={4} style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 24 }}>
              <Button type="primary" icon={<PlusOutlined />} onClick={handleAddNote}>{t('cc_addNote')}</Button>
            </Col>
          </Row>
        </Form>
        <Table
          rowKey="autoNo"
          columns={historyColumns}
          dataSource={history}
          pagination={{ pageSize: 5 }}
          locale={{ emptyText: t('cc_noHistory') }}
        />
      </SectionCard>
    </div>
  );
}
