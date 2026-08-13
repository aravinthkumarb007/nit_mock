import React, { useMemo } from 'react';
import { Button, Space, Typography, Empty, Divider } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { useParams, useSearchParams } from 'react-router-dom';
import { mockDb, UNDERGRAD_EXAM_TYPE_MASTER, GRAD_EXAM_TYPE_MASTER, UNDERGRAD_EXAM_DEPT_MASTER, GRAD_EXAM_DEPT_MASTER } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';
import { space } from '../StudentInfo/components/tokens';
import { criteriaFromSearchParams, filterCandidates } from './candidateSearch';

const { Text, Title } = Typography;

// R201 — B02/B03/B04, drill-throughs D03/D04/D05. All three buttons open
// THE SAME 合格者調査票（更新） screen in PDF mode, differing only in
// PRM_印刷選択 ('0' = both student+guarantor, '2' = student only,
// '1' = guarantor only per the drill-through table's literal values).
// Route: /candidates/survey/:mode where :mode is one of
// both | student | guarantor (named for clarity; mapped to the doc's
// numeric PRM_印刷選択 codes below rather than exposing '0'/'1'/'2' in the
// URL directly).

const MODE_META = {
  both: { printSelectCode: '0', titleKey: 'cand_btnSurveyBoth', showStudent: true, showGuarantor: true },
  student: { printSelectCode: '2', titleKey: 'cand_btnSurveyStudent', showStudent: true, showGuarantor: false },
  guarantor: { printSelectCode: '1', titleKey: 'cand_btnSurveyGuarantor', showStudent: false, showGuarantor: true },
};

export default function CandidatesSurvey() {
  const { t } = useLanguage();
  const { mode } = useParams();
  const [searchParams] = useSearchParams();
  const criteria = useMemo(() => criteriaFromSearchParams(searchParams), [searchParams]);

  const allCandidates = useMemo(() => mockDb.getCandidates(), []);
  const results = useMemo(() => filterCandidates(allCandidates, criteria), [allCandidates, criteria]);

  const meta = MODE_META[mode] || MODE_META.both;

  const examTypeLabel = (r) => {
    const opts = r.studentClassCd === 1 ? UNDERGRAD_EXAM_TYPE_MASTER : GRAD_EXAM_TYPE_MASTER;
    return opts.find(o => o.code === r.examTypeCd)?.label || r.examTypeCd;
  };
  const examDeptLabel = (r) => {
    const opts = r.studentClassCd === 1 ? UNDERGRAD_EXAM_DEPT_MASTER : GRAD_EXAM_DEPT_MASTER;
    return opts.find(o => o.code === r.examDeptCd)?.label || r.examDeptCd;
  };

  return (
    <div>
      <PageHeader title={t(meta.titleKey)} subtitle={t('cand_surveySubtitle', { count: results.length })} />

      <SectionCard noMargin>
        <Space style={{ marginBottom: space.md }} className="no-print">
          <Button type="primary" icon={<PrinterOutlined />} onClick={() => confirmPrint({ t, detail: t('cand_printConfirm', { count: results.length }), onOk: () => window.print() })}>
            {t('print')}
          </Button>
        </Space>

        {results.length === 0 ? (
          <Empty description={t('noResults')} />
        ) : (
          results.map((r, idx) => (
            <div key={r.examNo} className="survey-sheet" style={{ padding: space.lg, border: '1px solid #ddd', marginBottom: space.md, background: '#fff' }}>
              <Title level={4} style={{ textAlign: 'center', marginBottom: space.md }}>
                {t('cand_surveyDocTitle')}
              </Title>

              <Space direction="vertical" size={4} style={{ width: '100%', marginBottom: space.md }}>
                <Text><strong>{t('cand_colExamNo')}:</strong> {r.examNo}</Text>
                <Text><strong>{t('cand_colStudentClass')}:</strong> {r.studentClassCd === 1 ? `1 ${t('sch_undergraduate')}` : `2 ${t('sch_graduate')}`}</Text>
                <Text><strong>{t('cand_colExamType')}:</strong> {examTypeLabel(r)}</Text>
                <Text><strong>{t('cand_colExamDept')}:</strong> {examDeptLabel(r)}</Text>
              </Space>

              {meta.showStudent && (
                <>
                  <Divider style={{ margin: `${space.sm}px 0` }} orientation="left" plain>
                    <Text type="secondary" style={{ fontSize: 12 }}>{t('cand_sectionStudent')}</Text>
                  </Divider>
                  <Space direction="vertical" size={4} style={{ width: '100%' }}>
                    <Text><strong>{t('cand_colFullNameKanji')}:</strong> {r.lastName} {r.firstName}</Text>
                    <Text><strong>{t('cand_colFullNameKana')}:</strong> {r.lastNameKana} {r.firstNameKana}</Text>
                  </Space>
                </>
              )}

              {meta.showGuarantor && (
                <>
                  <Divider style={{ margin: `${space.sm}px 0` }} orientation="left" plain>
                    <Text type="secondary" style={{ fontSize: 12 }}>{t('cand_sectionGuarantor')}</Text>
                  </Divider>
                  {r.guarantor ? (
                    <Space direction="vertical" size={4} style={{ width: '100%' }}>
                      <Text><strong>{t('cand_guarantorName')}:</strong> {r.guarantor.lastName} {r.guarantor.firstName} ({r.guarantor.relation})</Text>
                      <Text><strong>{t('cand_guarantorAddress')}:</strong> {r.guarantor.postalCode} {r.guarantor.prefecture} {r.guarantor.city} {r.guarantor.street}</Text>
                    </Space>
                  ) : (
                    <Text type="secondary">{t('cand_noGuarantorOnFile')}</Text>
                  )}
                </>
              )}

              {idx < results.length - 1 && <div style={{ pageBreakAfter: 'always' }} />}
            </div>
          ))
        )}
      </SectionCard>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          .survey-sheet { border: none !important; page-break-after: always; }
        }
      `}</style>
    </div>
  );
}
