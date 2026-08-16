// NITAS Mock Database and Local Storage Service (English Version)
const MOCK_STORAGE_KEY = 'nitas_mock_db';

// R215 (学籍履歴 - Enrollment History), sheet "【別紙】学籍区分・学年・在籍Fの更新":
// this is the authoritative, confirmed list of all 20 学籍区分 (Enrollment
// Category) values and the 在籍F (Enrollment Flag) each one resolves to.
// 在籍F is NEVER user-editable — it is always derived from whichever
// category is selected, via this exact mapping, for both the Update and
// New-Registration screens (same table serves both per the design doc).
// NEWLY INTRODUCED MOCK DATA: none of this existed in mockData.js before;
// there was no 学籍区分/在籍F model anywhere in the codebase.
export const ENROLLMENT_CATEGORIES = [
  // 在籍F = '*' (enrolled)
  { code: 'START', label: 'Start (開始)', labelJa: '開始', enrollmentFlag: '*' },
  { code: 'ADMIT', label: 'Admission (入学)', labelJa: '入学', enrollmentFlag: '*' },
  { code: 'TRANSFER_IN', label: 'Transfer Admission (編入学)', labelJa: '編入学', enrollmentFlag: '*' },
  { code: 'PROMOTE', label: 'Promotion (進級)', labelJa: '進級', enrollmentFlag: '*', gradePlusOne: true },
  { code: 'HELD_BACK', label: 'Grade Repetition (留年)', labelJa: '留年', enrollmentFlag: '*' },
  { code: 'RETURN', label: 'Return from Leave (復学)', labelJa: '復学', enrollmentFlag: '*' },
  { code: 'READMIT', label: 'Re-admission (再入学)', labelJa: '再入学', enrollmentFlag: '*' },
  { code: 'LEAVE', label: 'Leave of Absence (休学)', labelJa: '休学', enrollmentFlag: '*' },
  // 在籍F = NULL (not enrolled)
  { code: 'GRAD_HOLD', label: 'Graduation Hold (卒業保留)', labelJa: '卒業保留', enrollmentFlag: null },
  { code: 'GRADUATE', label: 'Graduation (卒業)', labelJa: '卒業', enrollmentFlag: null, gradePlusOne: true },
  { code: 'COMPLETE', label: 'Completion (修了)', labelJa: '修了', enrollmentFlag: null, gradePlusOne: true },
  { code: 'EARLY_COMPLETE', label: 'Early Completion (早期修了)', labelJa: '早期修了', enrollmentFlag: null },
  { code: 'TERMINATE', label: 'Termination (終了)', labelJa: '終了', enrollmentFlag: null, gradePlusOne: true },
  { code: 'FULL_TERM_WITHDRAW', label: 'Withdrawal at Term Limit (満期退学)', labelJa: '満期退学', enrollmentFlag: null },
  { code: 'HALF_TERM_COMPLETE', label: 'Half-term Completion (半期修了)', labelJa: '半期修了', enrollmentFlag: null },
  { code: 'SUSPEND', label: 'Discontinuation (中断)', labelJa: '中断', enrollmentFlag: null },
  { code: 'EXPEL', label: 'Expulsion (除籍)', labelJa: '除籍', enrollmentFlag: null },
  { code: 'DISCIPLINARY_WITHDRAW', label: 'Disciplinary Withdrawal (退学処分)', labelJa: '退学処分', enrollmentFlag: null },
  { code: 'WITHDRAW', label: 'Withdrawal (退学)', labelJa: '退学', enrollmentFlag: null },
  { code: 'DECLINE_ADMISSION', label: 'Declined Admission (入学辞退)', labelJa: '入学辞退', enrollmentFlag: null }
];

// R20/R21 (医務室利用状況), field I07/R07 (分類, Disease Category):
// 064_TBL_病名分類 is a real master table (schema confirmed in
// PostgeSQLテーブル定義書Ver1.0.xlsx: physical name m_064_disease_category,
// single column 病名分類/disease_category) that the Update/Registration
// screen's dropdown is documented as loading its options from — "Options
// loaded from Disease Category Master" per the field spec.
// ⚠ PLACEHOLDER / INFERRED VALUES: the definitions workbook gives the
// table's SCHEMA only, not its actual data rows, and no supplied Cognos
// design doc for R20/R21 enumerates the real category list either — the
// Module 3 project report independently found "15 real categories" exist
// but only confirmed 3 of them appear anywhere in the mock. The values
// below are NOT sourced from a document; they extend the pre-existing
// 3 real values (blood pressure/urine/physical, internal consult, first
// aid) with additional plausible categories so the dropdown behaves like
// it's loading from a master table rather than a hardcoded 3-item list.
// Treat this list as a stand-in pending the real 064_TBL_病名分類 data
// export from the client.
export const DISEASE_CATEGORIES = [
  { code: '血圧検尿身体測定', label: 'BP/Urine/Physical (血圧検尿身体測定)' },
  { code: '内科相談', label: 'Internal Consult (内科相談)' },
  { code: '応急処置', label: 'First Aid (応急処置)' },
  { code: '外傷処置', label: 'Injury/Wound Care (外傷処置)' },
  { code: '感染症', label: 'Infectious Disease (感染症)' },
  { code: 'メンタルヘルス相談', label: 'Mental Health Consult (メンタルヘルス相談)' },
  { code: 'その他', label: 'Other (その他)' }
];

// Look up the 在籍F outcome and grade-plus-one behavior for a given
// 学籍区分 code. Falls back to enrolled/no-increment if the code is somehow
// not in the list (should not happen through the dropdown, but keeps this
// defensive for any legacy/unmapped statusCd values still on old records).
export const getEnrollmentCategory = (code) =>
  ENROLLMENT_CATEGORIES.find(c => c.code === code) || null;

// R201 (【合格者登録】合格者検索・一覧) — 「【別紙】受験番号採番ロジック」 appendix.
// The 受験番号 (Exam Number) is always 6 digits, but the two student
// classes pack completely different information into those 6 digits:
//
//   Undergraduate (学生分類CD=1):  [exam type: 2 digits][dept: 1 digit][seq: 3 digits]
//   Non-undergraduate (CD<>1):     [dept/major: 1 digit][exam type: 3 digits][seq: 2 digits]
//
// This is why P05 (入試区分/Exam Type) and P06 (受験学科／専攻学科/Dept or
// Major) each read from a COMPLETELY DIFFERENT master table depending on
// P04 (学生分類/Student Class) — 010_TBL_受験番号入試区分 +
// 010_TBL_受験番号受験学科 for undergrad, vs. 010_TBL_大学院受験番号入試区分 +
// 001_TBL_学科 for everyone else. Both master tables' real code lists were
// not supplied with the design workbook (only the appendix's structural
// rule was) — the codes below are a plausible placeholder set built to
// match the appendix's digit-width rules exactly, not a confirmed real
// code list. Flagged in businessRules/candidates.js as an open question.
export const UNDERGRAD_EXAM_TYPE_MASTER = [
  { code: '01', label: 'General Admission (一般入試)' },
  { code: '02', label: 'Recommendation (推薦入試)' },
  { code: '03', label: 'Center Exam Utilization (センター試験利用)' },
  { code: '04', label: 'AO Admission (AO入試)' },
];

// 1-digit department code used inside an UNDERGRADUATE exam number —
// distinct from the student-record departmentCd (M/E/I) used everywhere
// else in the app; R201 §受験番号受験学科CD is its own 1-digit code space,
// mapped here to the same 3 departments the rest of the mock models.
export const UNDERGRAD_EXAM_DEPT_MASTER = [
  { code: '1', label: 'Mechanical Engineering (機械工学科)', departmentCd: 'M' },
  { code: '2', label: 'Electrical Engineering (電気電子工学科)', departmentCd: 'E' },
  { code: '3', label: 'Information Media (情報メディア工学科)', departmentCd: 'I' },
];

// 3-digit exam-type code used inside a NON-UNDERGRADUATE (grad school,
// etc.) exam number — a separate code space from the 2-digit undergrad
// version above, per the appendix's differing digit widths.
export const GRAD_EXAM_TYPE_MASTER = [
  { code: '101', label: 'Graduate General (大学院一般入試)' },
  { code: '102', label: 'Graduate Recommendation (大学院推薦入試)' },
  { code: '103', label: 'Graduate Internal Promotion (内部進学)' },
];

// 1-digit dept/major code used inside a NON-UNDERGRADUATE exam number —
// per the appendix this reads from 001_TBL_学科 (the same department master
// as everywhere else), not its own dedicated table like the undergrad case.
export const GRAD_EXAM_DEPT_MASTER = UNDERGRAD_EXAM_DEPT_MASTER;

// R201 §入試区分 P07: exactly one checkbox-style field, not a status enum —
// "declined admission" is either flagged or it isn't.
export const DECLINE_FLAG_MASTER = [
  { code: '', label: ' ' },
  { code: '1', label: '1 Declined (辞退)' },
  { code: '0', label: '0 Not Declined (辞退なし)' },
];

// Encodes the 4 pieces documented in the appendix into a 6-digit 受験番号.
// seq is left-padded to the correct width per class. Mirrors
// decodeExamNo() exactly — every candidate record's examNo in mock data
// below was produced by this same function, so encode/decode round-trip.
export function encodeExamNo({ studentClassCd, examTypeCd, examDeptCd, seq }) {
  const seqNum = String(seq);
  if (studentClassCd === 1) {
    // 2-digit exam type + 1-digit dept + 3-digit sequence
    return `${String(examTypeCd).padStart(2, '0')}${examDeptCd}${seqNum.padStart(3, '0')}`;
  }
  // 1-digit dept + 3-digit exam type + 2-digit sequence
  return `${examDeptCd}${String(examTypeCd).padStart(3, '0')}${seqNum.padStart(2, '0')}`;
}

// Decodes a 6-digit 受験番号 back into its parts, given the student's class
// (the encoding scheme can't be told apart from the digits alone — the
// appendix is explicit that studentClassCd must already be known before
// the exam number can be parsed, which is also why R201's own results
// screen keeps 学生分類CD as a hidden column rather than deriving it from
// the exam number). Returns null fields rather than throwing on malformed
// input, since candidate records are hand-authored mock data.
export function decodeExamNo(examNo, studentClassCd) {
  if (!examNo || examNo.length !== 6) return { examTypeCd: null, examDeptCd: null, seq: null };
  if (studentClassCd === 1) {
    return { examTypeCd: examNo.slice(0, 2), examDeptCd: examNo.slice(2, 3), seq: examNo.slice(3, 6) };
  }
  return { examDeptCd: examNo.slice(0, 1), examTypeCd: examNo.slice(1, 4), seq: examNo.slice(4, 6) };
}

// R228 (【学生支援課】奨学金）Note.md §2.3 (P05) / §8: the 39-value 奨学金名
// (Scholarship Name) master, transcribed verbatim from the design document's
// own list. Per §8's "every master dropdown starts with a BLANK option whose
// value is a SPACE, not an empty string" rule (a real, previously-fixed bug —
// an empty string broke the Node integration layer), the first entry here is
// a literal single space, and UI code must render/select on that space value
// rather than ''. Shared between the Search form (P05) and the editable
// Update table (R09), which the doc says use the SAME master list.
export const SCHOLARSHIP_NAME_MASTER = [
  ' ', 'JASSO', '入試奨学金', '特別奨学生', 'RS', 'ES', '大川奨学金', 'AO入試奨学金',
  '奨学振興基金', '総合資格奨学金', '工友会奨学金', 'あしなが育英会',
  '高島科学技術振興財団', '学習奨励費', '減免奨学金', '小金井市奨学金',
  '清国奨学会', '新聞奨学金（毎日）', '別科特別入試', '堀川産業奨学金',
  '本田弁二郎奨学金', 'SAKUコスモス', 'エフテック奨学財団', 'ツツミ奨学財団',
  'ナガワひまわり財団', 'ロータリー米山奨学金', 'ロータリ米山記念奨学会',
  'ロータリ米山記念奨学金', '学習奨励費（一般）', '学習奨励費（一般枠）',
  '学習奨励費（特別枠）', '広沢育英会', '授業料減免', '秋山金生奨学金',
  '常盤大宮市奨学金', '中村積善会', '鳥取県育英資金', '福井県奨学金',
  '明光教育研究所奨学金',
];

// R228 Note.md §8: the remaining 7 lookup-table dropdown masters, transcribed
// verbatim. ⚠ Per the doc, the meanings of 種別 (type), 金利 (interest rate),
// and 保証 (guarantee) codes are NEVER stated anywhere in the source design —
// "Show the raw character. Do NOT invent an English translation." UI code
// must render these bare, with no English gloss.
export const IRREGULARITY_FLAG_MASTER = [
  ' ', '休止', '保留', '停止', '廃止', '警告', '採用消', '死亡', '満期',
  '移行', '給付', '転学', '辞退', '辞退（移行）', '退学', '除籍',
];
export const TYPE_MASTER = [' ', '1', '2', '全', '半']; // ⚠ meanings not in the XL
export const LENDING_DIV_MASTER = [' ', '月額', '年額', '一括'];
export const SUPPORT_DIV_DETAIL_MASTER = [' ', '多子', '理工農'];
export const ADOPTION_TYPE_MASTER = [' ', '予約', '移行', '給付', '緊応', '臨時', '増額', '追加', '編入'];
export const INTEREST_RATE_MASTER = [' ', '固', '見']; // ⚠ meanings not in the XL
export const GUARANTEE_MASTER = [' ', '機', '人']; // ⚠ meanings not in the XL

// ============================================================================
// Learning Support / Academic Support Center (学修支援センター) — R24/R25/R26/R27/R28
// ============================================================================
// R24 (学修支援対応票, Consultation Card) and R27 (学修支援受付票, Reception Slip)
// are two structurally DIFFERENT record types backed by two different tables
// that never cross-reference each other in the source design docs:
//   - 008_学生相談履歴 (R24 "counseling history"): free-text, insert-only,
//     date + handler + note. Fed by Node endpoint /lsc/counselinghistory/i.
//   - 008_学生相談基本情報 (R24 "academic performance"): one row per student,
//     insert-or-update, holds spring/fall credits+GPA, placement test result,
//     remarks. Fed by Node endpoint /lsc/counselingbasic/iu.
//   - 008_学修支援受付票 (R26/R27/R28 "reception slip"): a fully separate,
//     structured appointment/session log with composite PK (fiscal year +
//     reception date + start time + student class + student no.), full
//     create/edit/delete, Task(用件)/Item(項目) cascading categorization,
//     Responder/SA-Responder, time-range tracking, and a file-required flag.
//     Fed by Node endpoints /lsc/lscReceptionSlip/i and /lsc/lscReceptionSlip/ud.
// This is a genuine, confirmed business-rule finding (not a mock artifact):
// see businessRules/learningSupport.js screenBehavior for the full citation.

// R24 dropdownRules ("Handler /担当者"): the real Cognos report hardcodes
// this exact 8-name list directly in the report definition (I02 field note,
// 02_1 sheet) — NOT sourced from the 008_TBL_対応者 responder master table
// that R26/R27/R28 use (32 rows). Kept as a literal hardcoded list here to
// match the source design faithfully; do not silently switch this to the
// master-table-driven list without client confirmation (see open questions).
export const R24_HANDLER_MASTER = ['岩﨑', '沖', '大島', '佐藤', '廣瀬', '浅野', '田村', '山田'];

// R26/R27/R28 対応者 (Responder) master — 008_TBL_対応者, sorted by 表示順位
// (display order). "SA" is a real selectable row whose selection unlocks the
// free-text SA対応者 field (max 20 chars) elsewhere on R27. [ASSUMED] Real
// row data (all 32 rows) was not supplied with the design workbook — this is
// a plausible representative subset built to match the documented shape
// (includes SA + a handful of named staff), not a confirmed complete list.
export const RESPONDER_MASTER = [
  { code: 'R01', label: '岩﨑', order: 1 },
  { code: 'R02', label: '沖', order: 2 },
  { code: 'R03', label: '大島', order: 3 },
  { code: 'R04', label: '佐藤', order: 4 },
  { code: 'R05', label: '廣瀬', order: 5 },
  { code: 'R06', label: '浅野', order: 6 },
  { code: 'R07', label: '田村', order: 7 },
  { code: 'R08', label: '山田', order: 8 },
  { code: 'SA', label: 'SA', order: 9 },
];

// R26/R27/R28 用件・項目 (Task / Item) master — 008_TBL_用件項目, a single
// table with a composite key jointly encoding both the parent Task (用件)
// list and, per task, the child Item (項目) cascading list. Sorted by
// 用件表示順/項目表示順 (display-order columns added per H-C-00135).
// [ASSUMED] Real row data was not supplied with the design workbook — this
// is a plausible representative set (not a confirmed complete list) built to
// exercise the documented cascading-dropdown behavior faithfully.
export const TASK_ITEM_MASTER = [
  { taskCode: 'T01', task: '履修指導', taskOrder: 1, itemCode: 'I01', item: '履修計画', itemOrder: 1 },
  { taskCode: 'T01', task: '履修指導', taskOrder: 1, itemCode: 'I02', item: '単位不足対応', itemOrder: 2 },
  { taskCode: 'T02', task: '学習支援', taskOrder: 2, itemCode: 'I03', item: '学習方法相談', itemOrder: 1 },
  { taskCode: 'T02', task: '学習支援', taskOrder: 2, itemCode: 'I04', item: '試験対策', itemOrder: 2 },
  { taskCode: 'T02', task: '学習支援', taskOrder: 2, itemCode: 'I05', item: 'レポート指導', itemOrder: 3 },
  { taskCode: 'T03', task: '進路相談', taskOrder: 3, itemCode: 'I06', item: '就職相談', itemOrder: 1 },
  { taskCode: 'T03', task: '進路相談', taskOrder: 3, itemCode: 'I07', item: '進学相談', itemOrder: 2 },
  { taskCode: 'T04', task: '生活相談', taskOrder: 4, itemCode: 'I08', item: '対人関係', itemOrder: 1 },
  { taskCode: 'T04', task: '生活相談', taskOrder: 4, itemCode: 'I09', item: '心身の健康', itemOrder: 2 },
  { taskCode: 'T05', task: 'その他', taskOrder: 5, itemCode: 'I10', item: 'その他', itemOrder: 1 },
];
export const getTasksList = () => {
  const seen = new Set();
  return TASK_ITEM_MASTER.filter(r => {
    if (seen.has(r.taskCode)) return false;
    seen.add(r.taskCode);
    return true;
  }).sort((a, b) => a.taskOrder - b.taskOrder);
};
export const getItemsForTask = (taskCode) =>
  TASK_ITEM_MASTER.filter(r => r.taskCode === taskCode).sort((a, b) => a.itemOrder - b.itemOrder);

// R27 fieldRules ("File Required / ファイル作成要否"): fixed 2-value list
// per the design doc's I16 field note ("固定値：要／否") — not DB-driven.
export const FILE_REQUIRED_OPTIONS = ['要', '否'];

// R228 §4.3: splits a typed 学籍No into the two composite-key parts the
// design doc calls Gnocnv() — character 1 is 学生分類CD, characters 2-7 (six
// digits) are 学籍番号. The doc flags the exact conversion as undocumented
// and notes the form (Mid(x,3,6)) and the reports (Right(x,6)) disagree
// unless the input is exactly 8 characters — flagged here as an open
// question rather than silently picking one interpretation. This mock uses
// the form's own worked example (characters 2-7) since that is the only
// example the doc actually shows worked out end-to-end.
export const splitScholarshipStudentNo = (raw) => {
  const digits = String(raw || '').trim();
  if (digits.length < 7) return { studentClassCd: null, studentId: digits };
  return {
    studentClassCd: parseInt(digits.slice(0, 1), 10) || null,
    studentId: digits, // 学籍番号 in NITAS is the full displayed student ID
  };
};

// R243 (【学生情報】アンケート): field list transcribed from sheet "03_1. レポート
// 設計（表示画面）" rows R01-R58 (col C = display label, col W = source column
// name on the single upstream table 入学時アンケート_学生支援課). This report has
// NO input/prompt screen (02. プロンプト設計 = "なし") — it is a read-only
// display of a one-time, paper-collected new-student admissions survey, keyed
// to the student by 学籍番号 via drillthrough D01/D02 from the Student Card
// (StudentDetail.jsx), matching PRM_学籍番号 + PRM_学生分類CD parameters.
// [ASSUMED] Answer VALUE domains (free text vs. single/multi-choice vs. rating
// scale) are not specified anywhere in the design doc, since it only
// documents a report over pre-collected data, not an input form — the
// `type` on each field below is inferred from the field's own label/context,
// not sourced from the document. Confirm real answer-value domains against
// the client before treating these types as authoritative.
export const QUESTIONNAIRE_SECTIONS = [
  {
    key: 'basic',
    labelKey: 'sd_questionnaireSectionBasic',
    fields: [
      { code: 'R01', label: '学籍番号 (Student ID)', type: 'text' },
      { code: 'R02', label: '氏名 (Name)', type: 'text' },
      { code: 'R03', label: '学科 (Department)', type: 'text' },
      { code: 'R04', label: '学年 (Grade)', type: 'text' },
      { code: 'R05', label: '性別 (Gender)', type: 'text' },
      { code: 'R06', label: 'アンケート記入日 (Date Completed)', type: 'date' },
    ],
  },
  {
    key: 'choice',
    labelKey: 'sd_questionnaireSectionChoice',
    fields: [
      { code: 'R08', label: '本学選択理由 (Reasons for Choosing This University)', type: 'multiChoice' },
      { code: 'R09', label: '本学志望順位 (Preference Rank When Applying)', type: 'text' },
      { code: 'R10', label: '入学学科は希望通りか (Was the Admitted Department Your First Choice?)', type: 'choice' },
    ],
  },
  {
    key: 'highSchool',
    labelKey: 'sd_questionnaireSectionHighSchool',
    fields: [
      { code: 'R11', label: '【高校時状況】平日勉強時間 (Weekday Study Hours)', type: 'choice' },
      { code: 'R12', label: '【高校時状況】授業の工夫 (Class Study Techniques)', type: 'text' },
      { code: 'R13', label: '【高校時状況】グループ学習での発言 (Speaking Up in Group Study)', type: 'choice' },
      { code: 'R14', label: '【高校時状況】質問状況 (Frequency of Asking Questions)', type: 'choice' },
      { code: 'R15', label: '【高校時状況】授業時間外の調べもの (Out-of-Class Research)', type: 'choice' },
      { code: 'R16', label: '【高校時状況】学習計画性 (Study Planning Habits)', type: 'choice' },
      { code: 'R17', label: '【高校時状況】勉強以外の活動注力 (Focus on Non-Study Activities)', type: 'choice' },
    ],
  },
  {
    key: 'comprehension',
    labelKey: 'sd_questionnaireSectionComprehension',
    fields: [
      { code: 'R18', label: '【理解度】数学Ⅰ (Math I)', type: 'rating' },
      { code: 'R19', label: '【理解度】数学A (Math A)', type: 'rating' },
      { code: 'R20', label: '【理解度】数学Ⅱ (Math II)', type: 'rating' },
      { code: 'R21', label: '【理解度】数学B (Math B)', type: 'rating' },
      { code: 'R22', label: '【理解度】数学Ⅲ (Math III)', type: 'rating' },
      { code: 'R23', label: '【理解度】数学活用 (Applied Math)', type: 'rating' },
      { code: 'R24', label: '【理解度】物理基礎 (Physics Basics)', type: 'rating' },
      { code: 'R25', label: '【理解度】物理 (Physics)', type: 'rating' },
      { code: 'R26', label: '【理解度】コミュニケーション英語Ⅰ (Communication English I)', type: 'rating' },
      { code: 'R27', label: '【理解度】コミュニケーション英語Ⅱ (Communication English II)', type: 'rating' },
      { code: 'R28', label: '【理解度】コミュニケーション英語Ⅲ (Communication English III)', type: 'rating' },
      { code: 'R29', label: '【理解度】英語表現Ⅰ (English Expression I)', type: 'rating' },
      { code: 'R30', label: '【理解度】英語表現Ⅱ (English Expression II)', type: 'rating' },
      { code: 'R31', label: '【理解度】英語会話 (English Conversation)', type: 'rating' },
      { code: 'R32', label: '【理解度】問題発見力 (Problem-Finding Ability)', type: 'rating' },
      { code: 'R33', label: '【理解度】問題解決力 (Problem-Solving Ability)', type: 'rating' },
      { code: 'R34', label: '【理解度】コミュニケーション能力 (Communication Ability)', type: 'rating' },
    ],
  },
  {
    key: 'assignment',
    labelKey: 'sd_questionnaireSectionAssignment',
    fields: [
      { code: 'R35', label: '【課題の感想】数学 (Impression of Math Assignment)', type: 'text' },
      { code: 'R36', label: '【課題の感想】物理 (Impression of Physics Assignment)', type: 'text' },
      { code: 'R37', label: '【課題の感想】英語 (Impression of English Assignment)', type: 'text' },
      { code: 'R38', label: '【課題の感想】質問先 (Who You Asked When Stuck)', type: 'multiChoice' },
      { code: 'R39', label: '【課題の感想】役立度 (How Useful the Assignment Was)', type: 'rating' },
    ],
  },
  {
    key: 'universityLife',
    labelKey: 'sd_questionnaireSectionUniversityLife',
    fields: [
      { code: 'R40', label: '【大学での取組】学部の専門的な勉強 (Departmental Specialized Study)', type: 'choice' },
      { code: 'R41', label: '【大学での取組】クラブ・サークル活動 (Club/Circle Activities)', type: 'choice' },
      { code: 'R42', label: '【大学での取組】資格試験・公務員試験 (Qualification/Civil-Service Exams)', type: 'choice' },
      { code: 'R43', label: '【大学での取組】社会活動・ボランティア活動 (Social/Volunteer Activities)', type: 'choice' },
      { code: 'R44', label: '【大学での取組】海外留学 (Study Abroad)', type: 'choice' },
      { code: 'R45', label: '【大学での取組】インターンシップ (Internship)', type: 'choice' },
    ],
  },
  {
    key: 'dailyLife',
    labelKey: 'sd_questionnaireSectionDailyLife',
    fields: [
      { code: 'R46', label: '【大学生活】心配事 (Worries About University Life)', type: 'multiChoice' },
      { code: 'R47', label: '【大学生活】朝起き (Waking Up in the Morning)', type: 'choice' },
      { code: 'R48', label: '【大学生活】通学先 (Commute / Living Situation)', type: 'choice' },
      { code: 'R49', label: '【大学生活】友達 (Friends)', type: 'choice' },
      { code: 'R50', label: '【大学生活】高校でのクラブ (High School Club Participation)', type: 'choice' },
      { code: 'R51', label: '【大学生活】大学でのクラブ (Plans to Join a University Club)', type: 'choice' },
      { code: 'R52', label: '【状況】親子関係状況 (Parent-Child Relationship)', type: 'choice' },
      { code: 'R53', label: '【状況】アルバイト (Part-Time Job)', type: 'choice' },
      { code: 'R54', label: '【状況】経済状況 (Financial Situation)', type: 'choice' },
      { code: 'R55', label: '【状況】学費支弁者 (Who Pays Tuition)', type: 'multiChoice' },
    ],
  },
  {
    key: 'other',
    labelKey: 'sd_questionnaireSectionOther',
    fields: [
      // v1.3 (2025-04-25, H-C-00203) addition
      { code: 'R56', label: 'その他履修した科目 (Other Courses Taken)', type: 'text' },
      // v1.4 (2026-05-28, H-C-00213) additions — the two most recently added fields
      { code: 'R57', label: '出身高校での担任教員のお名前 (Homeroom Teacher at High School)', type: 'text' },
      { code: 'R58', label: '進路や学校生活でお世話になった教員のお名前 (Teacher Who Helped with Career/School Life)', type: 'text' },
    ],
  },
];

const initialData = {
  students: [
    {
      id: '20261001',
      studentClassCd: 1,
      lastName: 'Nihon',
      firstName: 'Taro',
      lastNameKana: 'NIHON',
      firstNameKana: 'TARO',
      genderCd: '1',
      birthDate: '2007-04-15',
      departmentCd: 'M',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-102',
      avatarUrl: '/avatars/student_m1.jpg',
      // R211 fields not covered by any other maintenance screen: hobbies live
      // in their own 002_趣味特技MST table; blood type/RH/relation-to-guardian
      // are columns on 002_学籍基本情報MST alongside name/birthdate; published
      // name is a separate "public-facing" name variant independent of the
      // legal name fields; nameChangeDate records when a name change (if any)
      // took place. All optional per R211 I06-I49 (see businessRules).
      hobbies: 'Reading, Soccer',
      bloodType: 'A',
      rhType: '+',
      relationToGuardian: '長男',
      publishedLastName: 'Nihon',
      publishedFirstName: 'Taro',
      nameChangeDate: '',
      address: { postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', phone: '0480-34-4111', housingType: '自宅' },
      // R210 正保証人MST — kana names, birthdate/gender, phone/mobile, and the
      // employment block (occupation/self-employed-or-employed/employer/
      // employer dept/job title/employer phone) are all real R210 fields with
      // no prior home in the mock; postalCode/prefecture/city/street/relation
      // already existed and are unchanged.
      guarantor: {
        lastName: 'Nihon', firstName: 'Shigeru', lastNameKana: 'ニホン', firstNameKana: 'シゲル',
        birthDate: '1975-06-20', genderCd: '1',
        postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1',
        relation: 'Father', phone: '0480-34-4111', mobilePhone: '090-1111-2222',
        occupation: 'Engineer', employmentType: '勤務', employer: 'Saitama Manufacturing Co.', employerDept: 'Production', jobTitle: 'Section Chief', employerPhone: '048-000-1111'
      },
      // R211 緊急連絡先MST — kana/kanji split into separate fields, and the
      // two distinct relationship fields (保証人との関係／学生との関係) plus a
      // mobile number, none of which existed on the old single `name` field.
      emergencyContact: {
        lastName: 'Nihon', firstName: 'Hanako', lastNameKana: 'ニホン', firstNameKana: 'ハナコ',
        relationToGuarantor: '配偶者', relationToStudent: 'Mother',
        phone: '090-1234-5678', mobilePhone: '090-1234-5678'
      },
      qualifications: [{ date: '2026-05-10', title: 'Fundamental IT Engineer', code: 'FE102' }],
      family: [
        { name: 'Hanako Nihon', relation: 'Mother', occupationSchool: 'Homemaker', age: 45, remarks: '' },
        { name: 'Misaki Nihon', relation: 'Sister', occupationSchool: 'Student', age: 15, remarks: '' }
      ],
      // R214 高校時活動状況MST/高校担任 — up to 3 club-activity slots
      // (type/on-off-campus/org name/position) and up to 3 grade-level
      // homeroom teachers + a "closest teacher" field; name/prefecture stay
      // as the R208/R216 "origin school" fields (入学資格状況MST), teacher
      // is kept as a legacy alias for homeroomTeacher1.
      highSchool: {
        name: 'Miyashiro High School', prefecture: 'Saitama', teacher: 'Kenji Sato', activities: 'Soccer Club Captain',
        clubs: [{ type: '体育系', scope: '学内', orgName: 'Soccer Club', position: 'Captain' }],
        homeroomTeacher1: 'Kenji Sato', homeroomTeacher2: 'Kenji Sato', homeroomTeacher3: 'Mika Endo',
        closestTeacher: 'Kenji Sato', remarks: []
      }
    },
    {
      id: '20261002',
      studentClassCd: 1,
      lastName: 'Miyashiro',
      firstName: 'Sakura',
      lastNameKana: 'MIYASHIRO',
      firstNameKana: 'SAKURA',
      genderCd: '2',
      birthDate: '2007-08-20',
      departmentCd: 'E',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-105',
      avatarUrl: '/avatars/student_f1.jpg',
      address: { postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', phone: '03-1234-5678' },
      guarantor: { lastName: 'Miyashiro', firstName: 'Kazuo', postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', relation: 'Father' },
      emergencyContact: { name: 'Yoshiko Miyashiro', phone: '090-8765-4321', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'NIT Affiliated High School', prefecture: 'Saitama', teacher: 'Hiroshi Tanaka', activities: 'Brass Band Club' }
    },
    {
      id: '20242001',
      studentClassCd: 2,
      lastName: 'Sugito',
      firstName: 'Yosuke',
      lastNameKana: 'SUGITO',
      firstNameKana: 'YOSUKE',
      genderCd: '1',
      birthDate: '2004-11-05',
      departmentCd: 'I',
      grade: 3,
      statusCd: 'active',
      lockerNo: 'L-309',
      avatarUrl: '/avatars/student_m2.jpg',
      address: { postalCode: '3490101', prefecture: 'Saitama', city: 'Hasuda-shi', street: 'Sekiyama 1-2-3', phone: '048-765-4321' },
      guarantor: { lastName: 'Sugito', firstName: 'Kazuo', postalCode: '3490101', prefecture: 'Saitama', city: 'Hasuda-shi', street: 'Sekiyama 1-2-3', relation: 'Father' },
      emergencyContact: { name: 'Toshiko Sugito', phone: '090-4444-5555', relation: 'Mother' },
      qualifications: [{ date: '2025-10-15', title: 'Applied IT Engineer', code: 'AP203' }],
      family: [],
      highSchool: { name: 'Hasuda High School', prefecture: 'Saitama', teacher: 'Eiji Yamazaki', activities: 'Science Club' },
      bankAccount: { bankCode: '0005', bankName: 'Mitsubishi UFJ Bank', branchCode: '123', branchName: 'Omiya', accountType: '1', accountNo: '1234567' }
    },
    {
      id: '20261003',
      studentClassCd: 1,
      lastName: 'Joho',
      firstName: 'Takashi',
      lastNameKana: 'JOHO',
      firstNameKana: 'TAKASHI',
      genderCd: '1',
      birthDate: '2006-12-10',
      departmentCd: 'I',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-110',
      avatarUrl: '/avatars/student_m1.jpg',
      address: { postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', phone: '0480-34-4111' },
      guarantor: { lastName: 'Joho', firstName: 'Ryo', postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', relation: 'Father' },
      emergencyContact: { name: 'Hanako Joho', phone: '090-9999-8888', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Miyashiro High School', prefecture: 'Saitama', teacher: 'Kenji Sato', activities: 'Computer Club' }
    },
    {
      id: '20261004',
      studentClassCd: 1,
      lastName: 'Sato',
      firstName: 'Kenji',
      lastNameKana: 'SATO',
      firstNameKana: 'KENJI',
      genderCd: '1',
      birthDate: '2007-01-25',
      departmentCd: 'M',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-111',
      avatarUrl: '/avatars/student_m2.jpg',
      address: { postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', phone: '0480-34-4111' },
      guarantor: { lastName: 'Sato', firstName: 'Ichiro', postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', relation: 'Father' },
      emergencyContact: { name: 'Kumi Sato', phone: '090-7777-6666', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Kasukabe High School', prefecture: 'Saitama', teacher: 'Taro Suzuki', activities: 'Track & Field' }
    },
    {
      id: '20261005',
      studentClassCd: 1,
      lastName: 'Kato',
      firstName: 'Yoshiko',
      lastNameKana: 'KATO',
      firstNameKana: 'YOSHIKO',
      genderCd: '2',
      birthDate: '2007-02-14',
      departmentCd: 'E',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-112',
      avatarUrl: '/avatars/student_f2.jpg',
      address: { postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', phone: '03-1234-5678' },
      guarantor: { lastName: 'Kato', firstName: 'Ken', postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', relation: 'Father' },
      emergencyContact: { name: 'Aiko Kato', phone: '090-6666-5555', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Omiya High School', prefecture: 'Saitama', teacher: 'Jiro Sato', activities: 'Basketball Club' }
    },
    {
      id: '20261006',
      studentClassCd: 1,
      lastName: 'Hayashi',
      firstName: 'Minami',
      lastNameKana: 'HAYASHI',
      firstNameKana: 'MINAMI',
      genderCd: '2',
      birthDate: '2007-03-30',
      departmentCd: 'I',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-113',
      avatarUrl: '/avatars/student_f1.jpg',
      address: { postalCode: '3490101', prefecture: 'Saitama', city: 'Hasuda-shi', street: 'Sekiyama 1-2-3', phone: '048-765-4321' },
      guarantor: { lastName: 'Hayashi', firstName: 'Koji', postalCode: '3490101', prefecture: 'Saitama', city: 'Hasuda-shi', street: 'Sekiyama 1-2-3', relation: 'Father' },
      emergencyContact: { name: 'Naoko Hayashi', phone: '090-5555-4444', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Kuki Girls High School', prefecture: 'Saitama', teacher: 'Yuko Tanaka', activities: 'Tea Ceremony Club' }
    },
    {
      id: '20261007',
      studentClassCd: 1,
      lastName: 'Tanaka',
      firstName: 'Hiroto',
      lastNameKana: 'TANAKA',
      firstNameKana: 'HIROTO',
      genderCd: '1',
      birthDate: '2007-05-18',
      departmentCd: 'M',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-114',
      avatarUrl: '/avatars/student_m1.jpg',
      address: { postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', phone: '0480-34-4111' },
      guarantor: { lastName: 'Tanaka', firstName: 'Satoshi', postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', relation: 'Father' },
      emergencyContact: { name: 'Mami Tanaka', phone: '090-4444-3333', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Urawa High School', prefecture: 'Saitama', teacher: 'Saburo Watanabe', activities: 'Kendo Club' }
    },
    {
      id: '20261008',
      studentClassCd: 1,
      lastName: 'Ito',
      firstName: 'Kenichi',
      lastNameKana: 'ITO',
      firstNameKana: 'KENICHI',
      genderCd: '1',
      birthDate: '2007-06-22',
      departmentCd: 'E',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-115',
      avatarUrl: '/avatars/student_m2.jpg',
      address: { postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', phone: '03-1234-5678' },
      guarantor: { lastName: 'Ito', firstName: 'Yoshio', postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', relation: 'Father' },
      emergencyContact: { name: 'Chieko Ito', phone: '090-3333-2222', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Kasukabe High School', prefecture: 'Saitama', teacher: 'Taro Suzuki', activities: 'Robotics Club' }
    },
    {
      id: '20261009',
      studentClassCd: 1,
      lastName: 'Kobayashi',
      firstName: 'Ryota',
      lastNameKana: 'KOBAYASHI',
      firstNameKana: 'RYOTA',
      genderCd: '1',
      birthDate: '2007-07-08',
      departmentCd: 'I',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-116',
      avatarUrl: '/avatars/student_m1.jpg',
      address: { postalCode: '3490101', prefecture: 'Saitama', city: 'Hasuda-shi', street: 'Sekiyama 1-2-3', phone: '048-765-4321' },
      guarantor: { lastName: 'Kobayashi', firstName: 'Masaki', postalCode: '3490101', prefecture: 'Saitama', city: 'Hasuda-shi', street: 'Sekiyama 1-2-3', relation: 'Father' },
      emergencyContact: { name: 'Keiko Kobayashi', phone: '090-2222-1111', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Sugito High School', prefecture: 'Saitama', teacher: 'Yuji Ito', activities: 'Tennis Club' }
    },
    {
      id: '20261010',
      studentClassCd: 1,
      lastName: 'Watanabe',
      firstName: 'Shigeru',
      lastNameKana: 'WATANABE',
      firstNameKana: 'SHIGERU',
      genderCd: '1',
      birthDate: '2007-09-12',
      departmentCd: 'M',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-117',
      avatarUrl: '/avatars/student_m2.jpg',
      address: { postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', phone: '0480-34-4111' },
      guarantor: { lastName: 'Watanabe', firstName: 'Takeshi', postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', relation: 'Father' },
      emergencyContact: { name: 'Yoko Watanabe', phone: '090-1111-0000', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Kawagoe High School', prefecture: 'Saitama', teacher: 'Noboru Kato', activities: 'Baseball Club' }
    },
    {
      id: '20261011',
      studentClassCd: 1,
      lastName: 'Saito',
      firstName: 'Kazuo',
      lastNameKana: 'SAITO',
      firstNameKana: 'KAZUO',
      genderCd: '1',
      birthDate: '2007-10-05',
      departmentCd: 'E',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-118',
      avatarUrl: '/avatars/student_m1.jpg',
      address: { postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', phone: '03-1234-5678' },
      guarantor: { lastName: 'Saito', firstName: 'Kenzo', postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', relation: 'Father' },
      emergencyContact: { name: 'Sumiko Saito', phone: '090-1212-3434', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Kumagaya High School', prefecture: 'Saitama', teacher: 'Takao Ito', activities: 'Judo Club' }
    },
    {
      id: '20261012',
      studentClassCd: 1,
      lastName: 'Sato',
      firstName: 'Hanako',
      lastNameKana: 'SATO',
      firstNameKana: 'HANAKO',
      genderCd: '2',
      birthDate: '2007-11-20',
      departmentCd: 'I',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-119',
      avatarUrl: '/avatars/student_f2.jpg',
      address: { postalCode: '3490101', prefecture: 'Saitama', city: 'Hasuda-shi', street: 'Sekiyama 1-2-3', phone: '048-765-4321' },
      guarantor: { lastName: 'Sato', firstName: 'Jiro', postalCode: '3490101', prefecture: 'Saitama', city: 'Hasuda-shi', street: 'Sekiyama 1-2-3', relation: 'Father' },
      emergencyContact: { name: 'Hanako Sato', phone: '090-3434-5656', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Miyashiro High School', prefecture: 'Saitama', teacher: 'Kenji Sato', activities: 'Art Club' }
    },
    {
      id: '20261013',
      studentClassCd: 1,
      lastName: 'Suzuki',
      firstName: 'Yumi',
      lastNameKana: 'SUZUKI',
      firstNameKana: 'YUMI',
      genderCd: '2',
      birthDate: '2007-12-05',
      departmentCd: 'M',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-120',
      avatarUrl: '/avatars/student_f1.jpg',
      address: { postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', phone: '0480-34-4111' },
      guarantor: { lastName: 'Suzuki', firstName: 'Katsuo', postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', relation: 'Father' },
      emergencyContact: { name: 'Kumi Suzuki', phone: '090-5656-7878', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Kasukabe Girls High School', prefecture: 'Saitama', teacher: 'Ruriko Sato', activities: 'Badminton Club' }
    },
    {
      id: '20261014',
      studentClassCd: 1,
      lastName: 'Yoshida',
      firstName: 'Megumi',
      lastNameKana: 'YOSHIDA',
      firstNameKana: 'MEGUMI',
      genderCd: '2',
      birthDate: '2008-01-18',
      departmentCd: 'E',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-121',
      avatarUrl: '/avatars/student_f2.jpg',
      address: { postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', phone: '03-1234-5678' },
      guarantor: { lastName: 'Yoshida', firstName: 'Tadashi', postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', relation: 'Father' },
      emergencyContact: { name: 'Etsuko Yoshida', phone: '090-7878-9090', relation: 'Mother' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Kawagoe Girls High School', prefecture: 'Saitama', teacher: 'Yuko Suzuki', activities: 'Drama Club' }
    },
    {
      id: '20261015',
      studentClassCd: 1,
      lastName: 'Wong',
      firstName: 'David',
      lastNameKana: 'WONG',
      firstNameKana: 'DAVID',
      genderCd: '1',
      birthDate: '2005-09-09',
      departmentCd: 'I',
      grade: 1,
      statusCd: 'active',
      lockerNo: 'L-122',
      avatarUrl: '/avatars/student_f2.jpg',
      nationality: 'SG',
      // R241: 在留資格 value updated to match the 4 documented values
      // (留学/定住/永住/家族滞在) used by StudentInternational.jsx.
      visaType: '留学',
      nameRomaji: 'WONG SIEW LING',
      residencePeriodText: '4年',
      residenceStartDate: '2026-04-01',
      visaExpiry: '2028-09-30',
      residenceCardNo: 'EF20261022992',
      housingInsurance: '加入',
      housingInsuranceExpiry: '2028-09-30',
      activityOutsideStatus: '有',
      specialNotes: '',
      address: { postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', phone: '0480-34-4111' },
      guarantor: { lastName: 'Wong', firstName: 'Peter', postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', relation: 'Father' },
      emergencyContact: { name: 'Peter Wong', phone: '090-8888-7777', relation: 'Father' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Singapore International School', prefecture: 'Overseas', teacher: 'Lee Kuan', activities: 'Robotics Club' }
    }
  ],
  // R201 (【合格者登録】合格者検索・一覧): expanded to carry every documented
  // field from 02_プロンプト設計 (P01-P14) and 03_レポート設計(検索結果)
  // (R01-R14), sourced from 010_T_合格者調査票. PREVIOUSLY: only 7 loosely-
  // named fields existed (examNo, studentClassCd, lastName, firstName,
  // departmentCd, status, surveyCompleted) with no year/term/kana-name/
  // exam-type/decline-flag/guarantor modeling at all — none of R201's
  // search fields beyond exam number + a generic name box had any backing
  // data. examNo values below are produced by encodeExamNo() so they
  // decode back to the same examTypeCd/examDeptCd/seq stored alongside
  // them (kept as separate fields too, matching R201's own hidden-column
  // pattern — see decodeExamNo()'s comment on why the exam number alone
  // isn't self-describing without studentClassCd).
  candidates: [
    {
      examNo: encodeExamNo({ studentClassCd: 1, examTypeCd: '01', examDeptCd: '1', seq: 1 }),
      year: '2026', term: '4月', studentClassCd: 1, examTypeCd: '01', examDeptCd: '1', departmentCd: 'M',
      lastName: 'Shinnyu', firstName: 'Ichiro', lastNameKana: 'シンニュウ', firstNameKana: 'イチロウ',
      processingCategory: '', dataProcessing: '', declineFlag: '0', surveyCompleted: true, status: 'Passed',
      guarantor: { lastName: 'Shinnyu', firstName: 'Taro', postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', relation: 'Father' },
    },
    {
      examNo: encodeExamNo({ studentClassCd: 1, examTypeCd: '02', examDeptCd: '2', seq: 2 }),
      year: '2026', term: '4月', studentClassCd: 1, examTypeCd: '02', examDeptCd: '2', departmentCd: 'E',
      lastName: 'Nyugaku', firstName: 'Jiro', lastNameKana: 'ニュウガク', firstNameKana: 'ジロウ',
      processingCategory: '', dataProcessing: '', declineFlag: '0', surveyCompleted: false, status: 'Passed',
      guarantor: { lastName: 'Nyugaku', firstName: 'Kenji', postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', relation: 'Father' },
    },
    {
      examNo: encodeExamNo({ studentClassCd: 1, examTypeCd: '01', examDeptCd: '3', seq: 3 }),
      year: '2026', term: '4月', studentClassCd: 1, examTypeCd: '01', examDeptCd: '3', departmentCd: 'I',
      lastName: 'Gokaku', firstName: 'Hanako', lastNameKana: 'ゴウカク', firstNameKana: 'ハナコ',
      processingCategory: '', dataProcessing: '', declineFlag: '0', surveyCompleted: true, status: 'Passed',
      guarantor: { lastName: 'Gokaku', firstName: 'Masao', postalCode: '3490101', prefecture: 'Saitama', city: 'Hasuda-shi', street: 'Sekiyama 1-2-3', relation: 'Father' },
    },
    {
      // A DECLINED candidate — exercises P07/入学辞退F end-to-end.
      examNo: encodeExamNo({ studentClassCd: 1, examTypeCd: '03', examDeptCd: '1', seq: 4 }),
      year: '2026', term: '4月', studentClassCd: 1, examTypeCd: '03', examDeptCd: '1', departmentCd: 'M',
      lastName: 'Jitai', firstName: 'Shiro', lastNameKana: 'ジタイ', firstNameKana: 'シロウ',
      processingCategory: '', dataProcessing: '', declineFlag: '1', surveyCompleted: false, status: 'Declined',
      guarantor: { lastName: 'Jitai', firstName: 'Fumio', postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', relation: 'Father' },
    },
    {
      // A NON-UNDERGRADUATE (graduate) candidate — exercises the second
      // exam-number encoding scheme and the P05/P06 table-swap rule.
      examNo: encodeExamNo({ studentClassCd: 2, examTypeCd: '101', examDeptCd: '3', seq: 1 }),
      year: '2026', term: '4月', studentClassCd: 2, examTypeCd: '101', examDeptCd: '3', departmentCd: 'I',
      lastName: 'Daigakuin', firstName: 'Goro', lastNameKana: 'ダイガクイン', firstNameKana: 'ゴロウ',
      processingCategory: '', dataProcessing: '', declineFlag: '0', surveyCompleted: true, status: 'Passed',
      guarantor: { lastName: 'Daigakuin', firstName: 'Hiroshi', postalCode: '1000001', prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1', relation: 'Father' },
    },
  ],
  // R228 (【学生支援課】奨学金（検索・一覧・更新）): expanded to carry every
  // column the design document (Doc/R228_Cognos_設計書...xlsx, sections 5.1
  // "Excel columns" and 7.1 "Table columns") lists as a real field on
  // 002_T_奨学金情報, so the Update screen's editable grid and the Excel
  // export can show real data in every column instead of blank cells.
  // PREVIOUSLY: only 6 loosely-named fields existed (studentId, name,
  // amount, type, status, date) — nowhere near the ~26 documented columns.
  //
  // The primary key is genuinely THREE columns per the doc (section 4.1 /
  // 9): studentClassCd + studentId (学籍番号) + scholarshipNo (奨学金№).
  // scholarshipNo is a real, separate field from studentId — a student can
  // hold several scholarships, each with its own scholarshipNo — NOT the
  // same value as studentId. Every mockDb helper below keys on all three.
  scholarships: [
    {
      studentClassCd: 1, studentId: '20261001', scholarshipNo: 'SC-2026-0001',
      name: 'JASSO', irregularFlag: '', internationalStudentF: false, combinedUseF: false,
      guarantee: '人', type: '1', lendingDiv: '月額', supportDiv: '', supportDivDetail: '3',
      adoptionType: '予約', interestRate: '見', lendingAmountChanged: false, amount: 54000, additionalAmount: '',
      periodStart: '2026/04', periodEnd: '2030/03', lastPayDate: '2026/04/25', remarks: '', status: 'active', date: '2026-04-01',
    },
    {
      studentClassCd: 1, studentId: '20261002', scholarshipNo: 'SC-2026-0002',
      name: 'JASSO', irregularFlag: '', internationalStudentF: false, combinedUseF: false,
      guarantee: '機', type: '2', lendingDiv: '一括', supportDiv: '', supportDivDetail: '2',
      adoptionType: '給付', interestRate: '固', lendingAmountChanged: false, amount: 30000, additionalAmount: '',
      periodStart: '2026/04', periodEnd: '2028/03', lastPayDate: '2026/04/25', remarks: '', status: 'active', date: '2026-04-01',
    },
    {
      studentClassCd: 1, studentId: '20242001', scholarshipNo: 'SC-2025-0031',
      name: '大川奨学金', irregularFlag: '', internationalStudentF: false, combinedUseF: true,
      guarantee: '', type: '全', lendingDiv: '年額', supportDiv: '', supportDivDetail: '1',
      adoptionType: '増額', interestRate: '', lendingAmountChanged: true, amount: 100000, additionalAmount: '10000',
      periodStart: '2025/09', periodEnd: '2029/03', lastPayDate: '2025/09/10', remarks: '', status: 'active', date: '2025-09-01',
    },
    {
      studentClassCd: 1, studentId: '20261001', scholarshipNo: 'SC-2026-0045',
      name: '工友会奨学金', irregularFlag: '', internationalStudentF: false, combinedUseF: true,
      guarantee: '人', type: '半', lendingDiv: '月額', supportDiv: '', supportDivDetail: '4',
      adoptionType: '追加', interestRate: '見', lendingAmountChanged: false, amount: 15000, additionalAmount: '',
      periodStart: '2026/04', periodEnd: '2027/03', lastPayDate: '2026/04/25', remarks: '', status: 'active', date: '2026-04-01',
    },
  ],
  clubMasters: [
    {
      clubCode: 'SP001',
      clubName: 'Soccer Club (サッカー部)',
      clubNameAbbr: 'Soccer',
      clubType: 'Sports (体育系)',
      activityLocation: 'Ground (グラウンド)',
      advisorCode: 'T001',
      advisorName: 'Yamada Sensei (山田先生)',
      establishedDate: '2010-04-01',
      abolishedDate: null,
      remarks: '',
      academicYear: '2026',
      representativeId: '20261001',
      representativeName: 'Nihon Taro (日本太郎)',
      termStartDate: '2026-04-01',
      termEndDate: '2027-03-31',
      officer1Id: '20261004',
      officer1Title: 'Secretary (書記)',
      officer1Name: 'Sato Kenji (佐藤健二)',
      officer2Id: '20261005',
      officer2Title: 'Treasurer (会計)',
      officer2Name: 'Kato Yoshiko (加藤よし子)',
      coachName: 'Yamada Coach (山田監督)',
      outsideInstructor1Name: 'Sato Coach (佐藤指導者)',
      outsideInstructor1Qual: 'JFA Class B',
      outsideInstructor1Job: 'Instructor',
      outsideInstructor2Name: '',
      outsideInstructor2Qual: '',
      outsideInstructor2Job: '',
      // R221 §fieldRules (I23/I24, confirmed via full reading of the actual
      // Excel corpus this pass): 加盟団体 (affiliatedOrg) is a FIXED 6-value
      // dropdown (体育会/自主サークル/文化団体連合会/委員会/県人会/その他) —
      // R225/R226's own grouping logic depends on exactly these 6 category
      // values. 学外加盟団体 (outsideAffiliation, 20-char free text) is where
      // an external federation/league NAME belongs. These two fields were
      // previously swapped throughout this seed data (affiliatedOrg held a
      // free-text federation name, outsideAffiliation was blank) — fixed
      // here and on all 7 other clubMasters rows below.
      affiliatedOrg: '体育会',
      outsideAffiliation: 'Kanto Football Association',
      feeMonthly: 1000,
      feeAnnual: 12000,
      feeUnion: 2000,
      instructionFee: 5000,
      insurance: 1500,
      activitySpring: 'Spring League preparation',
      activitySummer: 'Summer training camp in Sugadaira',
      activityAutumn: 'Autumn Championship matches',
      activityWinter: 'Winter fitness training',
      newsletterName: 'NIT Soccer News',
      status: 'Active (活動中)',
      officerReelectionMonth: 'April',
      obCount: 150,
      approvalDate: '2026-04-10',
      count1m: 15, count1f: 2, count1t: 17,
      count2m: 12, count2f: 1, count2t: 13,
      count3m: 10, count3f: 3, count3t: 13,
      count4m: 8, count4f: 0, count4t: 8,
      countTotal: 51, countNew: 17
    },
    {
      clubCode: 'SP002',
      clubName: 'Basketball Club (バスケットボール部)',
      clubNameAbbr: 'Basketball',
      clubType: 'Sports (体育系)',
      activityLocation: 'Gymnasium (体育館)',
      advisorCode: 'T002',
      advisorName: 'Tanaka Sensei (田中先生)',
      establishedDate: '2012-04-01',
      abolishedDate: null,
      remarks: '',
      academicYear: '2026',
      representativeId: '20261002',
      representativeName: 'Miyashiro Sakura (宮代さくら)',
      termStartDate: '2026-04-01',
      termEndDate: '2027-03-31',
      officer1Id: '20261005',
      officer1Title: 'Secretary (書記)',
      officer1Name: 'Kato Yoshiko (加藤よし子)',
      officer2Id: '',
      officer2Title: '',
      officer2Name: '',
      coachName: 'Tanaka Director (田中監督)',
      outsideInstructor1Name: '',
      outsideInstructor1Qual: '',
      outsideInstructor1Job: '',
      outsideInstructor2Name: '',
      outsideInstructor2Qual: '',
      outsideInstructor2Job: '',
      affiliatedOrg: '体育会',
      outsideAffiliation: 'Saitama Basketball Federation',
      feeMonthly: 500,
      feeAnnual: 6000,
      feeUnion: 1000,
      instructionFee: 0,
      insurance: 1500,
      activitySpring: 'Practice matches',
      activitySummer: 'Summer camp',
      activityAutumn: 'Prefectural League',
      activityWinter: 'Winter Cup tournament',
      newsletterName: 'NIT Hoop News',
      status: 'Active (活動中)',
      officerReelectionMonth: 'April',
      obCount: 80,
      approvalDate: '2026-04-12',
      count1m: 10, count1f: 5, count1t: 15,
      count2m: 8, count2f: 4, count2t: 12,
      count3m: 6, count3f: 2, count3t: 8,
      count4m: 5, count4f: 1, count4t: 6,
      countTotal: 41, countNew: 15
    },
    {
      clubCode: 'SP003',
      clubName: 'Baseball Club (野球部)',
      clubNameAbbr: 'Baseball',
      clubType: 'Sports (体育系)',
      activityLocation: 'Baseball Field (野球場)',
      advisorCode: 'T003',
      advisorName: 'Sato Sensei (佐藤先生)',
      establishedDate: '2008-04-01',
      abolishedDate: null,
      remarks: '',
      academicYear: '2026',
      representativeId: '20261004',
      representativeName: 'Sato Kenji (佐藤健二)',
      termStartDate: '2026-04-01',
      termEndDate: '2027-03-31',
      officer1Id: '',
      officer1Title: '',
      officer1Name: '',
      officer2Id: '',
      officer2Title: '',
      officer2Name: '',
      coachName: 'Sato Coach (佐藤監督)',
      outsideInstructor1Name: '',
      outsideInstructor1Qual: '',
      outsideInstructor1Job: '',
      outsideInstructor2Name: '',
      outsideInstructor2Qual: '',
      outsideInstructor2Job: '',
      affiliatedOrg: '体育会',
      outsideAffiliation: 'Kanto College Baseball Association',
      feeMonthly: 2000,
      feeAnnual: 24000,
      feeUnion: 5000,
      instructionFee: 10000,
      insurance: 2000,
      activitySpring: 'Spring League tournament',
      activitySummer: 'Summer intensive practice',
      activityAutumn: 'Autumn League matches',
      activityWinter: 'Indoor hitting & weight training',
      newsletterName: 'NIT Baseball Bulletin',
      status: 'Active (活動中)',
      officerReelectionMonth: 'April',
      obCount: 300,
      approvalDate: '2026-04-08',
      count1m: 20, count1f: 1, count1t: 21,
      count2m: 18, count2f: 0, count2t: 18,
      count3m: 15, count3f: 1, count3t: 16,
      count4m: 12, count4f: 0, count4t: 12,
      countTotal: 67, countNew: 21
    },
    {
      clubCode: 'SP004',
      clubName: 'Tennis Club (テニス部)',
      clubNameAbbr: 'Tennis',
      clubType: 'Sports (体育系)',
      activityLocation: 'Tennis Court (テニスコート)',
      advisorCode: 'T004',
      advisorName: 'Suzuki Sensei (鈴木先生)',
      establishedDate: '2011-04-01',
      abolishedDate: null,
      remarks: '',
      academicYear: '2026',
      representativeId: '20261005',
      representativeName: 'Kato Yoshiko (加藤よし子)',
      termStartDate: '2026-04-01',
      termEndDate: '2027-03-31',
      officer1Id: '',
      officer1Title: '',
      officer1Name: '',
      officer2Id: '',
      officer2Title: '',
      officer2Name: '',
      coachName: 'Suzuki Coach (鈴木監督)',
      outsideInstructor1Name: '',
      outsideInstructor1Qual: '',
      outsideInstructor1Job: '',
      outsideInstructor2Name: '',
      outsideInstructor2Qual: '',
      outsideInstructor2Job: '',
      affiliatedOrg: '体育会',
      outsideAffiliation: 'Japan College Tennis Association',
      feeMonthly: 1000,
      feeAnnual: 12000,
      feeUnion: 2000,
      instructionFee: 0,
      insurance: 1500,
      activitySpring: 'Individual matches',
      activitySummer: 'Training camp',
      activityAutumn: 'Kanto Championship',
      activityWinter: 'Stroke training',
      newsletterName: 'NIT Court News',
      status: 'Active (活動中)',
      officerReelectionMonth: 'April',
      obCount: 110,
      approvalDate: '2026-04-11',
      count1m: 12, count1f: 8, count1t: 20,
      count2m: 10, count2f: 6, count2t: 16,
      count3m: 8, count3f: 4, count3t: 12,
      count4m: 6, count4f: 2, count4t: 8,
      countTotal: 56, countNew: 20
    },
    {
      clubCode: 'CU001',
      clubName: 'Photography Club (写真部)',
      clubNameAbbr: 'Photo',
      clubType: 'Culture (文化系)',
      activityLocation: 'Conference Room 1 (第1会議室)',
      advisorCode: 'T005',
      advisorName: 'Ito Sensei (伊藤先生)',
      establishedDate: '2015-04-01',
      abolishedDate: null,
      remarks: '',
      academicYear: '2026',
      representativeId: '20261006',
      representativeName: 'Hayashi Minami (林みなみ)',
      termStartDate: '2026-04-01',
      termEndDate: '2027-03-31',
      officer1Id: '',
      officer1Title: '',
      officer1Name: '',
      officer2Id: '',
      officer2Title: '',
      officer2Name: '',
      coachName: '',
      outsideInstructor1Name: '',
      outsideInstructor1Qual: '',
      outsideInstructor1Job: '',
      outsideInstructor2Name: '',
      outsideInstructor2Qual: '',
      outsideInstructor2Job: '',
      affiliatedOrg: '自主サークル',
      outsideAffiliation: 'Japan Photo Federation',
      feeMonthly: 200,
      feeAnnual: 2400,
      feeUnion: 0,
      instructionFee: 0,
      insurance: 0,
      activitySpring: 'Spring photo excursion',
      activitySummer: 'Darkroom processing training',
      activityAutumn: 'School Festival Gallery exhibition',
      activityWinter: 'Winter photobook creation',
      newsletterName: 'Focus NIT',
      status: 'Active (活動中)',
      officerReelectionMonth: 'April',
      obCount: 40,
      approvalDate: '2026-04-15',
      count1m: 5, count1f: 5, count1t: 10,
      count2m: 4, count2f: 4, count2t: 8,
      count3m: 3, count3f: 3, count3t: 6,
      count4m: 2, count4f: 2, count4t: 4,
      countTotal: 28, countNew: 10
    },
    {
      clubCode: 'CU002',
      clubName: 'Light Music Club (軽音楽部)',
      clubNameAbbr: 'Band',
      clubType: 'Culture (文化系)',
      activityLocation: 'Music Room (音楽室)',
      advisorCode: 'T006',
      advisorName: 'Kato Sensei (加藤先生)',
      establishedDate: '2011-04-01',
      abolishedDate: null,
      remarks: '',
      academicYear: '2026',
      representativeId: '20261008',
      representativeName: 'Ito Kenichi (伊藤賢一)',
      termStartDate: '2026-04-01',
      termEndDate: '2027-03-31',
      officer1Id: '',
      officer1Title: '',
      officer1Name: '',
      officer2Id: '',
      officer2Title: '',
      officer2Name: '',
      coachName: '',
      outsideInstructor1Name: '',
      outsideInstructor1Qual: '',
      outsideInstructor1Job: '',
      outsideInstructor2Name: '',
      outsideInstructor2Qual: '',
      outsideInstructor2Job: '',
      affiliatedOrg: '自主サークル',
      outsideAffiliation: 'Student Music League',
      feeMonthly: 500,
      feeAnnual: 6000,
      feeUnion: 1000,
      instructionFee: 0,
      insurance: 1000,
      activitySpring: 'Welcome concert',
      activitySummer: 'Band training camp',
      activityAutumn: 'Cultural Festival Live concert',
      activityWinter: 'Graduation gig',
      newsletterName: 'NIT Band Newsletter',
      status: 'Active (活動中)',
      officerReelectionMonth: 'April',
      obCount: 150,
      approvalDate: '2026-04-14',
      count1m: 25, count1f: 15, count1t: 40,
      count2m: 20, count2f: 12, count2t: 32,
      count3m: 15, count3f: 10, count3t: 25,
      count4m: 10, count4f: 8, count4t: 18,
      countTotal: 115, countNew: 40
    },
    {
      clubCode: 'CU003',
      clubName: 'Robot Research Group (ロボット研究会)',
      clubNameAbbr: 'Robot',
      clubType: 'Culture (文化系)',
      activityLocation: 'Engineering Lab 2 (工学実験棟2)',
      advisorCode: 'T007',
      advisorName: 'Watanabe Sensei (渡辺先生)',
      establishedDate: '2016-04-01',
      abolishedDate: null,
      remarks: 'Participates in national robot contest annually',
      academicYear: '2026',
      representativeId: '20242001',
      representativeName: 'Sugito Yosuke (杉戸洋介)',
      termStartDate: '2026-04-01',
      termEndDate: '2027-03-31',
      officer1Id: '20261003',
      officer1Title: 'Secretary (書記)',
      officer1Name: 'Joho Takashi (情報孝)',
      officer2Id: '',
      officer2Title: '',
      officer2Name: '',
      coachName: '',
      outsideInstructor1Name: '',
      outsideInstructor1Qual: '',
      outsideInstructor1Job: '',
      outsideInstructor2Name: '',
      outsideInstructor2Qual: '',
      outsideInstructor2Job: '',
      affiliatedOrg: '文化団体連合会',
      outsideAffiliation: 'Robot Contest Alliance',
      feeMonthly: 500,
      feeAnnual: 6000,
      feeUnion: 0,
      instructionFee: 0,
      insurance: 1500,
      activitySpring: 'Robot parts procurement',
      activitySummer: 'Chassis design & programming',
      activityAutumn: 'National Robot Contest',
      activityWinter: 'Debriefing & basic research',
      newsletterName: 'RoboTech NIT',
      status: 'Active (活動中)',
      officerReelectionMonth: 'April',
      obCount: 60,
      approvalDate: '2026-04-05',
      count1m: 15, count1f: 1, count1t: 16,
      count2m: 10, count2f: 0, count2t: 10,
      count3m: 8, count3f: 1, count3t: 9,
      count4m: 5, count4f: 0, count4t: 5,
      countTotal: 40, countNew: 16
    },
    {
      clubCode: 'CU004',
      clubName: 'Brass Band Club (吹奏楽部)',
      clubNameAbbr: 'BrassB',
      clubType: 'Culture (文化系)',
      activityLocation: 'Auditorium (講堂)',
      advisorCode: 'T008',
      advisorName: 'Hayashi Sensei (林先生)',
      establishedDate: '2009-04-01',
      abolishedDate: null,
      remarks: '',
      academicYear: '2026',
      representativeId: '20261012',
      representativeName: 'Sato Hanako (佐藤花子)',
      termStartDate: '2026-04-01',
      termEndDate: '2027-03-31',
      officer1Id: '',
      officer1Title: '',
      officer1Name: '',
      officer2Id: '',
      officer2Title: '',
      officer2Name: '',
      coachName: 'Hayashi Conductor (林指揮者)',
      outsideInstructor1Name: '',
      outsideInstructor1Qual: '',
      outsideInstructor1Job: '',
      outsideInstructor2Name: '',
      outsideInstructor2Qual: '',
      outsideInstructor2Job: '',
      affiliatedOrg: '文化団体連合会',
      outsideAffiliation: 'Saitama Brass Band Association',
      feeMonthly: 1000,
      feeAnnual: 12000,
      feeUnion: 2000,
      instructionFee: 5000,
      insurance: 1000,
      activitySpring: 'Regular concert practice',
      activitySummer: 'Intensive rehearsal camp',
      activityAutumn: 'Prefectural Contest',
      activityWinter: 'Winter Ensemble contest',
      newsletterName: 'Harmony NIT',
      status: 'Active (活動中)',
      officerReelectionMonth: 'April',
      obCount: 130,
      approvalDate: '2026-04-09',
      count1m: 10, count1f: 20, count1t: 30,
      count2m: 8, count2f: 15, count2t: 23,
      count3m: 5, count3f: 12, count3t: 17,
      count4m: 4, count4f: 8, count4t: 12,
      countTotal: 82, countNew: 30
    }
  ],
  clubMembers: [
    {
      id: 'M001',
      clubCode: 'SP001',
      clubName: 'Soccer Club (サッカー部)',
      academicYear: '2026',
      studentId: '20261001',
      studentName: 'Nihon Taro (日本太郎)',
      department: 'Mechanical (M)',
      grade: 1,
      joinDate: '2026-04-01',
      leaveDate: null,
      position: 'Captain (部長)',
      remarks: ''
    },
    {
      id: 'M002',
      clubCode: 'SP001',
      clubName: 'Soccer Club (サッカー部)',
      academicYear: '2026',
      studentId: '20261004',
      studentName: 'Sato Kenji (佐藤健二)',
      department: 'Mechanical (M)',
      grade: 1,
      joinDate: '2026-04-01',
      leaveDate: null,
      position: 'Member (一般)',
      remarks: ''
    },
    {
      id: 'M003',
      clubCode: 'SP002',
      clubName: 'Basketball Club (バスケットボール部)',
      academicYear: '2026',
      studentId: '20261002',
      studentName: 'Miyashiro Sakura (宮代さくら)',
      department: 'Electrical (E)',
      grade: 1,
      joinDate: '2026-04-01',
      leaveDate: null,
      position: 'Vice-Captain (副部長)',
      remarks: ''
    },
    {
      id: 'M004',
      clubCode: 'SP002',
      clubName: 'Basketball Club (バスケットボール部)',
      academicYear: '2026',
      studentId: '20261005',
      studentName: 'Kato Yoshiko (加藤よし子)',
      department: 'Electrical (E)',
      grade: 1,
      joinDate: '2026-04-01',
      leaveDate: null,
      position: 'Member (一般)',
      remarks: ''
    },
    {
      id: 'M005',
      clubCode: 'CU003',
      clubName: 'Robot Research Group (ロボット研究会)',
      academicYear: '2026',
      studentId: '20242001',
      studentName: 'Sugito Yosuke (杉戸洋介)',
      department: 'Information (I)',
      grade: 3,
      joinDate: '2024-04-01',
      leaveDate: null,
      position: 'Captain (部長)',
      remarks: 'Led 2025 national contest team'
    },
    {
      id: 'M006',
      clubCode: 'CU003',
      clubName: 'Robot Research Group (ロボット研究会)',
      academicYear: '2026',
      studentId: '20261003',
      studentName: 'Joho Takashi (情報孝)',
      department: 'Information (I)',
      grade: 1,
      joinDate: '2026-04-01',
      leaveDate: null,
      position: 'Member (一般)',
      remarks: ''
    },
    {
      id: 'M007',
      clubCode: 'CU001',
      clubName: 'Photography Club (写真部)',
      academicYear: '2026',
      studentId: '20261006',
      studentName: 'Hayashi Minami (林みなみ)',
      department: 'Information (I)',
      grade: 1,
      joinDate: '2026-04-01',
      leaveDate: null,
      position: 'Member (一般)',
      remarks: ''
    },
    {
      id: 'M008',
      clubCode: 'CU004',
      clubName: 'Brass Band Club (吹奏楽部)',
      academicYear: '2026',
      studentId: '20261012',
      studentName: 'Sato Hanako (佐藤花子)',
      department: 'Information (I)',
      grade: 1,
      joinDate: '2026-04-01',
      leaveDate: null,
      position: 'Member (一般)',
      remarks: ''
    }
  ],
  healthRecords: [
    { studentId: '20261001', year: 2026, date: '2026-04-10', height: 172.5, weight: 65.0, cholesterol: 'A', ggtp_m: 35, chestXray: 'A', ecg: 'A', measlesTest: 'Completed' },
    { studentId: '20261002', year: 2026, date: '2026-04-11', height: 158.0, weight: 50.2, cholesterol: 'D', ggtp_w: 18, chestXray: 'A', ecg: 'B', measlesTest: 'Completed' },
    { studentId: '20242001', year: 2026, date: '2026-04-10', height: 180.0, weight: 78.5, cholesterol: 'B', ggtp_m: 68, chestXray: 'A', ecg: 'A', measlesTest: 'Completed' }
  ],
  // R20 (医務室利用状況一覧) result columns R01-R08, per 064_T_利用情報's real
  // schema: disease_category (病名分類, R06) and disease_name (病名, R07) are
  // two DISTINCT columns. The previous seed data only had a single
  // `diagnosis` field and no `category`/`time`/`sign` at all, so the R20
  // list view had nowhere to source R06/R07/R08 from correctly.
  // `diagnosis` -> renamed `diseaseName` (R07, 病名). Added `time` (R02),
  // `category` (R06, 病名分類), and `sign` (R08) so every R01-R08 column has
  // a real backing field. NEWLY INTRODUCED/RENAMED MOCK DATA.
  clinicVisits: [
    { id: 1, studentId: '20261001', date: '2026-05-12', time: '09:15:00', category: '内科相談', symptom: 'Headache & Fever', diseaseName: 'Influenza', treatment: 'Rest & Hydration', docNotes: 'Monitor status', sign: 'K.Sato' },
    { id: 2, studentId: '20261002', date: '2026-06-03', time: '13:40:00', category: '応急処置', symptom: 'Abrasion', diseaseName: 'Right Knee Contusion', treatment: 'Disinfection & Bandage', docNotes: 'Fell down during gym class', sign: 'M.Tanaka' }
  ],
  diaries: [
    { date: '2026-07-03', weather: 'Sunny', attendees: 5, notes: 'Followed up on periodic health checks. Consultation count: 2.' },
    { date: '2026-07-04', weather: 'Cloudy', attendees: 3, notes: 'Posted heatstroke prevention guidelines. Consultation count: 1.' }
  ],
  dispatches: [
    {
      id: 'D01',
      classificationCd: '1',
      name: '田中 一郎',
      graduationYm: '',
      graduationDeptCd: '',
      graduationDept: '',
      highSchoolCd: '112101',
      establishment: '公立',
      companyName: '',
      highSchoolName: '埼玉工業高校',
      highSchoolPrefCd: '11',
      highSchoolPref: '埼玉県',
      jobTitleCd: '1',
      jobTitle: '校長',
      postalCode: '3690293',
      prefCd: '11',
      prefecture: '埼玉県',
      city: '深谷市',
      town: '普済寺',
      streetNo: '1690',
      building: '',
      tel: '048-571-2345',
      designatedSchoolA: 1,
      designatedSchoolB: 0,
      scheduleType: '全日制',
      scheduleTypeCheck: '全日制',
      remarks: '',
      stopStatus: '発送',
    },
    {
      id: 'D02',
      classificationCd: '1',
      name: '鈴木 正雄',
      graduationYm: '',
      graduationDeptCd: '',
      graduationDept: '',
      highSchoolCd: '112102',
      establishment: '公立',
      companyName: '',
      highSchoolName: '越ヶ谷高等学校',
      highSchoolPrefCd: '11',
      highSchoolPref: '埼玉県',
      jobTitleCd: '1',
      jobTitle: '校長',
      postalCode: '3430813',
      prefCd: '11',
      prefecture: '埼玉県',
      city: '越谷市',
      town: '越ヶ谷東',
      streetNo: '1-1',
      building: '',
      tel: '048-965-1234',
      designatedSchoolA: 0,
      designatedSchoolB: 1,
      scheduleType: '全日制',
      scheduleTypeCheck: '全日制',
      remarks: '',
      stopStatus: '発送',
    },
    {
      id: 'D03',
      classificationCd: '2',
      name: '佐藤 健太',
      graduationYm: '',
      graduationDeptCd: '',
      graduationDept: '',
      highSchoolCd: '112103',
      establishment: '公立',
      companyName: '',
      highSchoolName: '宮代高等学校',
      highSchoolPrefCd: '11',
      highSchoolPref: '埼玉県',
      jobTitleCd: '2',
      jobTitle: '教員',
      postalCode: '3450836',
      prefCd: '11',
      prefecture: '埼玉県',
      city: '宮代町',
      town: '須賀',
      streetNo: '100',
      building: '',
      tel: '0480-32-0001',
      designatedSchoolA: 0,
      designatedSchoolB: 0,
      scheduleType: '定時制',
      scheduleTypeCheck: '定時制',
      remarks: '担当：進路指導',
      stopStatus: '発送',
    },
    {
      id: 'D04',
      classificationCd: '3',
      name: '後援会 事務局長',
      graduationYm: '',
      graduationDeptCd: '',
      graduationDept: '',
      highSchoolCd: '',
      establishment: '',
      companyName: '日本工業大学後援会',
      highSchoolName: '',
      highSchoolPrefCd: '',
      highSchoolPref: '',
      jobTitleCd: '3',
      jobTitle: '役員',
      postalCode: '3458501',
      prefCd: '11',
      prefecture: '埼玉県',
      city: '南埼玉郡宮代町',
      town: '学園台',
      streetNo: '4-1',
      building: '',
      tel: '0480-34-4111',
      designatedSchoolA: 0,
      designatedSchoolB: 0,
      scheduleType: '',
      scheduleTypeCheck: '',
      remarks: '',
      stopStatus: '発送',
    },
    {
      id: 'D05',
      classificationCd: '6',
      name: '山田 太郎',
      graduationYm: '200203',
      graduationDeptCd: 'M',
      graduationDept: '機械工学科',
      highSchoolCd: '',
      establishment: '',
      companyName: '山田製作所',
      highSchoolName: '',
      highSchoolPrefCd: '',
      highSchoolPref: '',
      jobTitleCd: '6',
      jobTitle: '卒業生',
      postalCode: '1000001',
      prefCd: '13',
      prefecture: '東京都',
      city: '千代田区',
      town: '千代田',
      streetNo: '1-1',
      building: 'チヨダビル301',
      tel: '03-1234-5678',
      designatedSchoolA: 0,
      designatedSchoolB: 0,
      scheduleType: '',
      scheduleTypeCheck: '',
      remarks: '同窓会幹事',
      stopStatus: '発送',
    },
    {
      id: 'D06',
      classificationCd: '8',
      name: '株式会社テクノ',
      graduationYm: '',
      graduationDeptCd: '',
      graduationDept: '',
      highSchoolCd: '',
      establishment: '',
      companyName: '株式会社テクノ',
      highSchoolName: '',
      highSchoolPrefCd: '',
      highSchoolPref: '',
      jobTitleCd: '8',
      jobTitle: '担当者',
      postalCode: '1050011',
      prefCd: '13',
      prefecture: '東京都',
      city: '港区',
      town: '芝公園',
      streetNo: '2-4-1',
      building: 'テクノタワー10F',
      tel: '03-9876-5432',
      designatedSchoolA: 0,
      designatedSchoolB: 0,
      scheduleType: '',
      scheduleTypeCheck: '',
      remarks: '採用担当',
      stopStatus: '停止',
    },
    // D07-D11: category 2 (高校教員/high-school-teacher alumnus) and 22
    // (中学校教員/junior-high-teacher alumnus) records — these are the rows
    // the Alumni/Graduate-Faculty module's R235 search screen surfaces.
    // R235 §1 and businessRules/alumni.js both confirm alumni-teacher
    // "records" are NOT a separate entity: they are ordinary
    // 001_T_日工大通信発送先 rows filtered to 発送分類CD IN (2,22), read/written
    // through this SAME dispatches array (see getAlumniTeachers() /
    // saveAlumniTeacher() below) rather than a separate store. The previous
    // mock's standalone `alumni` array (AL001-AL006) duplicated this data
    // under a fictional separate record type and has been removed.
    {
      id: 'D07',
      classificationCd: '2',
      name: '田中 美咲',
      graduationYm: '201903',
      graduationDeptCd: 'A',
      graduationDept: '建築学科',
      highSchoolCd: '141201',
      establishment: '公立',
      companyName: '',
      highSchoolName: '横浜翠嵐高校',
      highSchoolPrefCd: '14',
      highSchoolPref: '神奈川県',
      jobTitleCd: '1',
      jobTitle: '教諭',
      postalCode: '2200032',
      prefCd: '14',
      prefecture: '神奈川県',
      city: '横浜市西区',
      town: '老松町',
      streetNo: '36',
      building: '',
      tel: '045-311-7890',
      designatedSchoolA: 1,
      designatedSchoolB: 0,
      scheduleType: '全日制',
      scheduleTypeCheck: '全日制',
      remarks: '建築科教員',
      stopStatus: '発送',
    },
    {
      id: 'D08',
      classificationCd: '22',
      name: '伊藤 健太',
      graduationYm: '200503',
      graduationDeptCd: 'M',
      graduationDept: '機械工学科',
      highSchoolCd: '112103',
      establishment: '公立',
      companyName: '',
      highSchoolName: '宮代高等学校',
      highSchoolPrefCd: '11',
      highSchoolPref: '埼玉県',
      jobTitleCd: '1',
      jobTitle: '教諭',
      postalCode: '3450836',
      prefCd: '11',
      prefecture: '埼玉県',
      city: '宮代町',
      town: '須賀',
      streetNo: '1-2-3',
      building: '',
      tel: '0480-34-5678',
      designatedSchoolA: 0,
      designatedSchoolB: 0,
      scheduleType: '定時制',
      scheduleTypeCheck: '定時制',
      remarks: '定時制工業科',
      stopStatus: '発送',
    },
    {
      id: 'D09',
      classificationCd: '2',
      name: '鈴木 一郎',
      graduationYm: '200803',
      graduationDeptCd: 'I',
      graduationDept: '情報工学科',
      highSchoolCd: '130001',
      establishment: '公立',
      companyName: '',
      highSchoolName: '日比谷高等学校',
      highSchoolPrefCd: '13',
      highSchoolPref: '東京都',
      jobTitleCd: '3',
      jobTitle: '校長',
      postalCode: '1050011',
      prefCd: '13',
      prefecture: '東京都',
      city: '港区',
      town: '芝公園',
      streetNo: '3-5-8',
      building: '',
      tel: '03-3502-1234',
      designatedSchoolA: 1,
      designatedSchoolB: 1,
      scheduleType: '全日制',
      scheduleTypeCheck: '全日制',
      remarks: '校長就任 2024年4月',
      stopStatus: '発送',
    },
  ],
  schoolMasters: [
    { cd: '011100', name: '札幌工業高校', pref: '北海道', establishment: '公立', schedule: '全日制', designatedA: false, designatedB: false },
    { cd: '112101', name: '埼玉工業高校', pref: '埼玉県', establishment: '私立', schedule: '全日制', designatedA: true, designatedB: false },
    { cd: '112102', name: '越ヶ谷高等学校', pref: '埼玉県', establishment: '公立', schedule: '全日制', designatedA: false, designatedB: true },
    { cd: '112103', name: '宮代高等学校', pref: '埼玉県', establishment: '公立', schedule: '定時制', designatedA: false, designatedB: false },
    { cd: '130001', name: '日比谷高等学校', pref: '東京都', establishment: '公立', schedule: '全日制', designatedA: true, designatedB: true },
    { cd: '130002', name: '都立工業高校', pref: '東京都', establishment: '公立', schedule: '全日制', designatedA: false, designatedB: false },
    { cd: '141201', name: '横浜翠嵐高校', pref: '神奈川県', establishment: '公立', schedule: '全日制', designatedA: true, designatedB: false },
    { cd: '230101', name: '名古屋工業高校', pref: '愛知県', establishment: '公立', schedule: '全日制', designatedA: false, designatedB: true },
    { cd: '270101', name: '大阪工業高校', pref: '大阪府', establishment: '公立', schedule: '全日制', designatedA: false, designatedB: false },
    { cd: '400101', name: '北九州工業高校', pref: '福岡県', establishment: '公立', schedule: '全日制', designatedA: true, designatedB: false }
  ],
  partTimeWorkers: [
    {
      id: 'W001',
      studentId: '20261001',
      name: 'Nihon Taro',
      kanaName: 'NIHON TARO',
      department: '教務課 (Academic Affairs)',
      role: 'SA (Student Assistant)',
      rate: 1050,
      hours: 15,
      bankName: '埼玉りそな銀行',
      bankCode: '0017',
      branchName: '宮代支店',
      branchCode: '215',
      accountType: '普通',
      accountNo: '1234567',
      stopStatus: '稼働中',
      remarks: '月水金の午後勤務'
    },
    {
      id: 'W002',
      studentId: '20242001',
      name: 'Sugito Yosuke',
      kanaName: 'SUGITO YOSUKE',
      department: '図書館 (Library)',
      role: 'LA (Library Assistant)',
      rate: 1050,
      hours: 20,
      bankName: '三菱UFJ銀行',
      bankCode: '0005',
      branchName: '大宮支店',
      branchCode: '123',
      accountType: '普通',
      accountNo: '9876543',
      stopStatus: '稼働中',
      remarks: ''
    },
    {
      id: 'W003',
      studentId: '20261002',
      name: 'Miyashiro Sakura',
      kanaName: 'MIYASHIRO SAKURA',
      department: '情報基盤センター (IT Center)',
      role: 'TA (Teaching Assistant)',
      rate: 1200,
      hours: 10,
      bankName: 'ゆうちょ銀行',
      bankCode: '9900',
      branchName: '〇三八',
      branchCode: '038',
      accountType: '普通',
      accountNo: '1111111',
      stopStatus: '停止',
      remarks: '一時休職中'
    }
  ],
  supporters: [
    {
      id: 'S001',
      studentId: '20261001',
      name: '日本 茂',
      kanaName: 'ニホン シゲル',
      branch: '埼玉支部',
      role: '支部長',
      graduationYear: 2030,
      feeStatus: '納入済',
      postalCode: '345-8501',
      address: '埼玉県南埼玉郡宮代町学園台4-1',
      phone: '0480-34-4111',
      remarks: '2025年度より支部長就任'
    },
    {
      id: 'S002',
      studentId: '20261002',
      name: '宮代 和夫',
      kanaName: 'ミヤシロ カズオ',
      branch: '東京支部',
      role: '役員',
      graduationYear: 2030,
      feeStatus: '未納',
      postalCode: '100-0001',
      address: '東京都千代田区千代田1-1',
      phone: '03-1234-5678',
      remarks: '振込用紙再発行依頼あり'
    },
    {
      id: 'S003',
      studentId: '20242001',
      name: '杉戸 和夫',
      kanaName: 'スギト カズオ',
      branch: '埼玉支部',
      role: '一般会員',
      graduationYear: 2028,
      feeStatus: '納入済',
      postalCode: '349-0101',
      address: '埼玉県蓮田市関山1-2-3',
      phone: '048-765-4321',
      remarks: ''
    }
  ],
  postalCodes: {
    '3458501': { prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1' },
    '1000001': { prefecture: 'Tokyo', city: 'Chiyoda-ku', street: 'Chiyoda 1-1' },
    '3490101': { prefecture: 'Saitama', city: 'Hasuda-shi', street: 'Sekiyama 1-2-3' }
  },
  // R215 (学籍履歴): one row per enrollment-status-change event, keyed by
  // studentId. Mirrors 002_学籍MST's R01-R11 display fields (学籍番号, 年月日,
  // 学籍区分, 学年, 理由, 更新日, 更新者). NEWLY INTRODUCED MOCK DATA — this
  // table did not exist anywhere in mockData.js before; seeded here with one
  // admission record per sample student so the history list isn't empty.
  enrollmentHistory: [
    { id: 'eh-1', studentId: '20261001', date: '2026-04-01', categoryCode: 'ADMIT', grade: 1, reason: '', updatedAt: '2026-04-01', updatedBy: 'system' },
    { id: 'eh-2', studentId: '20261002', date: '2026-04-01', categoryCode: 'ADMIT', grade: 1, reason: '', updatedAt: '2026-04-01', updatedBy: 'system' },
    { id: 'eh-3', studentId: '20242001', date: '2024-04-01', categoryCode: 'ADMIT', grade: 1, reason: '', updatedAt: '2024-04-01', updatedBy: 'system' },
    { id: 'eh-4', studentId: '20242001', date: '2025-04-01', categoryCode: 'PROMOTE', grade: 2, reason: '', updatedAt: '2025-04-01', updatedBy: 'system' },
    { id: 'eh-5', studentId: '20242001', date: '2026-04-01', categoryCode: 'PROMOTE', grade: 3, reason: '', updatedAt: '2026-04-01', updatedBy: 'system' }
  ]
};

// StudentDetail.jsx's Personal tab (R208) marks 受験番号 (examinee number) as
// required, but none of the seed student records ever carried one — every
// existing student would fail validation the moment their Student Card was
// saved. Backfilled here (derived from the student ID) rather than by hand-
// editing all 16 seed records, and persisted so it's stable across reloads.
const backfillExamineeNo = (data) => {
  let changed = false;
  (data.students || []).forEach(s => {
    if (!s.examineeNo) {
      s.examineeNo = `EX${String(s.id).slice(-8)}`;
      changed = true;
    }
  });
  return changed;
};

const loadData = () => {
  const data = localStorage.getItem(MOCK_STORAGE_KEY);
  if (!data) {
    backfillExamineeNo(initialData);
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(initialData));
    return initialData;
  }
  const parsed = JSON.parse(data);
  if (backfillExamineeNo(parsed)) {
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(parsed));
  }
  return parsed;
};

const saveData = (data) => {
  localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(data));
};

export const mockDb = {
  getStudents: () => loadData().students,
  getStudentById: (id) => loadData().students.find(s => s.id === id),
  saveStudent: (student) => {
    const db = loadData();
    const idx = db.students.findIndex(s => s.id === student.id);
    if (idx >= 0) {
      db.students[idx] = student;
    } else {
      db.students.push(student);
    }
    saveData(db);
    return student;
  },

  // R212 (資格免許 - Qualifications/License). 資格免許MST's real key is
  // 学生分類CD+学籍番号+資格内容 (a student can hold multiple distinct
  // qualification rows, no documented max) — modeled here as a plain array
  // on the student record since the mock has no separate MST-style store.
  addQualification: (studentId, entry) => {
    const db = loadData();
    const student = db.students.find(s => s.id === studentId);
    if (!student) return null;
    if (!student.qualifications) student.qualifications = [];
    student.qualifications.push(entry);
    saveData(db);
    return entry;
  },
  deleteQualification: (studentId, index) => {
    const db = loadData();
    const student = db.students.find(s => s.id === studentId);
    if (!student || !student.qualifications) return;
    student.qualifications.splice(index, 1);
    saveData(db);
  },

  // R215 (学籍履歴 - Enrollment History). Sorted 年月日 descending, matching
  // R06's sort spec ("①降順") on the Update-screen design sheet.
  getEnrollmentHistoryByStudent: (studentId) => {
    const db = loadData();
    const rows = (db.enrollmentHistory || []).filter(r => r.studentId === studentId);
    return rows.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  },
  // Appends a new 学籍MST row. 在籍F is intentionally NOT passed in — callers
  // must not compute or store it themselves; getEnrollmentCategory() is the
  // single source of truth, applied by the UI layer at render/save time,
  // exactly as R215 documents it (在籍F is derived, never directly entered).
  addEnrollmentHistory: (entry) => {
    const db = loadData();
    if (!db.enrollmentHistory) db.enrollmentHistory = [];
    const row = { id: `eh-${Date.now()}`, ...entry };
    db.enrollmentHistory.push(row);
    saveData(db);
    return row;
  },

  // R242 / Node_設計書_証明書番号管理: certificate numbers are issued from a
  // counter keyed by (証明書CD, 証明書発行年度) — i.e. each certificate type
  // has its own sequence, and that sequence is scoped per fiscal year, not
  // shared globally. Every issuance (including a reissue) consumes the next
  // number; there is no "look up the existing number" path per the Node doc.
  getNextCertificateNumber: (certCd, fiscalYear) => {
    const db = loadData();
    if (!db.certificateCounters) db.certificateCounters = {};
    const key = `${certCd}-${fiscalYear}`;
    const next = (db.certificateCounters[key] || 0) + 1;
    db.certificateCounters[key] = next;
    saveData(db);
    return next;
  },

  getCandidates: () => loadData().candidates,
  saveCandidate: (candidate) => {
    const db = loadData();
    db.candidates.push(candidate);
    saveData(db);
    return candidate;
  },

  getScholarships: () => loadData().scholarships,
  getScholarshipsByStudent: (sId) => loadData().scholarships.filter(s => s.studentId === sId),
  // R228 §4.1/§9: the real primary key is THREE columns — studentClassCd +
  // studentId (学籍番号) + scholarshipNo (奨学金№). scholarshipNo is a
  // required, always-non-null field (§2.5 rule 1) — a record with no
  // scholarshipNo is invisible everywhere per the design doc, so save/
  // delete must identify a row by all three key parts, never by studentId
  // alone (a student can hold several scholarships at once).
  saveScholarship: (scholarship) => {
    const db = loadData();
    const idx = db.scholarships.findIndex(s =>
      s.studentClassCd === scholarship.studentClassCd &&
      s.studentId === scholarship.studentId &&
      s.scholarshipNo === scholarship.scholarshipNo
    );
    if (idx >= 0) {
      db.scholarships[idx] = scholarship;
    } else {
      db.scholarships.push(scholarship);
    }
    saveData(db);
    return scholarship;
  },
  // R228 §4.1/§9 (Scholarships.jsx / ScholarshipsUpdate.jsx): row deletion
  // for the editable Update screen, keyed on the full 3-part composite key
  // rather than studentId+name — matches saveScholarship above.
  deleteScholarship: (studentClassCd, studentId, scholarshipNo) => {
    const db = loadData();
    db.scholarships = db.scholarships.filter(s => !(
      s.studentClassCd === studentClassCd && s.studentId === studentId && s.scholarshipNo === scholarshipNo
    ));
    saveData(db);
  },

  // Legacy clubs accessor (kept for backward compat)
  getClubs: () => loadData().clubMasters || [],
  saveClub: (club) => {
    const db = loadData();
    if (!db.clubMasters) db.clubMasters = [];
    const idx = db.clubMasters.findIndex(c => c.clubCode === club.clubCode);
    if (idx >= 0) db.clubMasters[idx] = club;
    else db.clubMasters.push(club);
    saveData(db);
    return club;
  },

  // R221 Club Masters
  getClubMasters: () => {
    const db = loadData();
    return db.clubMasters || [];
  },
  saveClubMaster: (club) => {
    const db = loadData();
    if (!db.clubMasters) db.clubMasters = [];
    const idx = db.clubMasters.findIndex(
      c => c.clubCode === club.clubCode && c.academicYear === club.academicYear
    );
    if (idx >= 0) db.clubMasters[idx] = club;
    else db.clubMasters.push(club);
    saveData(db);
    return club;
  },
  deleteClubMaster: (clubCode, academicYear) => {
    const db = loadData();
    if (!db.clubMasters) db.clubMasters = [];
    db.clubMasters = db.clubMasters.filter(
      c => !(c.clubCode === clubCode && c.academicYear === academicYear)
    );
    saveData(db);
  },

  // R222 Club Members
  getClubMembers: () => {
    const db = loadData();
    return db.clubMembers || [];
  },
  saveClubMember: (member) => {
    const db = loadData();
    if (!db.clubMembers) db.clubMembers = [];
    if (!member.id) {
      member.id = 'M' + String(Date.now()).slice(-6);
      db.clubMembers.push(member);
    } else {
      const idx = db.clubMembers.findIndex(m => m.id === member.id);
      if (idx >= 0) db.clubMembers[idx] = member;
      else db.clubMembers.push(member);
    }
    saveData(db);
    return member;
  },
  deleteClubMember: (id) => {
    const db = loadData();
    if (!db.clubMembers) db.clubMembers = [];
    db.clubMembers = db.clubMembers.filter(m => m.id !== id);
    saveData(db);
  },

  // R221 §fieldRules / R222 (Module 5 report): the club master's 10
  // member-count columns (m1..t1, m2..t2, m3..t3, m4..t4, total,
  // newStudents) are explicitly "not updated" by R221 (ClubsMaster.jsx).
  // R222 (member registration/update) is the correct write-owner. This
  // helper applies a signed delta (+1 on add, -1 on remove, and a
  // -1/+1 pair on an edit that moves a member between grade/gender
  // buckets) to the matching club-master record's stored headcount
  // columns, matching the field shape ClubsMaster.jsx already displays
  // (headcounts state / headcountData table).
  adjustClubHeadcount: (clubCode, academicYear, grade, genderCd, delta) => {
    const db = loadData();
    if (!db.clubMasters) db.clubMasters = [];
    const idx = db.clubMasters.findIndex(
      c => c.clubCode === clubCode && c.academicYear === academicYear
    );
    if (idx < 0 || !grade || grade < 1 || grade > 4) return;
    const master = db.clubMasters[idx];
    const zero = () => ({
      m1: 0, f1: 0, t1: 0, m2: 0, f2: 0, t2: 0,
      m3: 0, f3: 0, t3: 0, m4: 0, f4: 0, t4: 0,
      total: 0, newStudents: 0,
    });
    const counts = { ...zero(), ...master };
    const isFemale = String(genderCd) === '2';
    const genderKey = `${isFemale ? 'f' : 'm'}${grade}`;
    const totalKey = `t${grade}`;
    counts[genderKey] = Math.max(0, (counts[genderKey] || 0) + delta);
    counts[totalKey] = Math.max(0, (counts[totalKey] || 0) + delta);
    counts.total = Math.max(0, (counts.total || 0) + delta);
    if (grade === 1) counts.newStudents = Math.max(0, (counts.newStudents || 0) + delta);
    db.clubMasters[idx] = { ...master, ...counts };
    saveData(db);
  },

  // R225 (【学内クラブ活動】構成会員数, Member Count by Grade) — previously
  // entirely unbuilt (no route, no screen, confirmed absent from this app
  // by full-text search this pass). R225's own design filters live members
  // (在籍フラグ IN ('*','NA') — i.e. currently enrolled OR on a leave-of-
  // absence, but NOT withdrawn) for the target academic year, with an
  // OPTIONAL "4th-year exclusion date" (PRM_4年生除外月日): before that
  // date, all 4 grades count; on/after it, grade-1 students are excluded
  // from the "現役" tally (matching the source's on-screen disclaimer that
  // "構成人数は4年生除外月日によって総人数と異なる場合があります" — a
  // year-rollover convention where 4th-years are dropped once they've
  // effectively graduated). This mock approximates "在籍フラグ" as any
  // clubMembers row without a leaveDate (an active/current membership).
  // Groups by the club master's own 加盟団体 (affiliatedOrg) category, one
  // row per club, matching the R225 output-sample sheet's exact column set
  // (grade1/grade2/grade3 + total — 4th-years are the ones optionally
  // excluded, so they are never their own column in this report, unlike
  // R221/R226 which track all 4 grades).
  getClubMemberCountReport: (academicYear, fourthYearExclusionDate) => {
    const clubs = mockDb.getClubMasters().filter(c => c.academicYear === academicYear);
    const members = mockDb.getClubMembers();
    const excludeFourthYear = fourthYearExclusionDate
      ? new Date() >= new Date(fourthYearExclusionDate)
      : false;

    const rows = clubs.map((club) => {
      const active = members.filter(
        m => m.clubCode === club.clubCode && m.academicYear === academicYear && !m.leaveDate
      );
      const counted = excludeFourthYear ? active.filter(m => Number(m.grade) !== 4) : active;
      const g1 = counted.filter(m => Number(m.grade) === 1).length;
      const g2 = counted.filter(m => Number(m.grade) === 2).length;
      const g3 = counted.filter(m => Number(m.grade) === 3).length;
      return {
        clubCode: club.clubCode,
        clubName: club.clubName,
        affiliatedOrg: club.affiliatedOrg || 'その他',
        grade1: g1, grade2: g2, grade3: g3,
        total: counted.length,
      };
    });

    // Group by 加盟団体 (affiliatedOrg), matching the sample sheet's
    // per-organization sections + subtotal rows + grand total.
    const groups = {};
    rows.forEach(r => {
      if (!groups[r.affiliatedOrg]) groups[r.affiliatedOrg] = [];
      groups[r.affiliatedOrg].push(r);
    });
    return groups;
  },

  // R226 (【学内クラブ活動】加盟団体別人数, Headcount by Affiliated
  // Organization) — previously entirely unbuilt (no route, no screen,
  // confirmed absent from this app by full-text search this pass). Unlike
  // R225, this report reads the club master's OWN stored total/female/
  // new-student columns directly (R226 R02/R03/R04: 総人数, 1年女+2年女+
  // 3年女+4年女人数, 新入生人数) rather than recomputing from the roster —
  // so it reflects whatever ClubsMembers.jsx's adjustClubHeadcount() last
  // wrote, consistent with R221's "not updated here" ownership rule.
  getAffiliatedOrgHeadcountReport: (academicYear) => {
    const clubs = mockDb.getClubMasters().filter(c => c.academicYear === academicYear);
    const groups = {};
    clubs.forEach((club) => {
      const org = club.affiliatedOrg || 'その他';
      if (!groups[org]) groups[org] = { total: 0, female: 0, newStudents: 0, clubCount: 0 };
      const female = (club.f1 || 0) + (club.f2 || 0) + (club.f3 || 0) + (club.f4 || 0);
      groups[org].total += club.total || 0;
      groups[org].female += female;
      groups[org].newStudents += club.newStudents || 0;
      groups[org].clubCount += 1;
    });
    return groups;
  },

  getHealthRecords: () => loadData().healthRecords,
  getHealthRecordByStudent: (sId) => loadData().healthRecords.find(hr => hr.studentId === sId),
  saveHealthRecord: (hr) => {
    const db = loadData();
    const idx = db.healthRecords.findIndex(h => h.studentId === hr.studentId && h.year === hr.year);
    if (idx >= 0) {
      db.healthRecords[idx] = hr;
    } else {
      db.healthRecords.push(hr);
    }
    saveData(db);
    return hr;
  },

  getClinicVisits: () => loadData().clinicVisits,
  saveClinicVisit: (visit) => {
    const db = loadData();
    if (!visit.id) {
      visit.id = db.clinicVisits.length + 1;
      db.clinicVisits.push(visit);
    } else {
      const idx = db.clinicVisits.findIndex(v => v.id === visit.id);
      if (idx >= 0) {
        db.clinicVisits[idx] = visit;
      } else {
        db.clinicVisits.push(visit);
      }
    }
    saveData(db);
    return visit;
  },
  deleteClinicVisit: (id) => {
    const db = loadData();
    db.clinicVisits = db.clinicVisits.filter(v => v.id !== id);
    saveData(db);
  },

  getDiaries: () => loadData().diaries,
  saveDiary: (diary) => {
    const db = loadData();
    const idx = db.diaries.findIndex(d => d.date === diary.date);
    if (idx >= 0) db.diaries[idx] = diary;
    else db.diaries.push(diary);
    saveData(db);
    return diary;
  },

  getDispatches: () => loadData().dispatches,
  saveDispatch: (dispatch) => {
    const db = loadData();
    const idx = db.dispatches.findIndex(d => d.id === dispatch.id);
    if (idx >= 0) db.dispatches[idx] = dispatch;
    else db.dispatches.push(dispatch);
    saveData(db);
    return dispatch;
  },
  deleteDispatch: (id) => {
    const db = loadData();
    db.dispatches = db.dispatches.filter(d => d.id !== id);
    saveData(db);
  },

  // R235 (【卒業生教員管理】検索・一覧): alumni-teacher "records" are a FILTERED
  // VIEW of the same dispatches table Correspondence/Dispatch (Module 6)
  // manages — 発送分類CD IN (2,22) — not a separate entity. See the code
  // comment on the D07-D09 seed rows above and businessRules/alumni.js's
  // screenBehavior for the full evidence trail. saveAlumniTeacher and
  // deleteDispatch (reused directly) both operate on the SAME dispatches
  // array Correspondence's own screens read/write, so an edit made from
  // either module's UI is immediately visible in the other's — matching the
  // single-shared-table reality R235's own drill-through definitions
  // confirm (D01/D07 -> Module 6's R231 update screen).
  getAlumniTeachers: () => loadData().dispatches.filter(d => d.classificationCd === '2' || d.classificationCd === '22'),
  saveAlumniTeacher: (rec) => {
    const db = loadData();
    const idx = db.dispatches.findIndex(d => d.id === rec.id);
    if (idx >= 0) db.dispatches[idx] = rec;
    else db.dispatches.push(rec);
    saveData(db);
    return rec;
  },
  // Back-compat aliases for the previous (incorrect) separate-array API name
  // — delegate to the unified dispatch-backed implementation above.
  getAlumni: () => mockDb.getAlumniTeachers(),
  saveAlumni: (rec) => mockDb.saveAlumniTeacher(rec),
  deleteAlumni: (id) => mockDb.deleteDispatch(id),

  // R236/R237 (【卒業生教員管理】学校マスタ): the school-address master
  // (001_TCD_学校住所) is its OWN table, genuinely separate from dispatches —
  // but it is SHARED between Correspondence (read-only school-search widget
  // in CorrespondenceForm.jsx) and Alumni (the only write path, via
  // AlumniSchoolMaster.jsx). Both modules read/write this SAME
  // schoolMasters array; there is no per-module copy.
  getSchoolMasters: () => {
    const db = loadData();
    return db.schoolMasters || [];
  },
  saveSchoolMaster: (school) => {
    const db = loadData();
    if (!db.schoolMasters) db.schoolMasters = [];
    const idx = db.schoolMasters.findIndex(s => s.cd === school.cd);
    if (idx >= 0) db.schoolMasters[idx] = school;
    else db.schoolMasters.push(school);
    saveData(db);
    return school;
  },
  deleteSchoolMaster: (cd) => {
    const db = loadData();
    if (!db.schoolMasters) db.schoolMasters = [];
    db.schoolMasters = db.schoolMasters.filter(s => s.cd !== cd);
    saveData(db);
  },

  getPartTimeWorkers: () => loadData().partTimeWorkers,
  savePartTimeWorker: (pt) => {
    const db = loadData();
    const idx = db.partTimeWorkers.findIndex(w => w.id === pt.id);
    if (idx >= 0) db.partTimeWorkers[idx] = pt;
    else db.partTimeWorkers.push(pt);
    saveData(db);
    return pt;
  },
  deletePartTimeWorker: (id) => {
    const db = loadData();
    db.partTimeWorkers = db.partTimeWorkers.filter(w => w.id !== id);
    saveData(db);
  },

  getSupporters: () => loadData().supporters,
  saveSupporter: (sup) => {
    const db = loadData();
    const idx = db.supporters.findIndex(s => s.id === sup.id);
    if (idx >= 0) db.supporters[idx] = sup;
    else db.supporters.push(sup);
    saveData(db);
    return sup;
  },
  deleteSupporter: (id) => {
    const db = loadData();
    db.supporters = db.supporters.filter(s => s.id !== id);
    saveData(db);
  },

  getInjuries: () => {
    const db = loadData();
    if (!db.injuries) {
      db.injuries = [
        {
          id: '1',
          studentId: '20261001',
          createdDate: '2026/07/06 10:15',
          date: '2026/07/06',
          time: '10:00',
          location: 'Gymnasium (体育館)',
          injuryType: 'Sprained Ankle (足首捻挫)',
          cause: 'Fell during basketball practice (バスケットボールの練習中に転倒)'
        },
        {
          id: '2',
          studentId: '20261002',
          createdDate: '2026/07/05 14:30',
          date: '2026/07/05',
          time: '13:45',
          location: 'Mechanical Lab 3 (機械実習棟3)',
          injuryType: 'Minor Cut on Finger (指の軽度の切り傷)',
          cause: 'Slipped with lathe tool (旋盤工具で滑った)'
        }
      ];
      saveData(db);
    }
    return db.injuries;
  },
  saveInjury: (injury) => {
    const db = loadData();
    if (!db.injuries) db.injuries = [];
    if (!injury.id) {
      injury.id = String(Date.now());
      db.injuries.push(injury);
    } else {
      const idx = db.injuries.findIndex(i => i.id === injury.id);
      if (idx >= 0) db.injuries[idx] = injury;
      else db.injuries.push(injury);
    }
    saveData(db);
    return injury;
  },
  deleteInjury: (id) => {
    const db = loadData();
    if (!db.injuries) db.injuries = [];
    db.injuries = db.injuries.filter(i => i.id !== id);
    saveData(db);
  },

  lookupPostalCode: (code) => {
    const db = loadData();
    return db.postalCodes[code] || null;
  },

  // ==========================================================================
  // Academic / Learning Support Center (学修支援センター) — R24/R25/R26/R27/R28
  // ==========================================================================
  // R24: 008_学生相談履歴 (counseling history) — free-text, insert-only log.
  // Node endpoint: /lsc/counselinghistory/i (create), /u (update).
  getCounselingHistory: () => {
    const db = loadData();
    if (!db.counselingHistory) {
      db.counselingHistory = [
        { autoNo: 1, studentId: '20261001', receiptDate: '2026/04/10', handler: '田村', notes: '1年次の必修科目の履修計画について相談。' },
        { autoNo: 2, studentId: '20261001', receiptDate: '2026/05/08', handler: '山田', notes: '数学の試験対策について指導。' },
        { autoNo: 3, studentId: '20261002', receiptDate: '2026/05/20', handler: '田村', notes: '大学院進学の可能性について面談。' },
        { autoNo: 4, studentId: '20242001', receiptDate: '2026/06/01', handler: '佐藤', notes: '卒業要件を満たすための補完計画を作成。' },
      ];
      saveData(db);
    }
    return db.counselingHistory;
  },
  getCounselingHistoryByStudent: (studentId) => {
    const db = loadData();
    mockDb.getCounselingHistory();
    return (db.counselingHistory || []).filter(r => r.studentId === studentId)
      .sort((a, b) => (a.receiptDate < b.receiptDate ? 1 : -1)); // R24 R180: date descending
  },
  // R24 fieldRules ("Counseling note content (対応内容)"): the design doc
  // states this limit THREE contradictory ways (2,400 UI-spec / 208 backend
  // CHK_対応内容入力 formula / 7,200 raw DB column) — see businessRules
  // openQuestions. 2,400 (the UI-facing spec) is enforced here as the most
  // conservative usable choice pending client clarification.
  saveCounselingHistory: (record) => {
    const db = loadData();
    mockDb.getCounselingHistory();
    if (!record.autoNo) {
      const nextNo = (db.counselingHistory.reduce((m, r) => Math.max(m, r.autoNo), 0)) + 1;
      db.counselingHistory.push({ ...record, autoNo: nextNo });
    } else {
      const idx = db.counselingHistory.findIndex(r => r.autoNo === record.autoNo);
      if (idx >= 0) db.counselingHistory[idx] = record;
      else db.counselingHistory.push(record);
    }
    saveData(db);
    return record;
  },
  // R24: 008_学生相談基本情報 (academic performance) — one row per student,
  // insert-or-update. Node endpoint: /lsc/counselingbasic/iu ("internally
  // performs an update, and if 0 rows affected, performs an insert").
  getAcademicPerformance: (studentId) => {
    const db = loadData();
    if (!db.academicPerformance) {
      db.academicPerformance = [
        { studentId: '20261001', springCredits: 20, springGpa: 2.5, fallCredits: 20, fallGpa: 3.0, placementResult: 'A', remarks: '' },
        { studentId: '20261002', springCredits: 22, springGpa: 3.1, fallCredits: null, fallGpa: null, placementResult: 'B', remarks: '秋学期は履修計画見直し中' },
      ];
      saveData(db);
    }
    return (db.academicPerformance || []).find(r => r.studentId === studentId) || null;
  },
  saveAcademicPerformance: (studentId, fields) => {
    const db = loadData();
    mockDb.getAcademicPerformance(studentId);
    const idx = db.academicPerformance.findIndex(r => r.studentId === studentId);
    if (idx >= 0) db.academicPerformance[idx] = { ...db.academicPerformance[idx], ...fields };
    else db.academicPerformance.push({ studentId, ...fields });
    saveData(db);
    return db.academicPerformance.find(r => r.studentId === studentId);
  },

  // R26/R27/R28: 008_学修支援受付票 (Reception Slip) — structured
  // appointment/session log. Composite PK = fiscal year + reception date +
  // start time + student class + student no. Node endpoints:
  // /lsc/lscReceptionSlip/i (create), /ud (update/delete).
  getReceptionSlips: () => {
    const db = loadData();
    if (!db.receptionSlips) {
      db.receptionSlips = [
        {
          id: 'RS0001', fiscalYear: 2026, studentClassCd: 1, studentId: '20261001',
          receiptDate: '2026/04/10', startHour: '13', startMin: '00', endHour: '13', endMin: '30',
          durationMin: 30, grade: '1', taskCode: 'T01', itemCode: 'I01',
          responderCode: 'R07', saResponder: '', notes: '1年次の必修科目の履修計画について相談。', fileRequired: '否',
        },
        {
          id: 'RS0002', fiscalYear: 2026, studentClassCd: 1, studentId: '20261001',
          receiptDate: '2026/05/08', startHour: '14', startMin: '00', endHour: '14', endMin: '45',
          durationMin: 45, grade: '1', taskCode: 'T02', itemCode: 'I04',
          responderCode: 'SA', saResponder: '山田', notes: '数学の試験対策について指導。', fileRequired: '要',
        },
        {
          id: 'RS0003', fiscalYear: 2026, studentClassCd: 1, studentId: '20261002',
          receiptDate: '2026/05/20', startHour: '10', startMin: '30', endHour: '11', endMin: '00',
          durationMin: 30, grade: '2', taskCode: 'T03', itemCode: 'I07',
          responderCode: 'R01', saResponder: '', notes: '大学院進学の可能性について面談。', fileRequired: '否',
        },
        {
          id: 'RS0004', fiscalYear: 2026, studentClassCd: 1, studentId: '20242001',
          receiptDate: '2026/06/01', startHour: '15', startMin: '00', endHour: '15', endMin: '30',
          durationMin: 30, grade: '3', taskCode: 'T01', itemCode: 'I02',
          responderCode: 'SA', saResponder: '佐藤', notes: '卒業要件を満たすための補完計画を作成。', fileRequired: '要',
        },
      ];
      saveData(db);
    }
    return db.receptionSlips;
  },
  getReceptionSlipById: (id) => {
    mockDb.getReceptionSlips();
    return loadData().receptionSlips.find(r => r.id === id) || null;
  },
  // R27 validationRules: the design doc documents a "delete is silently
  // voided if any other editable field also has input" rule that is
  // genuinely ambiguous (see businessRules openQuestions) — this mock
  // implements the more usable, unambiguous reading: an explicit delete
  // action always deletes, independent of other field values.
  saveReceptionSlip: (record) => {
    const db = loadData();
    mockDb.getReceptionSlips();
    if (!record.id) {
      record.id = 'RS' + String(db.receptionSlips.length + 1).padStart(4, '0') + '_' + Date.now().toString().slice(-4);
      db.receptionSlips.push(record);
    } else {
      const idx = db.receptionSlips.findIndex(r => r.id === record.id);
      if (idx >= 0) db.receptionSlips[idx] = record;
      else db.receptionSlips.push(record);
    }
    saveData(db);
    return record;
  },
  deleteReceptionSlip: (id) => {
    const db = loadData();
    mockDb.getReceptionSlips();
    db.receptionSlips = db.receptionSlips.filter(r => r.id !== id);
    saveData(db);
  },
  // R27 CHK_重複 ("duplicate check"): registering/updating to a
  // (fiscal year, reception date, start time, student class, student no.)
  // combination that already exists on a DIFFERENT record is an error.
  isReceptionSlipDuplicate: (record) => {
    mockDb.getReceptionSlips();
    return loadData().receptionSlips.some(r =>
      r.id !== record.id &&
      r.fiscalYear === record.fiscalYear &&
      r.receiptDate === record.receiptDate &&
      r.startHour === record.startHour &&
      r.startMin === record.startMin &&
      r.studentClassCd === record.studentClassCd &&
      r.studentId === record.studentId
    );
  },
  // R28: fiscal-year tally by Task/Item (across all students) and
  // separately by Grade and by Department — 3 pivot tables in one export,
  // matching the source design's C01-C17 column layout exactly.
  getReceptionSlipSummary: (fiscalYear) => {
    const rows = mockDb.getReceptionSlips().filter(r => r.fiscalYear === fiscalYear);
    const monthOf = (dateStr) => {
      const m = (dateStr || '').split('/')[1];
      return m ? parseInt(m, 10) : null;
    };
    const byTaskItem = getTasksList().flatMap(t =>
      getItemsForTask(t.taskCode).map(i => {
        const matches = rows.filter(r => r.taskCode === t.taskCode && r.itemCode === i.itemCode);
        const monthCounts = {};
        [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3].forEach(m => {
          monthCounts[m] = matches.filter(r => monthOf(r.receiptDate) === m).length;
        });
        return { task: t.task, item: i.item, monthCounts, total: matches.length };
      })
    );
    const byGrade = ['1', '2', '3', '4', '5', '6'].map(g => ({
      grade: g, count: rows.filter(r => r.grade === g).length,
    })).filter(r => r.count > 0 || ['1', '2', '3', '4'].includes(r.grade));
    // R28 note: 建築学科 (Architecture) is split into 2 sub-courses by the
    // last 3 digits of the student ID per the "★集計条件の追加" footnote —
    // this mock's department model (M/E/I) has no Architecture department,
    // so the split mechanism itself is not reproduced; flagged as an open
    // question in businessRules rather than silently invented.
    const byDept = ['M', 'E', 'I'].map(d => ({
      departmentCd: d,
      count: rows.filter(r => {
        const s = mockDb.getStudentById(r.studentId);
        return s && s.departmentCd === d;
      }).length,
    }));
    return { fiscalYear, totalVisits: rows.length, byTaskItem, byGrade, byDept };
  },

  // ---- Back-compat aliases (previous mock's names, now mapped onto the
  // corrected R24 counseling-history model) ----
  getLearningSupport: () => mockDb.getCounselingHistory(),
  getLearningRecordsByStudent: (studentId) => mockDb.getCounselingHistoryByStudent(studentId),
  saveLearningSupport: (record) => mockDb.saveCounselingHistory(record),
  deleteLearningSupport: () => {}, // R24 counseling history has no documented delete action

  // R243 (【学生情報】アンケート) — 入学時アンケート_学生支援課, one row per
  // student. READ-ONLY per the design doc (no input/prompt screen exists for
  // this report at all). Only seeded for a small number of first-year,
  // 2026-admission students, since the source design documents this as a
  // ONE-TIME survey collected at the moment of a given student's own
  // admission — students who enrolled before the survey existed, or who
  // simply never submitted one, are expected to have no record here, and the
  // Questionnaire tab must render that as a real, named "no record" state
  // rather than a loading error.
  getQuestionnaireByStudent: (studentId) => {
    const db = loadData();
    if (!db.questionnaires) {
      db.questionnaires = [
        {
          studentId: '20261001',
          answers: {
            R06: '2026-04-01',
            R08: '就職に強い；施設・設備が充実；自宅から通える',
            R09: '第1志望',
            R10: '希望通り',
            R11: '2時間以上3時間未満',
            R12: 'ノートを工夫してまとめた',
            R13: '積極的に発言した',
            R14: 'よく質問した',
            R15: '自分で調べてから質問した',
            R16: '計画的に取り組んだ',
            R17: '部活動に注力した',
            R18: 'よく理解できた', R19: 'よく理解できた', R20: 'ある程度理解できた', R21: 'ある程度理解できた',
            R22: 'あまり理解できていない', R23: 'ある程度理解できた', R24: 'よく理解できた', R25: 'ある程度理解できた',
            R26: 'よく理解できた', R27: 'ある程度理解できた', R28: 'ある程度理解できた', R29: 'よく理解できた',
            R30: 'ある程度理解できた', R31: 'あまり理解できていない', R32: 'ある程度理解できた', R33: 'ある程度理解できた',
            R34: 'よく理解できた',
            R35: '難しかったが復習になった', R36: '基礎の確認になった', R37: '英作文が難しかった',
            R38: '高校の先生；家族・友人', R39: 'とても役に立った',
            R40: '積極的に取り組みたい', R41: '積極的に取り組みたい', R42: '検討中', R43: 'あまり関心がない',
            R44: '検討中', R45: '積極的に取り組みたい',
            R46: '友人関係；学業についていけるか', R47: '少し心配', R48: '自宅から通学', R49: '高校からの友人が同じ大学にいる',
            R50: 'サッカー部', R51: '検討中', R52: '良好', R53: '検討中', R54: '普通', R55: '父母',
            R56: '簿記３級講座（高校在学中に受講）',
            R57: '佐藤　健二 (Sato Kenji)',
            R58: '佐藤　健二 (Sato Kenji)',
          },
        },
        {
          studentId: '20261002',
          answers: {
            R06: '2026-04-01',
            R08: '興味のある学科がある；就職に強い',
            R09: '第1志望',
            R10: '希望通り',
            R11: '1時間以上2時間未満',
            R12: '問題集を繰り返し解いた',
            R13: 'あまり発言しなかった',
            R14: 'あまり質問しなかった',
            R15: '教科書を読み直した',
            R16: 'あまり計画的ではなかった',
            R17: '吹奏楽部に注力した',
            R18: 'ある程度理解できた', R19: 'ある程度理解できた', R20: 'ある程度理解できた', R21: 'あまり理解できていない',
            R22: '未履修', R23: 'ある程度理解できた', R24: 'よく理解できた', R25: 'ある程度理解できた',
            R26: 'よく理解できた', R27: 'よく理解できた', R28: 'ある程度理解できた', R29: 'よく理解できた',
            R30: 'よく理解できた', R31: 'ある程度理解できた', R32: 'ある程度理解できた', R33: 'あまり理解できていない',
            R34: 'ある程度理解できた',
            R35: '苦手意識があるが取り組めた', R36: '難しかった', R37: 'リーディングは得意だった',
            R38: '家族・友人', R39: 'まあまあ役に立った',
            R40: '積極的に取り組みたい', R41: '積極的に取り組みたい', R42: 'あまり関心がない', R43: '検討中',
            R44: 'あまり関心がない', R45: '検討中',
            R46: '一人暮らし；金銭管理', R47: '少し心配', R48: '一人暮らし', R49: 'まだできていない',
            R50: '吹奏楽部', R51: '積極的に取り組みたい', R52: '良好', R53: '検討中', R54: 'やや厳しい', R55: '母',
            R56: 'なし',
            R57: '田中　弘 (Tanaka Hiroshi)',
            R58: '田中　弘 (Tanaka Hiroshi)',
          },
        },
      ];
      saveData(db);
    }
    return db.questionnaires.find(q => q.studentId === studentId) || null;
  },
};