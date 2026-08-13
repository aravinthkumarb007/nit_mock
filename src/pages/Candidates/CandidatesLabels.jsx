import React, { useMemo } from 'react';
import { Button, Space, Typography, Empty } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { mockDb, UNDERGRAD_EXAM_DEPT_MASTER, GRAD_EXAM_DEPT_MASTER } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';
import { space } from '../StudentInfo/components/tokens';
import { criteriaFromSearchParams, filterCandidates } from './candidateSearch';

const { Text } = Typography;

// R201 — B06 タックシール, drill-through D07. 03_1. レポート設計(タックシール印刷)
// sheet: labeled "レポートページ(正保証人_A4)" — addressed to the GUARANTOR
// (正保証人), not the candidate, exactly like Scholarships' B02 guarantor
// label mode. Fields: R01 郵便番号, R02 住所 (concatenated pref+city+street+
// building, byte-safe wrapped — same rule reused from
// pages/Scholarships/ScholarshipsLabels.jsx's byteLength/packAddressLines),
// R03 正保証人氏名, R04 氏名(candidate, 漢字), R05 受験学科, R06 部署略称
// (a FIXED literal "総" per the design sheet, not derived from any field),
// R07 受験番号.

function byteLength(str) {
  let len = 0;
  for (const ch of str) len += ch.codePointAt(0) > 0x7f ? 2 : 1;
  return len;
}

function packAddressLines(parts) {
  const lines = [];
  let current = '';
  for (const part of parts) {
    if (!part) continue;
    const candidate = current ? current + part : part;
    if (byteLength(candidate) <= 30) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = part;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

export default function CandidatesLabels() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const criteria = useMemo(() => criteriaFromSearchParams(searchParams), [searchParams]);

  const allCandidates = useMemo(() => mockDb.getCandidates(), []);
  // R201's own field table only lists a 正保証人 (guarantor) address — a
  // candidate with no guarantor on file cannot produce a label at all,
  // same "drops out of the run" pattern documented for Scholarships §6.2.
  const results = useMemo(
    () => filterCandidates(allCandidates, criteria).filter(r => !!r.guarantor),
    [allCandidates, criteria]
  );
  const totalMatched = useMemo(() => filterCandidates(allCandidates, criteria).length, [allCandidates, criteria]);

  const examDeptLabel = (r) => (r.studentClassCd === 1 ? UNDERGRAD_EXAM_DEPT_MASTER : GRAD_EXAM_DEPT_MASTER).find(o => o.code === r.examDeptCd)?.label || r.examDeptCd;

  return (
    <div>
      <PageHeader title={t('cand_btnTackSeal')} subtitle={t('cand_labelsSubtitle', { printable: results.length, searched: totalMatched })} />

      <SectionCard noMargin>
        <Space style={{ marginBottom: space.md }} className="no-print">
          <Button type="primary" icon={<PrinterOutlined />} onClick={() => confirmPrint({ t, detail: t('cand_printConfirm', { count: results.length }), onOk: () => window.print() })}>
            {t('print')}
          </Button>
        </Space>

        {results.length === 0 ? (
          <Empty description={t('noResults')} />
        ) : (
          <div className="label-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: space.md }}>
            {results.map(r => {
              const addressLines = packAddressLines([r.guarantor.prefecture, r.guarantor.city, r.guarantor.street]);
              return (
                <div key={r.examNo} className="label-cell" style={{ border: '1px dashed #bbb', padding: space.sm, fontSize: 12, lineHeight: 1.5 }}>
                  <div>〒{r.guarantor.postalCode}</div>
                  {addressLines.map((line, i) => <div key={i}>{line}</div>)}
                  <div style={{ marginTop: 4 }}>{r.guarantor.lastName} {r.guarantor.firstName} {t('cand_guarantorSuffix')}</div>
                  <div>{r.lastName} {r.firstName}</div>
                  <div>{examDeptLabel(r)} / {t('cand_deptAbbrevGeneral')}</div>
                  <div>{t('cand_colExamNo')}: {r.examNo}</div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          .label-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .label-cell { border: none !important; page-break-inside: avoid; }
        }
      `}</style>
    </div>
  );
}
