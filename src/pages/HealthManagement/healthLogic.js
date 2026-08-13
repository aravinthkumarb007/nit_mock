// Shared business logic for the Health Management module's Ledger (R02) and
// its 4 print/drill-through specs (R04 inline tab, R07/R08/R09 print
// modals) — all sourced from the 6 Cognos design workbooks documented in
// src/businessRules/healthManagement.js. Kept in one module (rather than
// duplicated per-screen, as the previous implementation did) since R02,
// R08, and R09 each independently document the SAME exam-fiscal-year
// formula, and R02/R04/R07/R09 each independently document the SAME
// FY2023 vendor-change cutover.

// ---------------------------------------------------------------------------
// 9999 delete-sentinel convention (R02 02_1, field-level ※ notes)
// ---------------------------------------------------------------------------
// "データの削除は「9999」を入力する。日付の削除は「9999/12/31」を入力する。"
// Blanking a field is not how a value is deleted in this system's own
// convention — the literal sentinel is. isDeleted()/DELETE_SENTINEL let the
// UI show "(cleared)" instead of a stray 9999 while still writing the real
// sentinel to the record on save.
export const DELETE_SENTINEL = '9999';
export const DELETE_SENTINEL_DATE = '9999-12-31';

export function isDeletedValue(value) {
  if (value === null || value === undefined || value === '') return false;
  return String(value) === DELETE_SENTINEL || String(value) === '9999/12/31' || String(value) === DELETE_SENTINEL_DATE;
}

// ---------------------------------------------------------------------------
// Exam fiscal-year cutover (R02 別紙_検査年度ロジック / R08 【別紙】検査年度ロジック /
// R09 別紙_検査年度ロジック — 3 independent citations of the same rule)
// ---------------------------------------------------------------------------
// [検査年] - CASE WHEN [検査月]||[検査日] <= [年度切替月日] THEN 1 ELSE 0 END
// i.e. if the exam date falls BEFORE the cutover month/day, the exam's
// fiscal year is the calendar year MINUS 1; on/after the cutover, it's the
// calendar year as-is. Cutover date itself is stored per-institution in
// 006_年度切替日MST — not supplied, so this uses the worked example from the
// docs (cutover = March 21) as a reasonable stand-in, clearly named as such.
export const FISCAL_YEAR_CUTOVER_MONTH = 3; // March
export const FISCAL_YEAR_CUTOVER_DAY = 21; // 21st — from the docs' own worked example

export function computeExamFiscalYear(examDateStr) {
  if (!examDateStr) return null;
  const d = new Date(examDateStr);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const beforeCutover = month < FISCAL_YEAR_CUTOVER_MONTH || (month === FISCAL_YEAR_CUTOVER_MONTH && day < FISCAL_YEAR_CUTOVER_DAY);
  return beforeCutover ? year - 1 : year;
}

// ---------------------------------------------------------------------------
// 2023 vendor-change cutover (R02/R04/R07/R09, ticket H-C-00131)
// ---------------------------------------------------------------------------
export const VENDOR_CHANGE_FISCAL_YEAR = 2023;

export function isPostVendorChange(examFiscalYear) {
  return examFiscalYear != null && examFiscalYear >= VENDOR_CHANGE_FISCAL_YEAR;
}

// Fields that go permanently blank from FY2023 onward because the new
// vendor's CSV feed no longer supplies them (R02 別紙_2023年度健診項目変更).
export const DISCONTINUED_FROM_FY2023 = [
  'ldl', 'tgPost', 'tgFasting', 'got', 'gpt', 'gtp', 'urobilin',
];

// ---------------------------------------------------------------------------
// BMI (R02 02_4.レポート設計（パラメータチェック・NODEjs連携）)
// ---------------------------------------------------------------------------
// BMI = round(体重(kg) / 身長(cm)^2 * 10000, 1) — resolves to null if either
// height or weight is the 9999 sentinel, zero, or missing.
export function computeBmi(heightCm, weightKg) {
  const h = parseFloat(heightCm);
  const w = parseFloat(weightKg);
  if (!h || !w || isDeletedValue(heightCm) || isDeletedValue(weightKg)) return null;
  return Math.round((w / (h * h)) * 10000 * 10) / 10;
}

// BMI grade thresholds — PLACEHOLDER values only. The real per-fiscal-year
// thresholds live in "健康診断判定ロジック.xlsx" (Health Checkup Judgment
// Logic), referenced by name in R02/R07/R08/R09 but NOT supplied as part of
// this rebuild (see businessRules/healthManagement.js openQuestions). The
// CASE-branch STRUCTURE below is faithfully reproduced from R02 02_4; only
// the numeric constants are placeholders.
const BMI_THRESHOLDS_PLACEHOLDER = {
  D_BMI_L: 15.0, C_BMI_L: 17.0, A_BMI: 18.5, B_BMI: 25.0, C_BMI: 30.0,
};

export function gradeBmi(bmi) {
  if (bmi == null) return null;
  const t = BMI_THRESHOLDS_PLACEHOLDER;
  if (bmi < t.D_BMI_L) return 'D';
  if (bmi < t.C_BMI_L) return 'C';
  if (bmi < t.A_BMI) return 'A';
  if (bmi < t.B_BMI) return 'B';
  if (bmi < t.C_BMI) return 'C';
  return 'D';
}

// ---------------------------------------------------------------------------
// Height/weight paired validation (R02 02_1, CHK_BMI再１身長/CHK_BMI再１体重)
// ---------------------------------------------------------------------------
// "身長と体重は、同時に登録・削除。片方のみ登録や削除は不可。" — returns an
// error string per measurement group (Initial/Retest1/Retest2) that has
// exactly one of the pair filled/cleared, or null if the group is OK.
export function validateHeightWeightPair(heightVal, weightVal) {
  const heightSet = heightVal !== '' && heightVal !== null && heightVal !== undefined;
  const weightSet = weightVal !== '' && weightVal !== null && weightVal !== undefined;
  if (heightSet !== weightSet) {
    return 'Height and weight must be registered or deleted together — enter or clear both, not just one.';
  }
  return null;
}

// ---------------------------------------------------------------------------
// Judgment/grade scale (R02/R04/R07/R09 — old A/B/C/D/E vs. new
// A/B/C/D1/D2/E, cutover at FY2023 per ticket H-C-00131)
// ---------------------------------------------------------------------------
export const GRADE_OPTIONS_LEGACY = [
  { value: 'A', label: 'A - Normal (正常)' },
  { value: 'B', label: 'B - Mild Change (軽度変化)' },
  { value: 'C', label: 'C - Recheck Required (要再検)' },
  { value: 'D', label: 'D - Treatment/Precision Test Required (要治療・要精密検査)' },
  { value: 'E', label: 'E - Precision Test (精密検査)' },
];

export const GRADE_OPTIONS_CURRENT = [
  { value: 'A', label: 'A - Normal (正常)' },
  { value: 'B', label: 'B - Mild Change (軽度変化)' },
  { value: 'C', label: 'C - Recheck Required (要再検)' },
  { value: 'D1', label: 'D1 - Treatment Required (要治療)' },
  { value: 'D2', label: 'D2 - Treatment Required, more severe (要治療２)' },
  { value: 'E', label: 'E - Precision Test (精密検査)' },
];

export function gradeOptionsFor(examFiscalYear) {
  return isPostVendorChange(examFiscalYear) ? GRADE_OPTIONS_CURRENT : GRADE_OPTIONS_LEGACY;
}

// Abnormal-value red-flag rule, shared identically by R02/R04/R07/R09:
// pre-FY2023 flags only on grade "D"; FY2023+ flags on "D, D1, D2, OR E".
export function isAbnormalGrade(grade, examFiscalYear) {
  if (!grade) return false;
  if (isPostVendorChange(examFiscalYear)) {
    return ['D', 'D1', 'D2', 'E'].includes(grade);
  }
  return grade === 'D';
}

// γ-GTP sex-conditional judgment column (R04): male uses γGTP_M, female
// uses γGTP_W.
export function gammaGtpJudgmentField(genderCd) {
  return genderCd === '2' ? 'gtpJudgmentF' : 'gtpJudgmentM';
}

// ---------------------------------------------------------------------------
// Department name resolution (shared header + R09, ticket H-C-00185)
// ---------------------------------------------------------------------------
// Special-case overrides take priority over any department-master lookup:
//   classification code 5 -> "Research Student (研究生)"
//   classification code 9 -> "International Student Special Curriculum (留学生別科)"
// Otherwise resolves to the department valid AT THE STUDENT'S ENROLLMENT
// DATE, not the department's current name. No department-validity-date-
// range master exists yet in this app's mock data, so the enrollment-date
// join itself is approximated here (falls back to the student's current
// departmentCd) — flagged in businessRules/healthManagement.js as a gap,
// not silently assumed correct.
const DEPARTMENTS = {
  M: 'Mechanical Engineering (機械工学科)',
  E: 'Electrical Engineering (電気電子工学科)',
  I: 'Information Engineering (情報工学科)',
  C: 'Applied Chemistry (応用化学科)',
  A: 'Architecture (建築学科)',
  D: 'Design (デザイン学科)',
};

export function resolveDepartmentName(student) {
  if (!student) return '';
  const cd = String(student.studentClassCd);
  if (cd === '5') return 'Research Student (研究生)';
  if (cd === '9') return 'International Student Special Curriculum (留学生別科)';
  return DEPARTMENTS[student.departmentCd] || student.departmentCd || '';
}

export { DEPARTMENTS };

// ---------------------------------------------------------------------------
// R07 page-template selection (03_1〜03_4, 別紙_ページセット仕様)
// ---------------------------------------------------------------------------
// Returns one of: 'research' | 'cohabiting' | 'apart_student' | 'apart_guarantor'
// isDrillThrough=true (single-student, reached from the Ledger's own button)
// bypasses the prefecture-code exclusion that applies to direct/bulk runs.
export function resolveR07Template(student) {
  if (String(student?.studentClassCd) === '5') return 'research';
  const addr = student?.address || {};
  const guarantor = student?.guarantor || {};
  const guarantorMissing = !guarantor || Object.keys(guarantor).length === 0;
  if (guarantorMissing) return 'cohabiting';
  const sameAddress =
    addr.postalCode && guarantor.postalCode
      ? addr.postalCode === guarantor.postalCode
      : (addr.prefecture === guarantor.prefecture && addr.city === guarantor.city && addr.street === guarantor.street);
  return sameAddress ? 'cohabiting' : 'apart_student'; // apart_guarantor is the mailed-separately counterpart of the same record
}

export function isOverseasPrefecture(prefectureCd) {
  return Number(prefectureCd) >= 98;
}

// ---------------------------------------------------------------------------
// R08 re-examination trigger (03.レポート設計, 9-field OR condition; v1.2/SG-00026)
// ---------------------------------------------------------------------------
// Eligible if ANY of these 9 first-round (初) judged fields = "D":
// LDL, TG(post-meal), TG(fasting), GOT, GPT, γGTP(male), γGTP(female), ECG, chest X-ray.
export function isReexamEligible(judgments) {
  const j = judgments || {};
  return [
    j.ldl, j.tgPost, j.tgFasting, j.got, j.gpt, j.gtpM, j.gtpW, j.ecg, j.chestXray,
  ].some((g) => g === 'D');
}

// Dynamic heading text: the 7 blood-panel items collapse into one literal
// string; ECG/X-ray failures each echo their own raw finding text; multiple
// simultaneous failures concatenate with "."
export function buildReexamHeading(judgments, findings) {
  const j = judgments || {};
  const f = findings || {};
  const parts = [];
  const bloodPanelFailed = [j.ldl, j.tgPost, j.tgFasting, j.got, j.gpt, j.gtpM, j.gtpW].some((g) => g === 'D');
  if (bloodPanelFailed) parts.push('Blood re-examination (血液の再検査)');
  if (j.ecg === 'D') parts.push(f.ecgFinding || 'ECG re-examination (心電図の再検査)');
  if (j.chestXray === 'D') parts.push(f.chestXrayFinding || 'X-ray re-examination (レントゲンの再検査)');
  return parts.join('. ');
}

// ---------------------------------------------------------------------------
// R09 layout variants (別紙_健康診断証明書（新レイアウト）/（2023新レイアウト）)
// ---------------------------------------------------------------------------
export function r09VisionPrecision(examFiscalYear) {
  return isPostVendorChange(examFiscalYear) ? 1 : 2; // decimal places
}

export function r09HearingDelimiter(examFiscalYear) {
  return isPostVendorChange(examFiscalYear) ? '／' : '・';
}

export function r09ChestXrayAbnormalLabel(examFiscalYear) {
  return isPostVendorChange(examFiscalYear) ? 'D or above / D1 or above (D以上またはD1以上)' : 'D or above (D以上)';
}
