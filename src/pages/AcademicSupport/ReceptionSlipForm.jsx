import React, { useState, useEffect } from 'react';
import {
  Form, Input, Select, DatePicker, Button, Space, Row, Col, Descriptions,
  message, Popconfirm,
} from 'antd';
import { ArrowLeftOutlined, SaveOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { mockDb, getTasksList, getItemsForTask, RESPONDER_MASTER, FILE_REQUIRED_OPTIONS } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmSave, confirmDelete } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

// R27 (【学修支援】受付票（登録、編集画面）): a SINGLE Cognos report with two
// entry variants sharing one field layout (New Registration / Update),
// funneling into a shared confirmation step before the actual save — not
// two independent screens. New Registration requires looking up a student
// by ID first (B01 "検索"); the Update variant loads an existing record by
// its reception-slip id.
export default function ReceptionSlipForm() {
  const { t } = useLanguage();
  const { id } = useParams(); // 'new' or an existing reception-slip id
  const navigate = useNavigate();
  const isNew = id === 'new';

  const [form] = Form.useForm();
  const [foundStudent, setFoundStudent] = useState(null);
  const [studentSearchId, setStudentSearchId] = useState('');
  const [studentNotFound, setStudentNotFound] = useState(false);
  const [taskCode, setTaskCode] = useState(null);
  const [responderCode, setResponderCode] = useState(null);
  const [existingRecord, setExistingRecord] = useState(null);

  useEffect(() => {
    if (!isNew) {
      const rec = mockDb.getReceptionSlipById(id);
      if (!rec) {
        message.error(t('rsf_notFound', { id }));
        navigate('/learning-support/reception');
        return;
      }
      setExistingRecord(rec);
      const s = mockDb.getStudentById(rec.studentId);
      setFoundStudent(s);
      setTaskCode(rec.taskCode);
      setResponderCode(rec.responderCode);
      form.setFieldsValue({
        receiptDate: rec.receiptDate ? dayjs(rec.receiptDate.replace(/\//g, '-')) : null,
        startHour: rec.startHour,
        startMin: rec.startMin,
        endHour: rec.endHour,
        endMin: rec.endMin,
        grade: rec.grade,
        taskCode: rec.taskCode,
        itemCode: rec.itemCode,
        responderCode: rec.responderCode,
        saResponder: rec.saResponder,
        notes: rec.notes,
        fileRequired: rec.fileRequired,
      });
    } else {
      form.setFieldsValue({ receiptDate: dayjs(), fileRequired: '否' }); // R27 I02: default = system date
    }
  }, [id, isNew, form, navigate, t]);

  // R27 §02_2 B01: "検索" — look up the student by 表示学籍番号 before any
  // reception fields become enterable (New Registration only). R27 §02_2
  // R05: "存在する学籍番号を入力してください。" if the ID doesn't resolve.
  const handleStudentSearch = () => {
    const s = mockDb.getStudentById(studentSearchId.trim());
    if (!s) {
      setFoundStudent(null);
      setStudentNotFound(true);
      return;
    }
    setStudentNotFound(false);
    setFoundStudent(s);
  };

  const tasks = getTasksList();
  const itemOptions = taskCode ? getItemsForTask(taskCode) : [];

  const handleSave = () => {
    form.validateFields().then((values) => {
      if (!foundStudent) {
        message.error(t('rsf_studentRequired'));
        return;
      }
      // R27 I05/I18 (終了時間_分/開始時間_分): required; the paired hour
      // field gates whether the whole end-time pair is written at all — if
      // end-hour has no input, end time is NOT updated regardless of
      // end-minute (R27 fieldRules, confirmed rule).
      if (values.endHour && !values.endMin) {
        message.error(t('rsf_endMinRequired'));
        return;
      }
      // R27's own documented end-after-start check (CHK_終了時間) is a
      // confirmed copy-paste bug that validates an unrelated parameter and
      // is a functional no-op in the source system (see businessRules
      // openQuestions). This mock implements the OBVIOUSLY-intended rule
      // instead of faithfully reproducing the broken one, since a broken
      // validation would let staff save nonsensical time ranges silently.
      if (values.endHour && values.endMin) {
        const start = values.startHour + ':' + values.startMin;
        const end = values.endHour + ':' + values.endMin;
        if (end <= start) {
          message.error(t('rsf_endBeforeStart'));
          return;
        }
      }
      // R27 CHK_SA対応者: when Responder = SA, SA-Responder is required
      // (max 20 chars); when Responder != SA, SA-Responder must be blank.
      if (values.responderCode === 'SA' && !values.saResponder) {
        message.error(t('rsf_saResponderRequired'));
        return;
      }
      if (values.notes && values.notes.length > 400) {
        message.error(t('rsf_notesTooLong'));
        return;
      }

      const fiscalYear = values.receiptDate.month() < 3 ? values.receiptDate.year() - 1 : values.receiptDate.year();
      const record = {
        id: isNew ? undefined : existingRecord.id,
        fiscalYear,
        studentClassCd: foundStudent.studentClassCd || 1,
        studentId: foundStudent.id,
        receiptDate: values.receiptDate.format('YYYY/MM/DD'),
        startHour: values.startHour,
        startMin: values.startMin,
        endHour: values.endHour || '',
        endMin: values.endHour ? values.endMin : '',
        durationMin: values.endHour && values.endMin
          ? (parseInt(values.endHour, 10) * 60 + parseInt(values.endMin, 10)) - (parseInt(values.startHour, 10) * 60 + parseInt(values.startMin, 10))
          : null,
        grade: values.grade,
        taskCode: values.taskCode,
        itemCode: values.itemCode,
        responderCode: values.responderCode,
        saResponder: values.responderCode === 'SA' ? values.saResponder : '',
        notes: values.notes || '',
        fileRequired: values.fileRequired,
      };

      // R27 CHK_重複 (更新のみ / update only): registering to a
      // (fiscal year, reception date, start time, student class, student
      // id) combination already used by a DIFFERENT record is an error.
      if (mockDb.isReceptionSlipDuplicate(record)) {
        message.error(t('rsf_duplicateError'));
        return;
      }

      confirmSave({
        t,
        detail: t('rsf_confirmSave'),
        onOk: () => {
          mockDb.saveReceptionSlip(record);
          message.success(t('rsf_saved'));
          navigate('/learning-support/reception');
        },
      });
    });
  };

  const handleDelete = () => {
    confirmDelete({
      t,
      detail: t('rsf_confirmDelete'),
      onOk: () => {
        mockDb.deleteReceptionSlip(existingRecord.id);
        message.success(t('rsf_deleted'));
        navigate('/learning-support/reception');
      },
    });
  };

  const departments = { M: t('ss_mechanical'), E: t('ss_electrical'), I: t('ss_information') };

  return (
    <div>
      <PageHeader
        title={isNew ? t('rsf_titleNew') : t('rsf_titleEdit')}
        subtitle={t('rsf_subtitle')}
        action={<Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/learning-support/reception')}>{t('rsf_backToList')}</Button>}
      />

      {isNew && (
        <SectionCard title={t('rsf_studentLookupTitle')}>
          <Space>
            <Input
              placeholder={t('cs_studentId')}
              value={studentSearchId}
              onChange={(e) => setStudentSearchId(e.target.value)}
              style={{ width: 220 }}
            />
            <Button icon={<SearchOutlined />} onClick={handleStudentSearch}>{t('search')}</Button>
          </Space>
          {studentNotFound && <div style={{ color: '#ff4d4f', marginTop: 8 }}>{t('rsf_studentNotFound')}</div>}
        </SectionCard>
      )}

      {foundStudent && (
        <SectionCard title={t('cc_profileTitle')}>
          <Descriptions bordered size="small" column={4}>
            <Descriptions.Item label={t('cs_studentId')}>{foundStudent.id}</Descriptions.Item>
            <Descriptions.Item label={t('cc_nameKanji')}>{foundStudent.lastName} {foundStudent.firstName}</Descriptions.Item>
            <Descriptions.Item label={t('cc_department')}>{departments[foundStudent.departmentCd] || foundStudent.departmentCd}</Descriptions.Item>
            <Descriptions.Item label={t('cc_grade')}>{foundStudent.grade}</Descriptions.Item>
            <Descriptions.Item label={t('rsl_colOriginSchool')} span={4}>{foundStudent.highSchool?.name || '—'}</Descriptions.Item>
          </Descriptions>
        </SectionCard>
      )}

      {(foundStudent || !isNew) && (
        <SectionCard title={t('rsf_detailsTitle')}>
          <Form form={form} layout="vertical">
            <Row gutter={16}>
              <Col span={5}>
                <Form.Item name="receiptDate" label={t('rsl_colDate')} rules={[{ required: true, message: t('rsf_dateRequired') }]}>
                  <DatePicker style={{ width: '100%' }} format="YYYY/MM/DD" />
                </Form.Item>
              </Col>
              <Col span={3}>
                <Form.Item name="startHour" label={t('rsf_startHour')} rules={[{ required: true, message: t('rsf_required') }]}>
                  <Select>{HOURS.map((h) => (<Select.Option key={h} value={h}>{h}</Select.Option>))}</Select>
                </Form.Item>
              </Col>
              <Col span={3}>
                <Form.Item name="startMin" label={t('rsf_startMin')} rules={[{ required: true, message: t('rsf_required') }]}>
                  <Select>{MINUTES.map((m) => (<Select.Option key={m} value={m}>{m}</Select.Option>))}</Select>
                </Form.Item>
              </Col>
              <Col span={3}>
                <Form.Item name="endHour" label={t('rsf_endHour')}>
                  <Select allowClear>{HOURS.map((h) => (<Select.Option key={h} value={h}>{h}</Select.Option>))}</Select>
                </Form.Item>
              </Col>
              <Col span={3}>
                <Form.Item name="endMin" label={t('rsf_endMin')}>
                  <Select allowClear>{MINUTES.map((m) => (<Select.Option key={m} value={m}>{m}</Select.Option>))}</Select>
                </Form.Item>
              </Col>
              <Col span={4}>
                <Form.Item name="grade" label={t('cc_grade')}>
                  <Select allowClear>
                    <Select.Option value="1">{t('ss_grade1')}</Select.Option>
                    <Select.Option value="2">{t('ss_grade2')}</Select.Option>
                    <Select.Option value="3">{t('ss_grade3')}</Select.Option>
                    <Select.Option value="4">{t('ss_grade4')}</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={6}>
                <Form.Item name="taskCode" label={t('rsl_task')}>
                  <Select
                    allowClear
                    onChange={(v) => { setTaskCode(v); form.setFieldsValue({ itemCode: undefined }); }}
                  >
                    {tasks.map((tk) => (<Select.Option key={tk.taskCode} value={tk.taskCode}>{tk.task}</Select.Option>))}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="itemCode" label={t('rsl_item')}>
                  <Select allowClear disabled={!taskCode}>
                    {itemOptions.map((i) => (<Select.Option key={i.itemCode} value={i.itemCode}>{i.item}</Select.Option>))}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="responderCode" label={t('rsl_responder')}>
                  <Select allowClear onChange={(v) => setResponderCode(v)}>
                    {RESPONDER_MASTER.map((r) => (<Select.Option key={r.code} value={r.code}>{r.label}</Select.Option>))}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={6}>
                {/* R27 I14: only enterable when Responder = SA (R27 fieldRules,
                    confirmed). Max 20 chars. */}
                <Form.Item
                  name="saResponder" label={t('rsf_saResponder')}
                  rules={[{ max: 20, message: t('cc_errChars', { n: 20 }) }]}
                >
                  <Input maxLength={20} disabled={responderCode !== 'SA'} placeholder={responderCode === 'SA' ? '' : t('rsf_saResponderDisabled')} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={16}>
                <Form.Item name="notes" label={t('rsf_specialNotes')} rules={[{ max: 400, message: t('cc_errChars', { n: 400 }) }]}>
                  <Input.TextArea rows={2} maxLength={400} showCount />
                </Form.Item>
              </Col>
              <Col span={4}>
                <Form.Item name="fileRequired" label={t('rsf_fileRequired')}>
                  <Select>
                    {FILE_REQUIRED_OPTIONS.map((o) => (<Select.Option key={o} value={o}>{o === '要' ? t('rsf_fileRequiredYes') : t('rsf_fileRequiredNo')}</Select.Option>))}
                  </Select>
                </Form.Item>
              </Col>
            </Row>
            <Space>
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>{isNew ? t('rsf_register') : t('save')}</Button>
              {!isNew && (
                <Popconfirm title={t('rsf_confirmDelete')} onConfirm={handleDelete}>
                  <Button danger icon={<DeleteOutlined />}>{t('delete')}</Button>
                </Popconfirm>
              )}
            </Space>
          </Form>
        </SectionCard>
      )}
    </div>
  );
}
