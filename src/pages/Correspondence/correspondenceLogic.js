// Shared business logic for the Correspondence / Dispatch (【日工大通信】発送先)
// screens — sourced from the R231 (search/list) and R232/R233 (new
// registration + update + confirmation) Cognos design workbooks.
//
// This module replaces the previous mock's entirely-fabricated 11-value
// CATEGORY_OPTIONS list with the REAL 16-row 発送分類 (mailing category)
// master (recovered from R231's dropdown screenshot + department-visibility
// callout), and adds the department-based visibility filtering that the
// old mock explicitly documented as missing.

// ---------------------------------------------------------------------------
// 発送分類 (Mailing category) master — 001_TBL_発送分類.
// Codes 5, 12, 14, 15 exist in the master but are explicitly never shown to
// any department (R231 sheet 01 footnote: "5,12,14,15はどの部署にも表示しない")
// — they are omitted here entirely rather than included-but-hidden, since no
// department can ever see them and no screen in either workbook references
// them by number.
// ---------------------------------------------------------------------------
export const CATEGORY_OPTIONS = [
  { value: '1', label: '工業高校（指定校)の校長', labelEn: 'Principal of designated technical high school' },
  { value: '2', label: '工業高校の教員（本学OB）', labelEn: 'Teacher at technical high school (alumnus)' },
  { value: '3', label: '工学系大学の工学部長', labelEn: 'Dean of Engineering (engineering university)' },
  { value: '4', label: '産学交流会', labelEn: 'Industry-academia exchange meeting' },
  { value: '6', label: 'マスコミ関係(新聞・報道)', labelEn: 'Media / press' },
  { value: '7', label: '私立大学の広報課', labelEn: 'PR dept, private university' },
  { value: '8', label: '埼玉県・教育委員会', labelEn: 'Saitama Pref. / Board of Education' },
  { value: '9', label: '近郊市町村役所', labelEn: 'Nearby municipal offices' },
  { value: '10', label: '近郊小中学校長', labelEn: 'Nearby elementary/jr-high principals' },
  { value: '11', label: '定年退職した本学教授', labelEn: 'Retired professors of this university' },
  { value: '13', label: '校外施設（各10部）', labelEn: 'Off-campus facilities (10 copies each)' },
  { value: '22', label: '中学校の教員（本学OB）', labelEn: 'Junior-high teacher (alumnus)' },
  // Aggregate/virtual categories — not real per-recipient rows, they expand
  // to a set of real codes when selected as a SEARCH filter (see
  // expandAggregateCategory below). Kept out of the add/edit-form category
  // dropdown (see FORM_CATEGORY_OPTIONS) since a recipient can't actually be
  // saved under an aggregate code.
  { value: '98', label: '総合企画室（集約：6,7,8,9,10）', labelEn: 'General Planning Office (aggregates 6,7,8,9,10)', aggregate: true },
  { value: '99', label: '総務部（集約：11,13）', labelEn: 'General Affairs Dept (aggregates 11,13)', aggregate: true },
];

// The add/edit form's own category field cannot select an aggregate code —
// R232/R233 confirm 発送分類 there is carried over read-only from the
// originating list screen, but an aggregate is a search-time convenience,
// never itself the classification a saved record holds.
export const FORM_CATEGORY_OPTIONS = CATEGORY_OPTIONS.filter(c => !c.aggregate);

export const CATEGORY_MAP = Object.fromEntries(CATEGORY_OPTIONS.map(o => [o.value, o.label]));
export const CATEGORY_MAP_EN = Object.fromEntries(CATEGORY_OPTIONS.map(o => [o.value, o.labelEn]));

// Categories whose recipient is a high school (shows school-name search +
// school master fields). R231 P07/P08 and R232/R233 I17-I28.
export const HIGH_SCHOOL_CATS = new Set(['1', '2', '22']);
// Categories whose recipient is a company/organization (shows 会社名・学校名
// instead of the school block). R231 P06, R232/R233 I36.
export const COMPANY_CATS = new Set(['3', '4', '6', '7', '8', '9', '10', '11', '13']);
// Categories with graduation-year/department fields (alumni-teacher
// categories only). R232/R233 I29-I32 — shown for 発送分類 2, 22 specifically
// (a strict subset of HIGH_SCHOOL_CATS, not the same set).
export const GRAD_FIELD_CATS = new Set(['2', '22']);

// ---------------------------------------------------------------------------
// Department-based visibility (R231 drawing2.xml callout). Each login
// session is assumed to carry a set of department flags; a department can
// only ever select/see the categories listed for it. 発送分類CD=1 is used as
// a placeholder "current department" selector in this mock (no real
// session/department context exists yet) — see resolveVisibleCategories.
//
// v1.5 (SG-00046) extended 総務課-equivalent behavior to 後援会 (Alumni
// Association) users, but the current (v1.6) design doc's own
// department-flag formula never lists a 後援会FLG explicitly — R231 §7 flags
// this as unconfirmed. Modeled here as its own department sharing the same
// category set as 総務部, consistent with the revision-history intent, but
// documented as an approximation pending confirmation.
// ---------------------------------------------------------------------------
export const DEPARTMENTS = [
  { key: 'entrance_exam', label: '入試室 (Entrance Exam Office)', categories: ['1', '2', '22'] },
  { key: 'industrial_research', label: '工業教育研究所 (Industrial Education Research Institute)', categories: ['1', '2', '22'] },
  { key: 'teacher_training', label: '教職教育センター (Teacher Training Center)', categories: ['1', '2', '22'] },
  { key: 'research_promotion', label: '教育研究推進室 (Education & Research Promotion Office)', categories: ['1', '2', '22'] },
  { key: 'academic_affairs', label: '教務課 (Academic Affairs)', categories: ['3', '4'] },
  { key: 'general_affairs', label: '総務部 (General Affairs Dept)', categories: ['11', '13', '99'] },
  { key: 'alumni_association', label: '後援会 (Alumni Association — approximated, see gap note)', categories: ['11', '13', '99'] },
  { key: 'planning', label: '総合企画室 (General Planning Office)', categories: ['6', '7', '8', '9', '10', '98'] },
  { key: 'system_admin', label: 'システム管理室 (System Administration — sees all categories)', categories: CATEGORY_OPTIONS.map(c => c.value) },
];

export function resolveVisibleCategories(departmentKey) {
  const dept = DEPARTMENTS.find(d => d.key === departmentKey);
  const codes = dept ? dept.categories : DEPARTMENTS.find(d => d.key === 'system_admin').categories;
  return CATEGORY_OPTIONS.filter(c => codes.includes(c.value));
}

// When an aggregate category (98/99) is selected as a search filter, expand
// it to the real underlying codes it aggregates. R231 filter #1 (sheet 03):
// 99 -> (11,13); 98 -> (6,7,8,9,10). Non-aggregate codes pass through
// unchanged. NOTE: R231 §3/§7 flags that other places in the same workbook
// (the department-flag callout, and the sheet-01 overview footnote) state
// slightly different expansions for 99 (one includes literal 99 itself in a
// department's *visible* set, one says "6~11,13,99" as a summary range) —
// this implements the FILTER-level expansion (99->11,13; 98->6-10), which is
// the one explicit change confirmed by revision history v1.3/v1.4.
export function expandAggregateCategory(categoryCd) {
  if (categoryCd === '99') return ['11', '13'];
  if (categoryCd === '98') return ['6', '7', '8', '9', '10'];
  return categoryCd ? [categoryCd] : [];
}

// ---------------------------------------------------------------------------
// Label switching by category (R231 §5, R232/R233 §1).
// ---------------------------------------------------------------------------
export function nameFieldLabel(categoryCd) {
  return categoryCd === '1' ? '校長名 (Principal Name)' : '氏名 (Name)';
}

export function isSchoolCategory(categoryCd) {
  return HIGH_SCHOOL_CATS.has(String(categoryCd));
}
export function isCompanyCategory(categoryCd) {
  return COMPANY_CATS.has(String(categoryCd));
}
export function isGradFieldCategory(categoryCd) {
  return GRAD_FIELD_CATS.has(String(categoryCd));
}

// New-record button suppression — R231 §3: "発送分類99を選択した場合は、
// 新規追加ボタンは表示されない" (when aggregate category 99 is selected, the
// New/Add button is hidden — recipients can't be filed directly under an
// aggregated view).
export function canAddNewUnderCategory(categoryCd) {
  return categoryCd !== '99';
}

// ---------------------------------------------------------------------------
// Sort order (R231 P09/PRM_sort, §5). 3 options; "standard" is a multi-key
// composite (category, prefecture, school code, postal code...), the other
// two are single-key. Implemented directly against the flat recipient shape
// used by mockData's dispatches, using the fields that actually exist there
// (prefCd/prefecture, postalCode) rather than the exact zero-padded Cognos
// concatenation, since no zero-padding convention exists in the mock schema.
// ---------------------------------------------------------------------------
export const SORT_OPTIONS = [
  { value: '0', label: '標準 (Standard — category, prefecture, school, postal code)' },
  { value: '1', label: '郵便番号 (Postal code)' },
  { value: '2', label: '都道府県CD、郵便番号 (Prefecture code, postal code)' },
];

export function sortDispatches(list, sortKey) {
  const sorted = [...list];
  switch (sortKey) {
    case '1':
      return sorted.sort((a, b) => (a.postalCode || '').localeCompare(b.postalCode || ''));
    case '2':
      return sorted.sort((a, b) => {
        const prefCmp = (a.prefCd || '').localeCompare(b.prefCd || '');
        if (prefCmp !== 0) return prefCmp;
        return (a.postalCode || '').localeCompare(b.postalCode || '');
      });
    case '0':
    default:
      return sorted.sort((a, b) => {
        const catCmp = (a.classificationCd || '').localeCompare(b.classificationCd || '');
        if (catCmp !== 0) return catCmp;
        const prefCmp = (a.prefCd || '').localeCompare(b.prefCd || '');
        if (prefCmp !== 0) return prefCmp;
        const schoolCmp = (a.highSchoolCd || '').localeCompare(b.highSchoolCd || '');
        if (schoolCmp !== 0) return schoolCmp;
        return (a.postalCode || '').localeCompare(b.postalCode || '');
      });
  }
}

// ---------------------------------------------------------------------------
// P04 印刷不可除外 (exclude un-printable) filter — R231 §5 filter #5:
// checked => show only rows where 〒 is not null AND (発送停止区分='発送' OR
// null); unchecked => show all rows.
// ---------------------------------------------------------------------------
export function applyExcludeUnprintable(list, excludeUnprintable) {
  if (!excludeUnprintable) return list;
  return list.filter(d => !!d.postalCode && (d.stopStatus === '発送' || !d.stopStatus));
}

export function buildAddress(rec) {
  return [rec.prefecture, rec.city, rec.town, rec.streetNo, rec.building].filter(Boolean).join('');
}

// ---------------------------------------------------------------------------
// R232/R233 §1 validation — field-level character-length limits and the
// yyyymm format rule for 卒業年月. No verbatim error-message text exists in
// either workbook (both extraction reports flag this as the single biggest
// documentation gap) — messages below are original English/Japanese text
// written to satisfy the documented CONSTRAINT, not transcribed from the
// source, and should be swapped for the real production wording if/when
// it's supplied.
// ---------------------------------------------------------------------------
export const FIELD_MAX_LENGTHS = {
  name: 255,
  postalCode: 255, // note: displayed as a short numeric field; workbook lists 255 char max regardless
  city: 50,
  town: 50,
  streetNo: 50,
  building: 50,
  tel: 50,
  remarks: 255,
  originalAddress: 255,
  companyName: 50,
};

export function validateGraduationYm(value) {
  if (!value) return true; // optional field
  if (!/^\d{6}$/.test(value)) return false;
  const mm = Number(value.slice(4, 6));
  return mm >= 1 && mm <= 12;
}

// ---------------------------------------------------------------------------
// Confirmation-screen header text — R232/R233 §3, verbatim from the
// embedded screenshot for the "no error" state:
//   「以下の内容で追加します。よろしいですか？」
// No separate verbatim wording exists for the Update flow or the delete-flag
// state (§8 gap #9) — the update-flow text below is written to parallel the
// documented add-flow text exactly, substituting 更新 (update) for 追加
// (add), since no evidence suggests the wording differs beyond that verb.
// ---------------------------------------------------------------------------
export function confirmHeaderText(isEdit, isDelete) {
  if (isDelete) {
    return {
      jp: 'このレコードを削除します。よろしいですか？※以下に入力がある場合は、無効となります。',
      en: 'This record will be deleted. Are you sure? (*Any other field changes entered below will be ignored.)',
    };
  }
  return isEdit
    ? { jp: '以下の内容で更新します。よろしいですか？', en: 'The following content will be updated. Are you sure?' }
    : { jp: '以下の内容で追加します。よろしいですか？', en: 'The following content will be added. Are you sure?' };
}

// ---------------------------------------------------------------------------
// 職名 (Job title) master — 001_TBL_卒業生教員_職種, used by the 職名CD dropdown
// (R232/R233 I30, category 2/22 only) AND by Alumni's own R235
// search/AlumniTeacherForm screens (both edit the SAME jobTitleCd field on
// the SAME shared dispatch record — see mockData.js getAlumniTeachers()).
// REBUILT: previously duplicated as two DIFFERENT hardcoded lists — one
// inline in the old CorrespondenceForm.jsx (1教諭/2教頭/3校長/4非常勤講師/
// 9その他), a completely different one inline in the old Alumni.jsx
// (1教諭/2副校長/3校長/4主任/5非常勤講師) — neither matching the other, and
// neither sourced from the real master (only "1 教諭" is confirmed by
// R232/R233's own example annotation; the remaining codes/labels here are
// an [ASSUMPTION] placeholder pending the real 001_TBL_卒業生教員_職種 data).
// Unified into ONE list here so both modules always agree.
// ---------------------------------------------------------------------------
export const JOB_TITLE_OPTIONS = [
  { value: '1', label: '教諭' },
  { value: '2', label: '教頭' },
  { value: '3', label: '校長' },
  { value: '4', label: '非常勤講師' },
  { value: '9', label: 'その他' },
];
export const JOB_TITLE_MAP = Object.fromEntries(JOB_TITLE_OPTIONS.map(o => [o.value, o.label]));

// ---------------------------------------------------------------------------
// 卒業学科 (Graduation department) options — used by R232/R233 I32 for
// category 2/22 recipients. Shares the same M/E/I/... department codes used
// throughout the rest of this mock (Student Information, etc.) rather than
// a separate invented list.
// ---------------------------------------------------------------------------
export const GRAD_DEPT_OPTIONS = [
  { value: 'M', label: '機械工学科' },
  { value: 'E', label: '電気電子工学科' },
  { value: 'I', label: '情報工学科' },
  { value: 'C', label: '応用化学科' },
  { value: 'A', label: '建築学科' },
  { value: 'D', label: 'デザイン学科' },
];
export const GRAD_DEPT_MAP = Object.fromEntries(GRAD_DEPT_OPTIONS.map(o => [o.value, o.label]));
