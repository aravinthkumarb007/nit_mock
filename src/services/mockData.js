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
      address: { postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', phone: '0480-34-4111' },
      guarantor: { lastName: 'Nihon', firstName: 'Shigeru', postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', relation: 'Father' },
      emergencyContact: { name: 'Hanako Nihon', phone: '090-1234-5678', relation: 'Mother' },
      qualifications: [{ date: '2026-05-10', title: 'Fundamental IT Engineer', code: 'FE102' }],
      family: [
        { relation: 'Mother', name: 'Hanako Nihon', age: 45, job: 'Homemaker' },
        { relation: 'Sister', name: 'Misaki Nihon', age: 15, job: 'Student' }
      ],
      highSchool: { name: 'Miyashiro High School', teacher: 'Kenji Sato', activities: 'Soccer Club Captain' }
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
      highSchool: { name: 'NIT Affiliated High School', teacher: 'Hiroshi Tanaka', activities: 'Brass Band Club' }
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
      highSchool: { name: 'Hasuda High School', teacher: 'Eiji Yamazaki', activities: 'Science Club' },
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
      highSchool: { name: 'Miyashiro High School', teacher: 'Kenji Sato', activities: 'Computer Club' }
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
      highSchool: { name: 'Kasukabe High School', teacher: 'Taro Suzuki', activities: 'Track & Field' }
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
      highSchool: { name: 'Omiya High School', teacher: 'Jiro Sato', activities: 'Basketball Club' }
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
      highSchool: { name: 'Kuki Girls High School', teacher: 'Yuko Tanaka', activities: 'Tea Ceremony Club' }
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
      highSchool: { name: 'Urawa High School', teacher: 'Saburo Watanabe', activities: 'Kendo Club' }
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
      highSchool: { name: 'Kasukabe High School', teacher: 'Taro Suzuki', activities: 'Robotics Club' }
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
      highSchool: { name: 'Sugito High School', teacher: 'Yuji Ito', activities: 'Tennis Club' }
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
      highSchool: { name: 'Kawagoe High School', teacher: 'Noboru Kato', activities: 'Baseball Club' }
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
      highSchool: { name: 'Kumagaya High School', teacher: 'Takao Ito', activities: 'Judo Club' }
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
      highSchool: { name: 'Miyashiro High School', teacher: 'Kenji Sato', activities: 'Art Club' }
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
      highSchool: { name: 'Kasukabe Girls High School', teacher: 'Ruriko Sato', activities: 'Badminton Club' }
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
      highSchool: { name: 'Kawagoe Girls High School', teacher: 'Yuko Suzuki', activities: 'Drama Club' }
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
      visaExpiry: '2028-09-30',
      address: { postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', phone: '0480-34-4111' },
      guarantor: { lastName: 'Wong', firstName: 'Peter', postalCode: '3458501', prefecture: 'Saitama', city: 'Minamisaitama-gun Miyashiro-machi', street: 'Gakugendai 4-1', relation: 'Father' },
      emergencyContact: { name: 'Peter Wong', phone: '090-8888-7777', relation: 'Father' },
      qualifications: [],
      family: [],
      highSchool: { name: 'Singapore International School', teacher: 'Lee Kuan', activities: 'Robotics Club' }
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
      affiliatedOrg: 'Kanto Football Association',
      outsideAffiliation: 'Miyashiro Sports Club',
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
      affiliatedOrg: 'Saitama Basketball Federation',
      outsideAffiliation: '',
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
      affiliatedOrg: 'Kanto College Baseball Association',
      outsideAffiliation: '',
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
      affiliatedOrg: 'Japan College Tennis Association',
      outsideAffiliation: '',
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
      affiliatedOrg: 'Japan Photo Federation',
      outsideAffiliation: '',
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
      affiliatedOrg: 'Student Music League',
      outsideAffiliation: '',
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
      affiliatedOrg: 'Robot Contest Alliance',
      outsideAffiliation: '',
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
      affiliatedOrg: 'Saitama Brass Band Association',
      outsideAffiliation: '',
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
  ],
  alumni: [
    {
      id: 'AL001', name: '山田 太郎', kanaName: 'ヤマダ タロウ',
      graduationYm: '200203', graduationDeptCd: 'M',
      highSchoolCd: '112101', highSchoolName: '埼玉工業高校',
      highSchoolPref: '埼玉県', establishment: '私立', schedule: '全日制',
      designatedSchoolA: true, designatedSchoolB: false,
      jobTitleCd: '2', postalCode: '3458501',
      prefecture: '埼玉県', city: '南埼玉郡宮代町', town: '学園台',
      streetNo: '4-1', building: '', tel: '0480-33-1234',
      remarks: '', stopStatus: '発送'
    },
    {
      id: 'AL002', name: '佐藤 花子', kanaName: 'サトウ ハナコ',
      graduationYm: '201503', graduationDeptCd: 'E',
      highSchoolCd: '112102', highSchoolName: '越ヶ谷高等学校',
      highSchoolPref: '埼玉県', establishment: '公立', schedule: '全日制',
      designatedSchoolA: false, designatedSchoolB: true,
      jobTitleCd: '2', postalCode: '3430813',
      prefecture: '埼玉県', city: '越谷市', town: '越ヶ谷東',
      streetNo: '2-5-10', building: 'レジデンスB棟 302', tel: '048-965-5678',
      remarks: '進路指導担当', stopStatus: '発送'
    },
    {
      id: 'AL003', name: '鈴木 一郎', kanaName: 'スズキ イチロウ',
      graduationYm: '200803', graduationDeptCd: 'I',
      highSchoolCd: '130001', highSchoolName: '日比谷高等学校',
      highSchoolPref: '東京都', establishment: '公立', schedule: '全日制',
      designatedSchoolA: true, designatedSchoolB: true,
      jobTitleCd: '1', postalCode: '1050011',
      prefecture: '東京都', city: '港区', town: '芝公園',
      streetNo: '3-5-8', building: '', tel: '03-3502-1234',
      remarks: '校長就任 2024年4月', stopStatus: '発送'
    },
    {
      id: 'AL004', name: '高橋 二郎', kanaName: 'タカハシ ジロウ',
      graduationYm: '201103', graduationDeptCd: 'C',
      highSchoolCd: '011100', highSchoolName: '札幌工業高校',
      highSchoolPref: '北海道', establishment: '公立', schedule: '全日制',
      designatedSchoolA: false, designatedSchoolB: false,
      jobTitleCd: '2', postalCode: '0600042',
      prefecture: '北海道', city: '札幌市中央区', town: '大通西',
      streetNo: '19-1-23', building: '', tel: '011-612-3456',
      remarks: '', stopStatus: '停止'
    },
    {
      id: 'AL005', name: '田中 美咲', kanaName: 'タナカ ミサキ',
      graduationYm: '201903', graduationDeptCd: 'A',
      highSchoolCd: '141201', highSchoolName: '横浜翠嵐高校',
      highSchoolPref: '神奈川県', establishment: '公立', schedule: '全日制',
      designatedSchoolA: true, designatedSchoolB: false,
      jobTitleCd: '2', postalCode: '2200032',
      prefecture: '神奈川県', city: '横浜市西区', town: '老松町',
      streetNo: '36', building: '', tel: '045-311-7890',
      remarks: '建築科教員', stopStatus: '発送'
    },
    {
      id: 'AL006', name: '伊藤 健太', kanaName: 'イトウ ケンタ',
      graduationYm: '200503', graduationDeptCd: 'M',
      highSchoolCd: '112103', highSchoolName: '宮代高等学校',
      highSchoolPref: '埼玉県', establishment: '公立', schedule: '定時制',
      designatedSchoolA: false, designatedSchoolB: false,
      jobTitleCd: '2', postalCode: '3450836',
      prefecture: '埼玉県', city: '宮代町', town: '須賀',
      streetNo: '1-2-3', building: '', tel: '0480-34-5678',
      remarks: '定時制工業科', stopStatus: '発送'
    }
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

const loadData = () => {
  const data = localStorage.getItem(MOCK_STORAGE_KEY);
  if (!data) {
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(initialData));
    return initialData;
  }
  return JSON.parse(data);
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

  getAlumni: () => loadData().alumni,
  saveAlumni: (alm) => {
    const db = loadData();
    const idx = db.alumni.findIndex(a => a.id === alm.id);
    if (idx >= 0) db.alumni[idx] = alm;
    else db.alumni.push(alm);
    saveData(db);
    return alm;
  },
  deleteAlumni: (id) => {
    const db = loadData();
    db.alumni = db.alumni.filter(a => a.id !== id);
    saveData(db);
  },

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

  // Learning Support (学修支援) - R24 / R27
  getLearningSupport: () => {
    const db = loadData();
    if (!db.learningSupport) {
      db.learningSupport = [
        {
          id: 'LS001',
          studentId: '20261001',
          receiptDate: '2026/04/10',
          startHour: '13',
          startMin: '00',
          endHour: '13',
          endMin: '30',
          subject: '単位履修相談 (Course Credit Consultation)',
          item: '履修指導 (Course Guidance)',
          handler: '田中 雄一 (Tanaka Yuichi)',
          saHandler: '',
          notes: '1年次の必修科目の履修計画について相談。',
          fileRequired: 'No (不要)',
          deleted: false
        },
        {
          id: 'LS002',
          studentId: '20261001',
          receiptDate: '2026/05/08',
          startHour: '14',
          startMin: '00',
          endHour: '14',
          endMin: '45',
          subject: '学習方法相談 (Study Method Consultation)',
          item: '学習支援 (Academic Support)',
          handler: '鈴木 花子 (Suzuki Hanako)',
          saHandler: 'SA 山田 (SA Yamada)',
          notes: '数学の試験対策について指導。',
          fileRequired: 'Yes (要)',
          deleted: false
        },
        {
          id: 'LS003',
          studentId: '20261002',
          receiptDate: '2026/05/20',
          startHour: '10',
          startMin: '30',
          endHour: '11',
          endMin: '00',
          subject: '進路相談 (Career Consultation)',
          item: '就職・進学指導 (Career/Further Education)',
          handler: '田中 雄一 (Tanaka Yuichi)',
          saHandler: '',
          notes: '大学院進学の可能性について面談。',
          fileRequired: 'No (不要)',
          deleted: false
        },
        {
          id: 'LS004',
          studentId: '20242001',
          receiptDate: '2026/06/01',
          startHour: '15',
          startMin: '00',
          endHour: '15',
          endMin: '30',
          subject: '単位不足相談 (Insufficient Credits)',
          item: '単位補完支援 (Credit Recovery Support)',
          handler: '鈴木 花子 (Suzuki Hanako)',
          saHandler: 'SA 佐藤 (SA Sato)',
          notes: '卒業要件を満たすための補完計画を作成。',
          fileRequired: 'Yes (要)',
          deleted: false
        }
      ];
      saveData(db);
    }
    return db.learningSupport;
  },
  getLearningRecordsByStudent: (studentId) => {
    const db = loadData();
    if (!db.learningSupport) return [];
    return db.learningSupport.filter(r => r.studentId === studentId && !r.deleted);
  },
  saveLearningSupport: (record) => {
    const db = loadData();
    if (!db.learningSupport) db.learningSupport = [];
    if (!record.id) {
      record.id = 'LS' + String(Date.now()).slice(-6);
      db.learningSupport.push(record);
    } else {
      const idx = db.learningSupport.findIndex(r => r.id === record.id);
      if (idx >= 0) db.learningSupport[idx] = record;
      else db.learningSupport.push(record);
    }
    saveData(db);
    return record;
  },
  deleteLearningSupport: (id) => {
    const db = loadData();
    if (!db.learningSupport) return;
    const idx = db.learningSupport.findIndex(r => r.id === id);
    if (idx >= 0) {
      db.learningSupport[idx].deleted = true;
      saveData(db);
    }
  }
};