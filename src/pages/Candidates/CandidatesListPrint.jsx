import React, { useMemo } from 'react';
import { Button, Space, Typography, Empty, Table } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { mockDb, UNDERGRAD_EXAM_TYPE_MASTER, GRAD_EXAM_TYPE_MASTER, UNDERGRAD_EXAM_DEPT_MASTER, GRAD_EXAM_DEPT_MASTER } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';
import { space } from '../StudentInfo/components/tokens';
import { criteriaFromSearchParams, filterCandidates } from './candidateSearch';

const { Text } = Typography;

// R201 — B05 リスト印刷, drill-through D06. "PDF画面に遷移する" — per
// 03. レポート設計(印刷画面), reuses the SAME display columns as the search
// results screen (its own field table says "「03. レポート設計(検索結果)
// シート」と同様のため割愛" — omitted as identical — for every field except
// R12/R13, 写真/書類, which this mock does not model as real attachments).
export default function CandidatesListPrint() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const criteria = useMemo(() => criteriaFromSearchParams(searchParams), [searchParams]);

  const allCandidates = useMemo(() => mockDb.getCandidates(), []);
  const results = useMemo(() => filterCandidates(allCandidates, criteria), [allCandidates, criteria]);

  const columns = [
    { title: t('cand_colYear'), dataIndex: 'year', key: 'year' },
    { title: t('cand_colTerm'), dataIndex: 'term', key: 'term' },
    { title: t('cand_colStudentClass'), dataIndex: 'studentClassCd', key: 'studentClassCd', render: (cd) => cd === 1 ? `1 ${t('sch_undergraduate')}` : `2 ${t('sch_graduate')}` },
    {
      title: t('cand_colExamType'), key: 'examType',
      render: (_, r) => (r.studentClassCd === 1 ? UNDERGRAD_EXAM_TYPE_MASTER : GRAD_EXAM_TYPE_MASTER).find(o => o.code === r.examTypeCd)?.label || r.examTypeCd,
    },
    { title: t('cand_colExamNo'), dataIndex: 'examNo', key: 'examNo' },
    { title: t('cand_colFullNameKanji'), key: 'nameKanji', render: (_, r) => `${r.lastName} ${r.firstName}` },
    { title: t('cand_colFullNameKana'), key: 'nameKana', render: (_, r) => `${r.lastNameKana} ${r.firstNameKana}` },
    {
      title: t('cand_colExamDept'), key: 'examDept',
      render: (_, r) => (r.studentClassCd === 1 ? UNDERGRAD_EXAM_DEPT_MASTER : GRAD_EXAM_DEPT_MASTER).find(o => o.code === r.examDeptCd)?.label || r.examDeptCd,
    },
  ];

  return (
    <div>
      <PageHeader title={t('cand_btnListPrint')} subtitle={t('cand_listPrintSubtitle', { count: results.length })} />

      <SectionCard noMargin>
        <Space style={{ marginBottom: space.md }} className="no-print">
          <Button type="primary" icon={<PrinterOutlined />} onClick={() => confirmPrint({ t, detail: t('cand_printConfirm', { count: results.length }), onOk: () => window.print() })}>
            {t('print')}
          </Button>
        </Space>

        {results.length === 0 ? (
          <Empty description={t('noResults')} />
        ) : (
          <Table columns={columns} dataSource={results} rowKey="examNo" size="small" bordered pagination={false} />
        )}
      </SectionCard>

      <style>{`@media print { .no-print { display: none !important; } }`}</style>
    </div>
  );
}
