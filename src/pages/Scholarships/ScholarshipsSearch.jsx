import React, { useMemo, useState } from 'react';
import { Form, Input, Select, Button, Row, Col, Space, Typography, Checkbox, Divider, message } from 'antd';
import { SearchOutlined, ClearOutlined, FileExcelOutlined, PrinterOutlined, TableOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  mockDb,
  SCHOLARSHIP_NAME_MASTER,
  IRREGULARITY_FLAG_MASTER,
} from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';
import { space } from '../StudentInfo/components/tokens';
import {
  DEFAULT_CRITERIA,
  criteriaFromSearchParams,
  criteriaToSearchParams,
  filterScholarships,
  countAwards,
} from './scholarshipSearch';
import { exportScholarshipsToExcel } from './scholarshipExcel';

const { Text } = Typography;

// R228 (【学生支援課】奨学金（検索・一覧・更新）) — Screen 1 (Search Form).
// Note.md §2.1: ALL 12 fields are optional, only P07 (Enrollment Status)
// has a default. §2.5: two filters are always on and never shown as fields
// (enforced in scholarshipSearch.js, not here). §3: pressing Search shows
// ONLY a count + 6 buttons on Screen 2 — no result table on this route.
//
// PREVIOUSLY: this whole 3-screen flow lived as in-memory view-switching
// inside a single Scholarships.jsx with no URL routing at all, so a screen
// could never be opened by direct link and the "6 buttons open in a new
// window" rule (§3) had no real place to attach to. Rebuilt as 3 real
// routes (/scholarships/search, /scholarships/labels/:mode,
// /scholarships/update) with the 12 search values carried in the URL query
// string per §1, so every button below can open its target in a genuine new
// browser tab/window with the same criteria attached.

// Department options limited to the 3 codes that actually exist in the
// current mock student data (M/E/I) — see the parallel, already-documented
// gap in src/businessRules/studentInfo.js for the Student module's Search
// screen: production needs a live, DB-driven "current departments only"
// list (P02's 最新フラグ=1 rule), not a hardcoded array. Not fabricating
// additional department codes here just to look more complete.
const DEPT_OPTIONS = [
  { code: '', name: ' ' },
  { code: 'M', name: 'M 機械工学科' },
  { code: 'E', name: 'E 電気電子工学科' },
  { code: 'I', name: 'I 情報メディア工学科' },
];

const GRADE_OPTIONS = ['1', '2', '3', '4'];

export default function ScholarshipsSearch() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const criteria = useMemo(() => criteriaFromSearchParams(searchParams), [searchParams]);
  const [form, setForm] = useState(criteria);
  const [hasSearched, setHasSearched] = useState(() => searchParams.toString().length > 0 || searchParams.has('searched'));

  const students = useMemo(() => mockDb.getStudents(), []);
  const allScholarships = useMemo(() => (mockDb.getScholarships ? mockDb.getScholarships() : []), []);

  const filtered = useMemo(
    () => (hasSearched ? filterScholarships(allScholarships, students, criteria) : []),
    [hasSearched, allScholarships, students, criteria]
  );
  const awardCount = countAwards(filtered);

  const setField = (key, val) => setForm(prev => ({ ...prev, [key]: val }));
  const toggleGrade = (g) => setField('grades', form.grades.includes(g) ? form.grades.filter(x => x !== g) : [...form.grades, g]);
  const toggleExclude = (s) => setField('excludeStatuses', form.excludeStatuses.includes(s) ? form.excludeStatuses.filter(x => x !== s) : [...form.excludeStatuses, s]);

  // Pushes the current form state into the URL (so the screen is now a
  // shareable link per §1) and marks that a search has been run, which is
  // what reveals Screen 2 (the count + 6 buttons).
  const runSearch = () => {
    const params = criteriaToSearchParams(form);
    params.searched = '1';
    setSearchParams(params);
    setHasSearched(true);
  };

  const clearSearch = () => {
    setForm(DEFAULT_CRITERIA);
    setSearchParams({});
    setHasSearched(false);
  };

  // §3: "Each button re-runs the same search with the same values" and
  // "ALL SIX OPEN IN A NEW WINDOW." Every button here builds the query
  // string from the CURRENT on-screen form (not the possibly-stale URL), so
  // clicking straight from the form without pressing Search first still
  // sends the right criteria — matching the doc's B01-B06 behavior of each
  // button independently re-running the search.
  const buildQuery = () => new URLSearchParams(criteriaToSearchParams(form)).toString();

  const openInNewWindow = (path) => {
    window.open(`${path}?${buildQuery()}`, '_blank');
  };

  // B01 — unlike B02-B06 (which open a preview/edit screen in a new window),
  // Excel export per §3/§5 is a direct file download, so there is no
  // "/scholarships/labels/excel" route to open — this re-runs the search
  // against the CURRENT form values and writes the file immediately,
  // matching "each button re-runs the same search" without needing a
  // dedicated screen for a format that has no on-screen preview anyway.
  const handleExcelExport = () => {
    confirmPrint({
      t,
      detail: t('exportExcelDetail'),
      onOk: () => {
        const list = filterScholarships(allScholarships, students, form);
        if (list.length === 0) {
          message.warning(t('sch_zeroResults'));
        }
        const filename = exportScholarshipsToExcel(list);
        message.success(t('sch_exportSuccess', { filename }));
      },
    });
  };

  return (
    <div>
      <PageHeader
        title={t('sch_title')}
        subtitle={t('sch_subtitle')}
      />

      <SectionCard title={t('sch_filterTitle')}>
        <Form layout="vertical">
          <Row gutter={[24, 8]}>
            <Col xs={24} md={12}>
              {/* P01 学生分類 — cascades into P02 per Note.md §2.3. Changing
                  this does not need to clear P02 in this mock since the
                  department list here isn't actually filtered by class yet
                  (no per-class department master exists) — documented as a
                  known simplification rather than faked with fabricated
                  cross-filtering data. */}
              <Form.Item label={t('sch_studentClass')}>
                <Select value={form.studentClass} onChange={v => setField('studentClass', v)} placeholder={t('sch_selectPlaceholder')} allowClear>
                  <Select.Option value="1">1 {t('sch_undergraduate')}</Select.Option>
                  <Select.Option value="2">2 {t('sch_graduate')}</Select.Option>
                </Select>
              </Form.Item>

              <Form.Item label={t('sch_department')}>
                <Select value={form.deptCode} onChange={v => setField('deptCode', v)}>
                  {DEPT_OPTIONS.map(d => <Select.Option key={d.code} value={d.code}>{d.name}</Select.Option>)}
                </Select>
              </Form.Item>

              <Form.Item label={t('sch_grade')}>
                <Space wrap>
                  {GRADE_OPTIONS.map(g => (
                    <Checkbox key={g} checked={form.grades.includes(g)} onChange={() => toggleGrade(g)}>
                      {t('sch_gradeN', { grade: g })}
                    </Checkbox>
                  ))}
                </Space>
              </Form.Item>

              <Form.Item label={t('sch_studentId')} extra={t('sch_studentIdHint')}>
                <Input placeholder="1260001, 1260002" value={form.studentId} onChange={e => setField('studentId', e.target.value)} />
              </Form.Item>

              <Form.Item label={t('sch_scholarshipName')}>
                <Select
                  value={form.scholarshipName}
                  onChange={v => setField('scholarshipName', v)}
                  showSearch
                  optionFilterProp="children"
                  placeholder={t('sch_selectPlaceholder')}
                >
                  {SCHOLARSHIP_NAME_MASTER.map(n => <Select.Option key={n} value={n === ' ' ? '' : n}>{n === ' ' ? ' ' : n}</Select.Option>)}
                </Select>
              </Form.Item>

              {/* P06 給付支援区分 — ⚠ shown per the documented screen layout,
                  but per Note.md §2.2/§11 item 7 this field has NO filter
                  effect anywhere in the source design. Kept as a plain text
                  box that does nothing on submit, matching the doc exactly
                  rather than inventing a filter behavior that was never
                  specified. */}
              <Form.Item label={t('sch_grantSupportDiv')} extra={t('sch_grantSupportDivHint')}>
                <Input value={form.grantSupportDiv} onChange={e => setField('grantSupportDiv', e.target.value)} />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              {/* P07 — the ONLY field with a default (Enrolled only). */}
              <Form.Item label={t('sch_enrollmentStatus')}>
                <Select value={form.enrollmentStatus} onChange={v => setField('enrollmentStatus', v)}>
                  <Select.Option value="1">1 {t('sch_enrolledOnly')}</Select.Option>
                  <Select.Option value="0">0 {t('sch_notEnrolled')}</Select.Option>
                </Select>
              </Form.Item>

              <Form.Item label={t('sch_remarks')}>
                <Input value={form.remarks} onChange={e => setField('remarks', e.target.value)} />
              </Form.Item>

              {/* P09 種別 — ⚠ Note.md §2.3/§8: the meanings of 1/2/全/半 are
                  never stated in the source design. This is a free-text
                  partial-match box against the RAW stored character, not a
                  dropdown with English labels — do not invent a translation. */}
              <Form.Item label={t('sch_type')} extra={t('sch_typeHint')}>
                <Input value={form.type} onChange={e => setField('type', e.target.value)} placeholder="1 / 2 / 全 / 半" />
              </Form.Item>

              {/* P10 期間 — ONE box, range-overlap search per §2.4. */}
              <Form.Item label={t('sch_period')} extra={t('sch_periodHint')}>
                <Input value={form.period} onChange={e => setField('period', e.target.value)} placeholder="2024/05" />
              </Form.Item>

              <Form.Item label={t('sch_intlFlag')}>
                <Select value={form.intlFlag} onChange={v => setField('intlFlag', v)}>
                  <Select.Option value="">{t('sch_intlAll')}</Select.Option>
                  <Select.Option value="1">1 {t('sch_intlOnly')}</Select.Option>
                  <Select.Option value="0">0 {t('sch_intlExclude')}</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Divider style={{ margin: `${space.sm}px 0` }} orientation="left" plain>
            <Text type="secondary" style={{ fontSize: 12 }}>{t('sch_excludeSectionTitle')}</Text>
          </Divider>
          {/* P12 異動者の表示 — ★ TICKING EXCLUDES, backwards from the usual
              "tick to include" pattern (Note.md §2.3). Kept unticked by
              default since the doc explicitly says it does not state which
              boxes are pre-ticked on page load ("Open them all unticked
              until the client confirms."). */}
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: space.sm }}>
            {t('sch_excludeHint')}
          </Text>
          <Space wrap style={{ marginBottom: space.md }}>
            {IRREGULARITY_FLAG_MASTER.filter(s => s !== ' ').map(s => (
              <Checkbox key={s} checked={form.excludeStatuses.includes(s)} onChange={() => toggleExclude(s)}>
                {s}
              </Checkbox>
            ))}
          </Space>

          <Divider />

          <Row justify="end">
            <Space wrap>
              <Button icon={<ClearOutlined />} onClick={clearSearch}>{t('reset')}</Button>
              <Button type="primary" icon={<SearchOutlined />} onClick={runSearch}>{t('search')}</Button>
            </Space>
          </Row>
        </Form>
      </SectionCard>

      {/* Screen 2 — §3: "YOU GET A COUNT AND SIX BUTTONS. THAT IS ALL."
          No result table here — do not add one. */}
      {hasSearched && (
        <SectionCard title={t('sch_resultTitle')} noMargin style={{ marginTop: space.lg }}>
          <div style={{ textAlign: 'center', padding: `${space.lg}px 0` }}>
            <Text style={{ fontSize: 15 }}>
              {awardCount === 0 ? t('sch_zeroResults') : t('sch_resultCount', { count: awardCount })}
            </Text>
          </div>
          <Divider style={{ margin: `${space.sm}px 0` }} />
          <Row justify="center">
            <Space wrap size="middle">
              <Button icon={<FileExcelOutlined />} style={{ background: '#217645', borderColor: '#217645', color: '#fff' }} onClick={handleExcelExport}>
                B01 {t('sch_btnExcel')}
              </Button>
              <Button icon={<PrinterOutlined />} onClick={() => openInNewWindow('/scholarships/labels/guarantor')}>
                B02 {t('sch_btnGuarantor')}
              </Button>
              <Button icon={<PrinterOutlined />} onClick={() => openInNewWindow('/scholarships/labels/student-address')}>
                B03 {t('sch_btnStudentAddress')}
              </Button>
              <Button icon={<PrinterOutlined />} onClick={() => openInNewWindow('/scholarships/labels/student-name')}>
                B04 {t('sch_btnStudentName')}
              </Button>
              <Button icon={<PrinterOutlined />} onClick={() => openInNewWindow('/scholarships/labels/joint')}>
                B05 {t('sch_btnJoint')}
              </Button>
              <Button type="primary" icon={<TableOutlined />} onClick={() => openInNewWindow('/scholarships/update')}>
                B06 {t('sch_btnUpdate')}
              </Button>
            </Space>
          </Row>
        </SectionCard>
      )}
    </div>
  );
}
