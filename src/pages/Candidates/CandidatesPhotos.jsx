import React, { useMemo } from 'react';
import { Typography, Empty, Divider } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { mockDb, UNDERGRAD_EXAM_TYPE_MASTER, GRAD_EXAM_TYPE_MASTER } from '../../services/mockData';
import { useLanguage } from '../../i18n';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';
import { space } from '../StudentInfo/components/tokens';
import { criteriaFromSearchParams, filterCandidates } from './candidateSearch';

const { Text, Title } = Typography;

// R201 — B07 写真照会, drill-through D08. 03. レポート設計(学生顔写真) sheet:
// "※入試区分CDで改ページ" — page breaks by Exam Type, so results are grouped
// under an "CD付入試区分" (code + label) heading per group rather than shown
// as one flat list. R05/R02 顔写真: a static file path convention
// ('../Reportimages/students/' + 表示学籍番号 + '.jpg') — same "no DB BLOB,
// no documented missing-file fallback" pattern already flagged for the
// Student module's Photo Inquiry screen (R218) in businessRules/
// studentInfo.js. Candidates have no assigned student ID yet (they aren't
// students until B01/promotion), so this mock keys the placeholder image
// off examNo instead, with that substitution called out explicitly rather
// than silently implied.
export default function CandidatesPhotos() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const criteria = useMemo(() => criteriaFromSearchParams(searchParams), [searchParams]);

  const allCandidates = useMemo(() => mockDb.getCandidates(), []);
  const results = useMemo(() => filterCandidates(allCandidates, criteria), [allCandidates, criteria]);

  const groups = useMemo(() => {
    const map = new Map();
    results.forEach(r => {
      const key = `${r.studentClassCd}|${r.examTypeCd}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    });
    return [...map.entries()].map(([key, rows]) => {
      const [studentClassCd, examTypeCd] = key.split('|');
      const opts = Number(studentClassCd) === 1 ? UNDERGRAD_EXAM_TYPE_MASTER : GRAD_EXAM_TYPE_MASTER;
      const label = opts.find(o => o.code === examTypeCd)?.label || examTypeCd;
      return { key, heading: `${examTypeCd} ${label}`, rows };
    });
  }, [results]);

  return (
    <div>
      <PageHeader title={t('cand_btnPhotoInquiry')} subtitle={t('cand_photosSubtitle', { count: results.length })} />

      <SectionCard noMargin>
        {results.length === 0 ? (
          <Empty description={t('noResults')} />
        ) : (
          groups.map((g, gi) => (
            <div key={g.key} style={{ marginBottom: space.lg, pageBreakAfter: gi < groups.length - 1 ? 'always' : 'auto' }}>
              <Title level={5}>{g.heading}</Title>
              <Divider style={{ margin: `${space.xs}px 0 ${space.sm}px` }} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: space.md }}>
                {g.rows.map(r => (
                  <div key={r.examNo} style={{ textAlign: 'center' }}>
                    <div style={{ width: 100, height: 120, margin: '0 auto', background: '#e6f7ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <UserOutlined style={{ fontSize: 32, color: 'var(--color-primary)' }} />
                    </div>
                    <Text style={{ fontSize: 12, display: 'block', marginTop: 4 }}>{r.examNo}</Text>
                    <Text style={{ fontSize: 12, display: 'block' }}>{r.lastName} {r.firstName}</Text>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </SectionCard>
    </div>
  );
}
