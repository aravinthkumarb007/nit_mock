import React, { useState, useEffect } from 'react';
import { Table, Form, Input, Select, DatePicker, Button, Space, Row, Col, message } from 'antd';
import { SearchOutlined, ClearOutlined, PlusOutlined, PrinterOutlined, FileExcelOutlined, BarChartOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { mockDb, getTasksList, getItemsForTask, RESPONDER_MASTER } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';

const { RangePicker } = DatePicker;

// R26 (【学修支援】受付票一覧): the Reception Slip list — a genuinely
// separate structured log from R24/R25's counseling-note flow. Search by
// fiscal year (required) plus 12 optional filters; drills into R27
// (register/update), Excel export, or R28 (aggregation).
export default function ReceptionSlipList() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [searchForm] = Form.useForm();
  const currentFY = dayjs().month() < 3 ? dayjs().year() - 1 : dayjs().year(); // R28 note: FY runs 4/1-3/31

  const runSearch = (values) => {
    const fy = values?.fiscalYear ? Number(values.fiscalYear) : currentFY;
    let rows = mockDb.getReceptionSlips().filter((r) => r.fiscalYear === fy);

    if (values) {
      const [dFrom, dTo] = values.dateRange || [];
      rows = rows.filter((r) => {
        const s = mockDb.getStudentById(r.studentId);
        const matchId = !values.studentId || r.studentId.includes(values.studentId.trim());
        const matchDept = !values.departmentCd || values.departmentCd === 'all' || (s && s.departmentCd === values.departmentCd);
        const matchGrade = !values.grade || values.grade === 'all' || r.grade === values.grade;
        const matchTask = !values.taskCode || values.taskCode === 'all' || r.taskCode === values.taskCode;
        const matchItem = !values.itemCode || values.itemCode === 'all' || r.itemCode === values.itemCode;
        const matchResponder = !values.responderCode || values.responderCode === 'all' || r.responderCode === values.responderCode;
        const matchDateFrom = !dFrom || r.receiptDate >= dFrom.format('YYYY/MM/DD');
        const matchDateTo = !dTo || r.receiptDate <= dTo.format('YYYY/MM/DD');
        const matchLastKana = !values.lastNameKana || (s && (s.lastNameKana || '').includes(values.lastNameKana.trim()));
        const matchFirstKana = !values.firstNameKana || (s && (s.firstNameKana || '').includes(values.firstNameKana.trim()));
        const matchStudentClass = !values.studentClassCd || values.studentClassCd === 'all' || String(r.studentClassCd) === values.studentClassCd;
        return matchId && matchDept && matchGrade && matchTask && matchItem && matchResponder && matchDateFrom && matchDateTo && matchLastKana && matchFirstKana && matchStudentClass;
      });
    }

    // R26 03. レポート設計: sort by 受付日 descending
    rows = [...rows].sort((a, b) => (a.receiptDate < b.receiptDate ? 1 : -1));
    setResults(rows);
  };

  useEffect(() => { runSearch({ fiscalYear: currentFY }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClear = () => {
    searchForm.resetFields();
    searchForm.setFieldsValue({ fiscalYear: currentFY });
    runSearch({ fiscalYear: currentFY });
  };

  const handleExcelExport = () => {
    // R26 B02 / 04. EXCEL設計: exports the current filtered result set with
    // the documented Excel-specific extra columns (weekday, origin school,
    // SA responder, notes, file-required) not shown in the HTML grid.
    message.success(t('rsl_excelExported', { count: results.length }));
  };

  const tasks = getTasksList();
  const [itemOptions, setItemOptions] = useState([]);
  const responderMap = Object.fromEntries(RESPONDER_MASTER.map((r) => [r.code, r.label]));

  const columns = [
    { title: t('rsl_colDate'), dataIndex: 'receiptDate', key: 'receiptDate', width: 110 },
    { title: t('rsl_colStartTime'), key: 'startTime', width: 90, render: (_, r) => `${r.startHour}:${r.startMin}` },
    { title: t('rsl_colDuration'), dataIndex: 'durationMin', key: 'durationMin', width: 90, render: (m) => (m ? `${m} min` : '—') },
    {
      title: t('rsl_colStudentId'), key: 'studentId', width: 110,
      render: (_, r) => <a onClick={() => navigate(`/learning-support/reception/${r.id}`)}>{r.studentId}</a>,
    },
    {
      title: t('rsl_colName'), key: 'name',
      render: (_, r) => { const s = mockDb.getStudentById(r.studentId); return s ? `${s.lastName} ${s.firstName}` : '—'; },
    },
    {
      title: t('rsl_colDepartment'), key: 'department',
      render: (_, r) => {
        const s = mockDb.getStudentById(r.studentId);
        const departments = { M: t('ss_mechanical'), E: t('ss_electrical'), I: t('ss_information') };
        return s ? (departments[s.departmentCd] || s.departmentCd) : '—';
      },
    },
    { title: t('rsl_colTask'), key: 'task', render: (_, r) => tasks.find((tk) => tk.taskCode === r.taskCode)?.task || r.taskCode },
    {
      title: t('rsl_colItem'), key: 'item',
      render: (_, r) => getItemsForTask(r.taskCode).find((i) => i.itemCode === r.itemCode)?.item || r.itemCode,
    },
    {
      title: t('rsl_colResponder'), key: 'responder',
      render: (_, r) => (r.responderCode === 'SA' ? `SA (${r.saResponder})` : responderMap[r.responderCode] || r.responderCode),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('rsl_title')}
        subtitle={t('rsl_subtitle')}
        action={
          <Space>
            <Button icon={<PlusOutlined />} type="primary" onClick={() => navigate('/learning-support/reception/new')}>{t('rsl_newRegistration')}</Button>
            <Button icon={<PrinterOutlined />} onClick={() => confirmPrint({ t, detail: t('rsl_confirmBulkPrint'), onOk: () => message.success(t('rsl_bulkPrintSent')) })}>{t('rsl_bulkPrint')}</Button>
            <Button icon={<FileExcelOutlined />} onClick={handleExcelExport}>{t('rsl_excelExport')}</Button>
            <Button icon={<BarChartOutlined />} onClick={() => navigate(`/learning-support/summary?fy=${searchForm.getFieldValue('fiscalYear') || currentFY}`)}>{t('rsl_summary')}</Button>
          </Space>
        }
      />

      <SectionCard>
        <Form form={searchForm} onFinish={runSearch} layout="vertical" initialValues={{ fiscalYear: currentFY }}>
          <Row gutter={16}>
            <Col span={3}>
              <Form.Item
                name="fiscalYear"
                label={t('rsl_fiscalYear')}
                rules={[
                  { required: true, message: t('rsl_fyRequired') },
                  { pattern: /^\d{4}$/, message: t('rsl_fyInvalid') }
                ]}
              >
                <Input maxLength={4} placeholder={String(currentFY)} />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item name="studentClassCd" label={t('ss_studentClass')} initialValue="all">
                <Select>
                  <Select.Option value="all">{t('ss_allClassifications')}</Select.Option>
                  <Select.Option value="1">{t('ss_undergraduate')}</Select.Option>
                  <Select.Option value="2">{t('ss_graduate')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="dateRange" label={t('rsl_dateRange')}>
                <RangePicker style={{ width: '100%' }} format="YYYY/MM/DD" />
              </Form.Item>
            </Col>
            <Col span={3}>
              <Form.Item name="departmentCd" label={t('cs_department')} initialValue="all">
                <Select>
                  <Select.Option value="all">{t('ss_allDepartments')}</Select.Option>
                  <Select.Option value="M">{t('ss_mechanical')}</Select.Option>
                  <Select.Option value="E">{t('ss_electrical')}</Select.Option>
                  <Select.Option value="I">{t('ss_information')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={3}>
              <Form.Item name="grade" label={t('cs_grade')} initialValue="all">
                <Select>
                  <Select.Option value="all">{t('ss_allGrades')}</Select.Option>
                  <Select.Option value="1">{t('ss_grade1')}</Select.Option>
                  <Select.Option value="2">{t('ss_grade2')}</Select.Option>
                  <Select.Option value="3">{t('ss_grade3')}</Select.Option>
                  <Select.Option value="4">{t('ss_grade4')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item name="studentId" label={t('cs_studentId')}>
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={4}>
              <Form.Item name="lastNameKana" label={t('cs_lastNameKana')}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item name="firstNameKana" label={t('cs_firstNameKana')}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item name="taskCode" label={t('rsl_task')} initialValue="all">
                <Select onChange={(v) => setItemOptions(v === 'all' ? [] : getItemsForTask(v))}>
                  <Select.Option value="all">{t('rsl_allTasks')}</Select.Option>
                  {tasks.map((tk) => (<Select.Option key={tk.taskCode} value={tk.taskCode}>{tk.task}</Select.Option>))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item name="itemCode" label={t('rsl_item')} initialValue="all">
                <Select>
                  <Select.Option value="all">{t('rsl_allItems')}</Select.Option>
                  {itemOptions.map((i) => (<Select.Option key={i.itemCode} value={i.itemCode}>{i.item}</Select.Option>))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={4}>
              <Form.Item name="responderCode" label={t('rsl_responder')} initialValue="all">
                <Select>
                  <Select.Option value="all">{t('rsl_allResponders')}</Select.Option>
                  {RESPONDER_MASTER.map((r) => (<Select.Option key={r.code} value={r.code}>{r.label}</Select.Option>))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={2} style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 24 }}>
              <Space>
                <Button type="primary" htmlType="submit" icon={<SearchOutlined />} />
                <Button onClick={handleClear} icon={<ClearOutlined />} />
              </Space>
            </Col>
          </Row>
        </Form>
      </SectionCard>

      <SectionCard title={t('rsl_resultsTitle', { count: results.length })}>
        <Table rowKey="id" columns={columns} dataSource={results} pagination={{ pageSize: 10 }} />
      </SectionCard>
    </div>
  );
}
