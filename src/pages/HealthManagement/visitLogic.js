// Shared business logic for the Clinic Visits (R20/R21), Clinic Diaries
// (R16), and Treatment Reports (R18) screens — all sourced from the 4
// Cognos design workbooks documented in src/businessRules/healthManagement.js
// under the 'clinic-visits', 'clinic-diaries', and 'clinic-injuries' screen
// entries. Kept in one module since the fiscal-year cutover rule (April 1)
// and the department-name-by-admission-date rule are each documented
// identically across more than one of these 3 screens (and match the same
// rules already established for the Health Ledger in healthLogic.js).

// ---------------------------------------------------------------------------
// Fiscal-year cutover (R20 P01/フィルタ1, R16 P01/フィルタ1, R18 P01/フィルタ1 —
// all 3 independently document "4/1区切り": the Japanese academic/fiscal
// year runs April 1 through March 31, so a visit/diary/incident dated
// 2026-03-20 belongs to fiscal year 2025, not 2026).
// ---------------------------------------------------------------------------
export function computeFiscalYear(dateStr) {
  if (!dateStr) return null;
  const d = new Date(String(dateStr).replace(/\//g, '-'));
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  return month >= 4 ? year : year - 1;
}

export function fiscalYearOptions(count = 6) {
  const currentFY = computeFiscalYear(new Date().toISOString().slice(0, 10));
  return Array.from({ length: count }, (_, i) => currentFY - i);
}

// ---------------------------------------------------------------------------
// R20 P07 sort-order dropdown (03.レポート設計 remarks) — 8 options, added in
// v1.2 (ticket H-C-00116). Name sort uses the KANA reading, not the
// displayed kanji, per the spec's own note.
// ---------------------------------------------------------------------------
export const VISIT_SORT_OPTIONS = [
  { value: 'date_desc', label: 'Date/Time Descending (日時（降順）)' },
  { value: 'date_asc', label: 'Date/Time Ascending (日時（昇順）)' },
  { value: 'studentId_desc', label: 'Student ID Descending (学籍番号（降順）)' },
  { value: 'studentId_asc', label: 'Student ID Ascending (学籍番号（昇順）)' },
  { value: 'name_desc', label: 'Name Descending, by kana (氏名（降順）)' },
  { value: 'name_asc', label: 'Name Ascending, by kana (氏名（昇順）)' },
  { value: 'diseaseName_desc', label: 'Diagnosis Name Descending (病名（降順）)' },
  { value: 'diseaseName_asc', label: 'Diagnosis Name Ascending (病名（昇順）)' },
];

export function sortVisits(list, sortKey, getName) {
  const sorted = [...list];
  const cmp = (a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
  switch (sortKey) {
    case 'date_asc':
      return sorted.sort(cmp);
    case 'studentId_desc':
      return sorted.sort((a, b) => b.studentId.localeCompare(a.studentId));
    case 'studentId_asc':
      return sorted.sort((a, b) => a.studentId.localeCompare(b.studentId));
    case 'name_desc':
      return sorted.sort((a, b) => (getName ? getName(b.studentId).localeCompare(getName(a.studentId)) : 0));
    case 'name_asc':
      return sorted.sort((a, b) => (getName ? getName(a.studentId).localeCompare(getName(b.studentId)) : 0));
    case 'diseaseName_desc':
      return sorted.sort((a, b) => (b.diseaseName || '').localeCompare(a.diseaseName || ''));
    case 'diseaseName_asc':
      return sorted.sort((a, b) => (a.diseaseName || '').localeCompare(b.diseaseName || ''));
    case 'date_desc':
    default:
      return sorted.sort((a, b) => -cmp(a, b));
  }
}

// ---------------------------------------------------------------------------
// R20 v1.3 (ticket H-C-00130) — student-identity resolution: filtering keys
// off the internal DB学籍番号 + DB学生分類CD pair (resolved through
// 002_学籍番号管理MST), not the display-facing 表示学籍番号 alone, since the
// same displayed ID is not guaranteed to be a stable unique key across all
// student-classification types. This mock's student records only carry one
// id/studentClassCd pair (no separate "display" vs "DB" id split exists in
// mockData yet), so this helper is a pass-through documenting the rule
// rather than a real dual-id resolution — flagged in
// businessRules/healthManagement.js as an approximation, not silently
// treated as fully implemented.
export function resolveStudentIdentity(student) {
  if (!student) return null;
  return {
    displayStudentId: student.id,
    dbStudentId: student.id, // approximation — no separate DB-internal id exists in mock data yet
    dbStudentClassCd: student.studentClassCd,
  };
}

// ---------------------------------------------------------------------------
// R16 別紙 appendix — 15-category student/staff patient-count aggregation.
// Both totals are pure same-table sums (no join), mirrored 1:1 between the
// student_ and staff_ prefixed columns.
// ---------------------------------------------------------------------------
export const DIARY_CATEGORIES_ROW1 = [
  { key: 'internal', label: 'Internal Medicine (内科疾患)' },
  { key: 'surgery', label: 'Surgical Diseases (外科疾患)' },
  { key: 'ophthalmology', label: 'Ophthalmology (眼科疾患)' },
  { key: 'otorhinolaryngology', label: 'Otorhinolaryngology (耳鼻科疾患)' },
  { key: 'dermatology', label: 'Dermatology (皮膚科疾患)' },
  { key: 'gynecology', label: 'Gynecology (婦人科疾患)' },
  { key: 'dental', label: 'Dental Diseases (歯科疾患)' },
  { key: 'urology', label: 'Urology (泌尿科疾患)' },
];

export const DIARY_CATEGORIES_ROW2 = [
  { key: 'health_consult', label: 'Health Consultation (健康相談)' },
  { key: 'mental_health', label: 'Mental Health (メンタル関係)' },
  { key: 'health_guidance', label: 'Health Guidance (保健指導)' },
  { key: 'internal_consult', label: 'School Doctor Consult (校医による健康相談)' },
  { key: 'health_exam', label: 'Health Examination (健康診断)' },
  { key: 'blood_pressure', label: 'BP/Urinalysis/Measurements (血圧検尿身体測定)' },
  { key: 'others', label: 'Others (その他)' },
];

export const DIARY_ALL_CATEGORIES = [...DIARY_CATEGORIES_ROW1, ...DIARY_CATEGORIES_ROW2];

export function sumDiaryCategoryCounts(record, prefix) {
  return DIARY_ALL_CATEGORIES.reduce((sum, c) => sum + (Number(record?.[`${prefix}_${c.key}`]) || 0), 0);
}

// ---------------------------------------------------------------------------
// R18 v1.1 (ticket H-C-00185) — department name by admission date. Same
// rule as healthLogic.resolveDepartmentName's enrollment-date join; kept as
// a separate, deliberately-approximated helper here (no admissionDate field
// or department-name-history table exists yet in mockData) so this screen's
// gap is documented independently rather than silently reusing the Ledger's
// helper as if the underlying data problem were solved.
const DEPARTMENTS = {
  M: 'Mechanical Engineering (機械工学科)',
  E: 'Electrical Engineering (電気電子工学科)',
  I: 'Information Engineering (情報工学科)',
  C: 'Applied Chemistry (応用化学科)',
  A: 'Architecture (建築学科)',
  D: 'Design (デザイン学科)',
};

export function resolveDepartmentNameByAdmissionDate(student) {
  // TODO(gap, confirmed by R18 v1.1/H-C-00185): the real rule resolves the
  // department name valid at the student's ADMISSION DATE by joining
  // 002_入学資格状況MST.入学年月日 against 001_TBL_学科's 学科開始日/学科終了日
  // validity range. mockData has neither an admissionDate field on student
  // records nor a department-name-history table, so this falls back to the
  // student's current department code — see businessRules/healthManagement.js,
  // 'clinic-injuries' screen, openQuestions.
  if (!student) return '';
  return DEPARTMENTS[student.departmentCd] || student.departmentCd || '';
}

export { DEPARTMENTS };
