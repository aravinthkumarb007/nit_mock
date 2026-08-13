import React, { useMemo, useState } from 'react';
import { Form, Input, Select, Button, Row, Col, Space, Typography, Divider, Table, Tag, message } from 'antd';
import { SearchOutlined, ClearOutlined, PrinterOutlined, FileTextOutlined, PictureOutlined, PlusOutlined, TableOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import {
  mockDb,
  UNDERGRAD_EXAM_TYPE_MASTER,
  UNDERGRAD_EXAM_DEPT_MASTER,
  GRAD_EXAM_TYPE_MASTER,
  GRAD_EXAM_DEPT_MASTER,
} from '../../services/mockData';
import { useLanguage } from '../../i18n';
import { confirmPrint } from '../../utils/confirm';
import SectionCard from '../StudentInfo/components/SectionCard';
import PageHeader from '../StudentInfo/components/PageHeader';
import { space } from '../StudentInfo/components/tokens';
import {
  DEFAULT_CRITERIA,
  CURRENT_PROCESSING_YEAR,
  CURRENT_PROCESSING_TERM,
  criteriaFromSearchParams,
  criteriaToSearchParams,
  filterCandidates,
  countCandidates,
  decodeExamNo,
} from './candidateSearch';

const { Text } = Typography;

// R201 (【合格者登録】合格者検索・一覧) — Screen 1 (Search Form) + Screen 2
// (Results table + 8 buttons), combined at one route per the same pattern
// used for Scholarships (R228): all 12 search fields (P03-P14; P01/P02 are
// plain read-only text displays of the master's current year/term, not
// inputs) travel in the URL query string so any of the 6 drill-through
// destinations can be opened directly by link and rerun the identical
// search.
//
// PREVIOUSLY: this whole screen was a simple 2-tab utility (a Roster list
// with only 2 search fields + a CSV-import tab that populated a staging
// table and a "Run Promotion" button that converted candidates straight
// into students). NEITHER the CSV import NOR the promotion workflow exists
// anywhere in R201's own design — src/businessRules/studentInfo.js already
// flagged this as a confirmed scope discrepancy against the client's own
// master screen list (rows 27, 29-39: "Not included in the migration").
// Per this rebuild's brief ("update entirely based on R201's design"), both
// have been REMOVED rather than preserved alongside the real R201 screen —
// see businessRules/candidates.js for the full note on what was removed
// and why.

const TERM_OPTIONS = ['4月', '10月'];

export default function CandidatesSearch() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const criteria = useMemo(() => criteriaFromSearchParams(searchParams), [searchParams]);
  const [form, setForm] = useState(criteria);
  const [hasSearched, setHasSearched] = useState(() => searchParams.has('searched'));

  const allCandidates = useMemo(() => mockDb.getCandidates(), []);
  const filtered = useMemo(
    () => (hasSearched ? filterCandidates(allCandidates, criteria) : []),
    [hasSearched, allCandidates, criteria]
  );
  const resultCount = countCandidates(filtered);

  const setField = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  // 【別紙】受験番号採番ロジック "下記項目は学生分類CDと連動する": P05/P06's
  // entire option list swaps depending on P04 — undergrad reads from
  // 010_TBL_受験番号入試区分 / 010_TBL_受験番号受験学科, everyone else reads
  // from 010_TBL_大学院受験番号入試区分 / 001_TBL_学科. Changing P04 clears
  // P05/P06 since a code from one table is meaningless in the other.
  const isUndergrad = form.studentClassCd === '1';
  const examTypeOptions = isUndergrad ? UNDERGRAD_EXAM_TYPE_MASTER : GRAD_EXAM_TYPE_MASTER;
  const examDeptOptions = isUndergrad ? UNDERGRAD_EXAM_DEPT_MASTER : GRAD_EXAM_DEPT_MASTER;

  const setStudentClass = (v) => {
    setForm(prev => ({ ...prev, studentClassCd: v, examTypeCd: '', examDeptCd: '' }));
  };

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

  // ドリルスルー定義 D01/D03-D08: every destination re-passes 全パラメータ
  // (all current parameters) — "処理年度表示の場合はマスタの処理年度と入学時期"
  // (when in master-display mode, pass the MASTER's year/term, not blank
  // ones), so a receiving screen can always filter correctly even in
  // yearChangeMode '0'. AM104/AM117 etc. mark every one of these "新しいウ
  // インドウで開く" (○) — opens in a new window, matching R228's identical
  // rule for its own 6 buttons.
  const buildQuery = () => {
    const params = { ...form };
    if (params.yearChangeMode !== '1') {
      params.year = CURRENT_PROCESSING_YEAR;
      params.term = CURRENT_PROCESSING_TERM;
    }
    return new URLSearchParams(criteriaToSearchParams(params)).toString();
  };

  const openInNewWindow = (path) => {
    window.open(`${path}?${buildQuery()}`, '_blank');
  };

  // D02 (【合格者登録】合格者調査票（新規）): "- | - | - | ○" — the ONE
  // drill-through that passes NO parameters at all, since it's registering
  // a brand-new candidate that doesn't exist yet.
  const openNewRegistration = () => {
    window.open('/candidates/new', '_blank');
  };

  const columns = [
    { title: t('cand_colYear'), dataIndex: 'year', key: 'year', width: 80 },
    { title: t('cand_colTerm'), dataIndex: 'term', key: 'term', width: 80 },
    {
      title: t('cand_colStudentClass'), dataIndex: 'studentClassCd', key: 'studentClassCd', width: 110,
      // 03. レポート設計(検索結果) R05: 学生分類CD=0のデータは表示対象外 — already
      // enforced by passesAlwaysOnFilters in candidateSearch.js, so every row
      // reaching this table is guaranteed non-zero.
      render: (cd) => cd === 1 ? `1 ${t('sch_undergraduate')}` : `2 ${t('sch_graduate')}`,
    },
    {
      title: t('cand_colExamType'), key: 'examType', width: 200,
      render: (_, r) => {
        const opts = r.studentClassCd === 1 ? UNDERGRAD_EXAM_TYPE_MASTER : GRAD_EXAM_TYPE_MASTER;
        const found = opts.find(o => o.code === r.examTypeCd);
        return found ? `${found.code} ${found.label}` : r.examTypeCd;
      },
    },
    { title: t('cand_colExamNo'), dataIndex: 'examNo', key: 'examNo', width: 110 },
    { title: t('cand_colFullNameKanji'), key: 'nameKanji', width: 160, render: (_, r) => `${r.lastName} ${r.firstName}` },
    { title: t('cand_colFullNameKana'), key: 'nameKana', width: 180, render: (_, r) => `${r.lastNameKana} ${r.firstNameKana}` },
    {
      title: t('cand_colExamDept'), key: 'examDept', width: 220,
      render: (_, r) => {
        // R201 §2021/2/21リリース note: for 学生分類CD=1 (undergrad), 学科
        // resolves via 010_TBL_受験番号受験学科, not 001_TBL_学科 directly.
        const opts = r.studentClassCd === 1 ? UNDERGRAD_EXAM_DEPT_MASTER : GRAD_EXAM_DEPT_MASTER;
        const found = opts.find(o => o.code === r.examDeptCd);
        return found ? `${found.code} ${found.label}` : r.examDeptCd;
      },
    },
    { title: t('cand_colProcessingCategory'), dataIndex: 'processingCategory', key: 'processingCategory', width: 110 },
    { title: t('cand_colDataProcessing'), dataIndex: 'dataProcessing', key: 'dataProcessing', width: 110 },
    {
      title: t('cand_colDecline'), dataIndex: 'declineFlag', key: 'declineFlag', width: 100,
      render: (f) => f === '1' ? <Tag color="red">{t('cand_declined')}</Tag> : <Tag color="green">{t('cand_notDeclined')}</Tag>,
    },
  ];

  return (
    <div>
      <PageHeader title={t('cand_title')} subtitle={t('cand_subtitle')} />

      <SectionCard title={t('cand_filterTitle')}>
        <Form layout="vertical">
          <Row gutter={[24, 8]}>
            <Col xs={24} md={12}>
              {/* R01/R02 (テキスト表示, no input): the master's CURRENT
                  processing year/term, always visible for context. */}
              <Form.Item label={t('cand_currentProcessingYear')}>
                <Input value={`${CURRENT_PROCESSING_YEAR} / ${CURRENT_PROCESSING_TERM}`} disabled />
              </Form.Item>

              {/* P03 処理年度設定変更 — radio: 0 = use the master's current
                  year/term as-is (P13/P14 disabled), 1 = type your own. */}
              <Form.Item label={t('cand_yearChangeMode')} required>
                <Select value={form.yearChangeMode} onChange={v => setField('yearChangeMode', v)}>
                  <Select.Option value="0">0 {t('cand_yearChangeModeShow')}</Select.Option>
                  <Select.Option value="1">1 {t('cand_yearChangeModeChange')}</Select.Option>
                </Select>
              </Form.Item>

              {form.yearChangeMode === '1' && (
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item label={t('cand_year')}>
                      <Input value={form.year} onChange={e => setField('year', e.target.value)} placeholder="2026" />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item label={t('cand_term')}>
                      <Select value={form.term} onChange={v => setField('term', v)} allowClear>
                        {TERM_OPTIONS.map(term => <Select.Option key={term} value={term}>{term}</Select.Option>)}
                      </Select>
                    </Form.Item>
                  </Col>
                </Row>
              )}

              {/* P04 学生分類 — drives which tables P05/P06 read from. */}
              <Form.Item label={t('cand_studentClass')}>
                <Select value={form.studentClassCd} onChange={setStudentClass} allowClear placeholder={t('cand_selectPlaceholder')}>
                  <Select.Option value="1">1 {t('sch_undergraduate')}</Select.Option>
                  <Select.Option value="2">2 {t('sch_graduate')}</Select.Option>
                </Select>
              </Form.Item>

              {/* P05 入試区分 — activated regardless of P04 per the appendix
                  ("学生分類CDが1の場合のみ活性化する" / "1以外の場合のみ活性化する"
                  applies to WHICH TABLE loads, not whether the field itself is
                  usable), so this is always enabled, just backed by a
                  different list depending on isUndergrad. */}
              <Form.Item label={isUndergrad ? t('cand_examTypeUndergrad') : t('cand_examTypeGrad')}>
                <Select value={form.examTypeCd} onChange={v => setField('examTypeCd', v)} allowClear placeholder={t('cand_selectPlaceholder')}>
                  {examTypeOptions.map(o => <Select.Option key={o.code} value={o.code}>{o.code} {o.label}</Select.Option>)}
                </Select>
              </Form.Item>

              <Form.Item label={isUndergrad ? t('cand_examDeptUndergrad') : t('cand_examDeptGrad')}>
                <Select value={form.examDeptCd} onChange={v => setField('examDeptCd', v)} allowClear placeholder={t('cand_selectPlaceholder')}>
                  {examDeptOptions.map(o => <Select.Option key={o.code} value={o.code}>{o.code} {o.label}</Select.Option>)}
                </Select>
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              {/* P07 辞退 */}
              <Form.Item label={t('cand_declineFlag')}>
                <Select value={form.declineFlag} onChange={v => setField('declineFlag', v)}>
                  <Select.Option value="">{' '}</Select.Option>
                  <Select.Option value="1">1 {t('cand_declined')}</Select.Option>
                  <Select.Option value="0">0 {t('cand_notDeclined')}</Select.Option>
                </Select>
              </Form.Item>

              {/* P08/P09 氏名姓・氏名名(半角ｶﾅ) — two independent boxes. */}
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label={t('cand_lastNameKana')}>
                    <Input value={form.lastNameKana} onChange={e => setField('lastNameKana', e.target.value)} placeholder="ｼﾞﾀｲ" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label={t('cand_firstNameKana')}>
                    <Input value={form.firstNameKana} onChange={e => setField('firstNameKana', e.target.value)} placeholder="ｼﾞﾞﾀﾞｹ" />
                  </Form.Item>
                </Col>
              </Row>

              {/* P10 受験番号 */}
              <Form.Item label={t('cand_examNo')}>
                <Input value={form.examNo} onChange={e => setField('examNo', e.target.value)} placeholder="011001" />
              </Form.Item>

              {/* P11/P12 処理区分・データ処理 */}
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label={t('cand_processingCategory')}>
                    <Input value={form.processingCategory} onChange={e => setField('processingCategory', e.target.value)} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label={t('cand_dataProcessing')}>
                    <Input value={form.dataProcessing} onChange={e => setField('dataProcessing', e.target.value)} />
                  </Form.Item>
                </Col>
              </Row>
            </Col>
          </Row>

          <Divider />

          <Row justify="end">
            <Space wrap>
              <Button icon={<ClearOutlined />} onClick={clearSearch}>{t('reset')}</Button>
              {/* B01/B08 検索 — "画面上で入力した項目の検索結果を表示（入力しなかった
                  場合は全件表示）": a blank search shows every record, exactly
                  like the Scholarships/Student Search screens' own "no
                  filters -> full roster" rule. */}
              <Button type="primary" icon={<SearchOutlined />} onClick={runSearch}>{t('search')}</Button>
            </Space>
          </Row>
        </Form>
      </SectionCard>

      {hasSearched && (
        <SectionCard title={t('cand_resultTitle')} noMargin style={{ marginTop: space.lg }}>
          <div style={{ textAlign: 'center', padding: `${space.sm}px 0` }}>
            <Text style={{ fontSize: 15 }}>
              {resultCount === 0 ? t('noResults') : t('cand_resultCount', { count: resultCount })}
            </Text>
          </div>

          <Divider style={{ margin: `${space.sm}px 0` }} />

          <Row justify="center" style={{ marginBottom: space.md }}>
            <Space wrap size="middle">
              <Button icon={<PlusOutlined />} onClick={openNewRegistration}>
                B01 {t('cand_btnNewRegistration')}
              </Button>
              <Button icon={<FileTextOutlined />} onClick={() => openInNewWindow('/candidates/survey/both')}>
                B02 {t('cand_btnSurveyBoth')}
              </Button>
              <Button icon={<FileTextOutlined />} onClick={() => openInNewWindow('/candidates/survey/student')}>
                B03 {t('cand_btnSurveyStudent')}
              </Button>
              <Button icon={<FileTextOutlined />} onClick={() => openInNewWindow('/candidates/survey/guarantor')}>
                B04 {t('cand_btnSurveyGuarantor')}
              </Button>
              <Button icon={<PrinterOutlined />} onClick={() => openInNewWindow('/candidates/list-print')}>
                B05 {t('cand_btnListPrint')}
              </Button>
              <Button icon={<PrinterOutlined />} onClick={() => openInNewWindow('/candidates/labels')}>
                B06 {t('cand_btnTackSeal')}
              </Button>
              <Button icon={<PictureOutlined />} onClick={() => openInNewWindow('/candidates/photos')}>
                B07 {t('cand_btnPhotoInquiry')}
              </Button>
            </Space>
          </Row>

          <Table
            columns={columns}
            dataSource={filtered}
            rowKey="examNo"
            size="small"
            bordered
            scroll={{ x: 1400 }}
            pagination={{ pageSize: 10 }}
            locale={{ emptyText: t('noResults') }}
          />
        </SectionCard>
      )}
    </div>
  );
}
