// R201 (【合格者登録】合格者検索・一覧) — shared search-criteria codec + filter
// engine used by the Search screen and every drill-through destination (New
// Registration, Survey PDF x3, List Print, Tack Seal, Photo Inquiry), so all
// 14 search fields travel in the URL query string and any screen opened by
// direct link reruns the exact same filter — same pattern as
// scholarshipSearch.js for the Scholarships (R228) rebuild.
//
// This file has NO React/UI code — it is pure data logic, kept separate so
// CandidatesSearch.jsx / CandidatesSurvey.jsx / CandidatesListPrint.jsx /
// CandidatesLabels.jsx / CandidatesPhotos.jsx can each read+filter
// identically.

import { decodeExamNo } from '../../services/mockData';

// Field keys match the URL query-string parameter names. P01-P14 numbers
// noted in comments for cross-reference with 02. プロンプト設計.
export const SEARCH_PARAM_KEYS = [
  'yearChangeMode',    // P03 処理年度設定変更 (0 = use master's current year/term, 1 = type your own)
  'year',              // P13/PRM_年度 (only meaningful when yearChangeMode = '1')
  'term',              // P14/PRM_入学時期 (only meaningful when yearChangeMode = '1')
  'studentClassCd',     // P04 学生分類
  'examTypeCd',        // P05 入試区分 — source table depends on studentClassCd (see decode below)
  'examDeptCd',         // P06 受験学科／専攻学科 — source table depends on studentClassCd
  'declineFlag',        // P07 辞退
  'lastNameKana',       // P08 氏名姓(半角ｶﾅ)
  'firstNameKana',      // P09 氏名名(半角ｶﾅ)
  'examNo',             // P10 受験番号
  'processingCategory', // P11 処理区分
  'dataProcessing',     // P12 データ処理
];

// 01. レポート概要 / 02. プロンプト設計: R01/R02 (年度・入学時期) display the
// MASTER's current processing year/term by default — P03 lets the user
// override with their own P13/P14 values instead. No field defaults to a
// non-blank filter value otherwise; every other field is optional and opens
// empty, matching R201's own "検索" button note: "入力しなかった場合は全件表示"
// (if nothing is entered, show every record).
export const DEFAULT_CRITERIA = {
  yearChangeMode: '0',
  year: '',
  term: '',
  studentClassCd: '',
  examTypeCd: '',
  examDeptCd: '',
  declineFlag: '',
  lastNameKana: '',
  firstNameKana: '',
  examNo: '',
  processingCategory: '',
  dataProcessing: '',
};

// The processing year/term the master table is currently set to — stands in
// for 010_TBL_合格者調査票_処理年度設定, which this mock does not model as its
// own editable table. Used whenever yearChangeMode = '0'.
export const CURRENT_PROCESSING_YEAR = '2026';
export const CURRENT_PROCESSING_TERM = '4月';

export function criteriaFromSearchParams(params) {
  const get = (key) => (params.get ? params.get(key) : params[key]) ?? undefined;
  return {
    yearChangeMode: get('yearChangeMode') ?? DEFAULT_CRITERIA.yearChangeMode,
    year: get('year') ?? DEFAULT_CRITERIA.year,
    term: get('term') ?? DEFAULT_CRITERIA.term,
    studentClassCd: get('studentClassCd') ?? DEFAULT_CRITERIA.studentClassCd,
    examTypeCd: get('examTypeCd') ?? DEFAULT_CRITERIA.examTypeCd,
    examDeptCd: get('examDeptCd') ?? DEFAULT_CRITERIA.examDeptCd,
    declineFlag: get('declineFlag') ?? DEFAULT_CRITERIA.declineFlag,
    lastNameKana: get('lastNameKana') ?? DEFAULT_CRITERIA.lastNameKana,
    firstNameKana: get('firstNameKana') ?? DEFAULT_CRITERIA.firstNameKana,
    examNo: get('examNo') ?? DEFAULT_CRITERIA.examNo,
    processingCategory: get('processingCategory') ?? DEFAULT_CRITERIA.processingCategory,
    dataProcessing: get('dataProcessing') ?? DEFAULT_CRITERIA.dataProcessing,
  };
}

export function criteriaToSearchParams(criteria) {
  const out = {};
  if (criteria.yearChangeMode && criteria.yearChangeMode !== DEFAULT_CRITERIA.yearChangeMode) out.yearChangeMode = criteria.yearChangeMode;
  if (criteria.year) out.year = criteria.year;
  if (criteria.term) out.term = criteria.term;
  if (criteria.studentClassCd) out.studentClassCd = criteria.studentClassCd;
  if (criteria.examTypeCd) out.examTypeCd = criteria.examTypeCd;
  if (criteria.examDeptCd) out.examDeptCd = criteria.examDeptCd;
  if (criteria.declineFlag) out.declineFlag = criteria.declineFlag;
  if (criteria.lastNameKana) out.lastNameKana = criteria.lastNameKana;
  if (criteria.firstNameKana) out.firstNameKana = criteria.firstNameKana;
  if (criteria.examNo) out.examNo = criteria.examNo;
  if (criteria.processingCategory) out.processingCategory = criteria.processingCategory;
  if (criteria.dataProcessing) out.dataProcessing = criteria.dataProcessing;
  return out;
}

// フィルタ #1: 学生分類CD<>0 is always enforced (excludes an unused "0" class
// that has no meaning in this app's 2-value model), and フィルタ #14:
// 最新フラグ=1 OR 最新フラグ is null on the department master — approximated
// here as "no department-validity filtering" since this mock's department
// list has no 最新フラグ/validity-window field at all (same known gap
// already flagged for the Student module's Department dropdown).
function passesAlwaysOnFilters(record) {
  return record.studentClassCd !== 0;
}

// 03. レポート設計(検索結果) フィルタ #10-13: when yearChangeMode ('0') is
// selected, the record must match the MASTER's current year+term exactly
// (not the typed P13/P14 boxes, which are disabled/ignored in that mode);
// when yearChangeMode is '1', the record must match the typed P13/P14
// values instead. This mirrors the spec's own either/or filter pairs
// (#10/#12 for year, #11/#13 for term) rather than collapsing them into one
// simpler rule.
function matchesYearTerm(record, criteria) {
  if (criteria.yearChangeMode === '1') {
    if (criteria.year && record.year !== criteria.year) return false;
    if (criteria.term && record.term !== criteria.term) return false;
    return true;
  }
  return record.year === CURRENT_PROCESSING_YEAR && record.term === CURRENT_PROCESSING_TERM;
}

// The full filter engine, matching 02. プロンプト設計 P04-P14 and
// 03. レポート設計(検索結果) フィルタ 1-9 exactly. No `students` param is
// needed here (unlike scholarshipSearch.js) since every filterable field
// lives directly on the candidate/survey record itself.
export function filterCandidates(allCandidates, criteria) {
  return allCandidates.filter(record => {
    if (!passesAlwaysOnFilters(record)) return false;
    if (!matchesYearTerm(record, criteria)) return false;

    // P04 学生分類 (Student Class) — optional. Also gates which of P05/P06's
    // two source tables applies, per 【別紙】受験番号採番ロジック's
    // "下記項目は学生分類CDと連動する" note — enforced in the UI layer
    // (which table's options are shown), not here; here it is a plain
    // equality filter like every other optional field.
    if (criteria.studentClassCd && String(record.studentClassCd) !== String(criteria.studentClassCd)) return false;

    // P05 入試区分 (Exam Type) — optional. Matches the RAW stored code,
    // regardless of which of the two master tables it came from (the UI
    // layer is responsible for only offering the codes valid for the
    // currently-selected student class).
    if (criteria.examTypeCd && record.examTypeCd !== criteria.examTypeCd) return false;

    // P06 受験学科／専攻学科 (Dept/Major applied to) — optional, same
    // raw-code-match approach as P05.
    if (criteria.examDeptCd && record.examDeptCd !== criteria.examDeptCd) return false;

    // P07 辞退 (Declined) — optional. '1' = declined only, '0' = exclude
    // declined, blank = no filter.
    if (criteria.declineFlag === '1' && record.declineFlag !== '1') return false;
    if (criteria.declineFlag === '0' && record.declineFlag === '1') return false;

    // P08/P09 氏名姓・氏名名(半角ｶﾅ) — optional, independent partial-match
    // boxes (フィルタ #5/#6 — contains, not exact).
    if (criteria.lastNameKana && !(record.lastNameKana || '').includes(criteria.lastNameKana)) return false;
    if (criteria.firstNameKana && !(record.firstNameKana || '').includes(criteria.firstNameKana)) return false;

    // P10 受験番号 (Exam Number) — optional, partial match (フィルタ #7).
    if (criteria.examNo && !(record.examNo || '').includes(criteria.examNo)) return false;

    // P11/P12 処理区分・データ処理 — optional, partial match (フィルタ #8/#9).
    if (criteria.processingCategory && !(record.processingCategory || '').includes(criteria.processingCategory)) return false;
    if (criteria.dataProcessing && !(record.dataProcessing || '').includes(criteria.dataProcessing)) return false;

    return true;
  });
}

// 03. レポート設計(検索結果) R01: count( [受験番号] for {年度,入学時期,学生分類CD,受験番号} )
// — counts distinct (year, term, studentClassCd, examNo) combinations, not
// plain row count. Since each candidate record in this mock's data model
// already has a unique examNo within a given year/term/class, this is
// equivalent to the filtered array's length, but kept as a named helper so
// the exact counting rule is documented at the call site.
export function countCandidates(filteredCandidates) {
  const seen = new Set();
  filteredCandidates.forEach(r => seen.add(`${r.year}|${r.term}|${r.studentClassCd}|${r.examNo}`));
  return seen.size;
}

// Convenience re-export so screens don't need to import decodeExamNo from
// two different modules.
export { decodeExamNo };
