import React, { useState, useMemo } from 'react';
import { Table, Select, Button, Space, Typography } from 'antd';
import { ArrowLeftOutlined, FileExcelOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { message } from 'antd';
import { mockDb } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import SectionCard from './components/SectionCard';
import PageHeader from './components/PageHeader';

const MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3]; // R28: fiscal-year month order (Apr-Mar)
const { Text } = Typography;

// R28 (【学修支援】受付票_集計): reached only via drillthrough from R26
// (受付票一覧) carrying PRM_年度 — no independent input/prompt screen exists
// (プロンプト設計 = "プロンプトなし（受付票一覧から遷移）"). Default output format
// is Excel; this mock renders the same 3-table pivot on screen with an
// Excel-export action, matching R28's documented C01-C17 layout: (1) total
// visits by Task/Item across all 12 fiscal-year months, (2) visits by
// grade, (3) visits by department.
export default function ReceptionSlipSummary() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialFy = parseInt(searchParams.get('fy'), 10) || (dayjs().month() < 3 ? dayjs().year() - 1 : dayjs().year());
  const [fiscalYear, setFiscalYear] = useState(initialFy);

  const summary = useMemo(() => mockDb.getReceptionSlipSummary(fiscalYear), [fiscalYear]);

  const departments = { M: t('ss_mechanical'), E: t('ss_electrical'), I: t('ss_information') };

  const taskItemColumns = [
    { title: t('rss_colTask'), dataIndex: 'task', key: 'task', width: 140 },
    { title: t('rss_colItem'), dataIndex: 'item', key: 'item', width: 160 },
    ...MONTHS.map((m) => ({
      title: t('rss_colMonth', { month: m }), key: `m${m}`, width: 60, align: 'center',
      render: (_, r) => r.monthCounts[m] || 0,
    })),
    { title: t('rss_colTotal'), dataIndex: 'total', key: 'total', width: 80, align: 'center', render: (v) => <b>{v}</b> },
  ];

  const gradeColumns = [
    { title: t('cc_grade'), dataIndex: 'grade', key: 'grade' },
    { title: t('rss_colVisitCount'), dataIndex: 'count', key: 'count' },
  ];

  const deptColumns = [
    { title: t('cc_department'), dataIndex: 'departmentCd', key: 'departmentCd', render: (d) => departments[d] || d },
    { title: t('rss_colVisitCount'), dataIndex: 'count', key: 'count' },
  ];

  return (
    <div>
      <PageHeader
        title={t('rss_title', { year: fiscalYear })}
        subtitle={t('rss_subtitle')}
        action={
          <Space>
            <Select value={fiscalYear} onChange={setFiscalYear} style={{ width: 100 }}>
              {[fiscalYear - 2, fiscalYear - 1, fiscalYear, fiscalYear + 1].map((y) => (<Select.Option key={y} value={y}>{y}</Select.Option>))}
            </Select>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/learning-support/reception')}>{t('rsf_backToList')}</Button>
            <Button icon={<FileExcelOutlined />} onClick={() => message.success(t('rss_excelExported'))}>{t('rsl_excelExport')}</Button>
          </Space>
        }
      />

      <SectionCard title={t('rss_totalVisits', { count: summary.totalVisits })} />

      <SectionCard title={t('rss_byTaskItemTitle')}>
        <Table rowKey={(r, i) => i} columns={taskItemColumns} dataSource={summary.byTaskItem} pagination={false} scroll={{ x: 'max-content' }} size="small" />
      </SectionCard>

      <SectionCard title={t('rss_byGradeTitle')}>
        <Table rowKey="grade" columns={gradeColumns} dataSource={summary.byGrade} pagination={false} size="small" />
      </SectionCard>

      <SectionCard title={t('rss_byDeptTitle')}>
        <Table rowKey="departmentCd" columns={deptColumns} dataSource={summary.byDept} pagination={false} size="small" />
        <Text type="secondary" style={{ fontSize: 12 }}>{t('rss_deptNote')}</Text>
      </SectionCard>
    </div>
  );
}
