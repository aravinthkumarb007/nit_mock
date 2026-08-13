// R228 (【学生支援課】奨学金（検索・一覧・更新）) — shared search-criteria
// codec + filter engine used by all three routes (Search, Labels, Update) so
// the 12 search values can travel in the URL query string and every screen
// opened by direct link reruns the exact same filter, per Note.md §1:
// "The 12 search values travel in the URL, so every screen can be opened
// directly by link and still show the right records."
//
// This file has NO React/UI code — it is pure data logic, kept separate so
// ScholarshipsSearch.jsx / ScholarshipsLabels.jsx / ScholarshipsUpdate.jsx
// can each read+filter identically without triplicating this logic (which is
// exactly the kind of accidental drift that produced the "labels count fewer
// than search count but nobody explains why" complaints the doc calls out).

// Field keys match the URL query-string parameter names. Kept short but
// unambiguous; P01-P12 numbers are noted in comments for cross-reference
// with Note.md §2.2.
export const SEARCH_PARAM_KEYS = [
  'studentClass',      // P01 学生分類
  'deptCode',          // P02 学科
  'grades',            // P03 学年 (comma-separated list of ticked grades)
  'studentId',         // P04 学籍番号 (comma-separated, partial match)
  'scholarshipName',   // P05 奨学金名
  'grantSupportDiv',   // P06 給付支援区分 (⚠ no filter effect in the source design — see Note.md §2.2/§11.7)
  'enrollmentStatus',  // P07 在籍区分 (only field with a default: '1' = enrolled only)
  'remarks',           // P08 備考 (free text, partial match)
  'type',              // P09 種別 (free text, partial match — raw value, never translated)
  'period',            // P10 期間(年月) (single yyyy/mm box, range-overlap search — see Note.md §2.4)
  'intlFlag',          // P11 留学生フラグ
  'excludeStatuses',   // P12 異動者の表示 (comma-separated list of TICKED-TO-EXCLUDE statuses)
];

// Note.md §2.1: only P07 has a default; every other field opens empty.
export const DEFAULT_CRITERIA = {
  studentClass: '',
  deptCode: '',
  grades: [],
  studentId: '',
  scholarshipName: '',
  grantSupportDiv: '',
  enrollmentStatus: '1', // ★ the ONLY default per Note.md §2.1/§2.3 (P07)
  remarks: '',
  type: '',
  period: '',
  intlFlag: '',
  excludeStatuses: [],
};

// Reads criteria out of a URLSearchParams (or any {get} object) into the
// shape the filter engine below expects. Missing params fall back to
// DEFAULT_CRITERIA field-by-field, so a link with only some params set still
// gets P07's default applied correctly.
export function criteriaFromSearchParams(params) {
  const get = (key) => (params.get ? params.get(key) : params[key]) ?? undefined;
  const splitList = (v) => (v ? v.split(',').filter(Boolean) : []);
  return {
    studentClass: get('studentClass') ?? DEFAULT_CRITERIA.studentClass,
    deptCode: get('deptCode') ?? DEFAULT_CRITERIA.deptCode,
    grades: get('grades') !== undefined ? splitList(get('grades')) : DEFAULT_CRITERIA.grades,
    studentId: get('studentId') ?? DEFAULT_CRITERIA.studentId,
    scholarshipName: get('scholarshipName') ?? DEFAULT_CRITERIA.scholarshipName,
    grantSupportDiv: get('grantSupportDiv') ?? DEFAULT_CRITERIA.grantSupportDiv,
    enrollmentStatus: get('enrollmentStatus') ?? DEFAULT_CRITERIA.enrollmentStatus,
    remarks: get('remarks') ?? DEFAULT_CRITERIA.remarks,
    type: get('type') ?? DEFAULT_CRITERIA.type,
    period: get('period') ?? DEFAULT_CRITERIA.period,
    intlFlag: get('intlFlag') ?? DEFAULT_CRITERIA.intlFlag,
    excludeStatuses: get('excludeStatuses') !== undefined ? splitList(get('excludeStatuses')) : DEFAULT_CRITERIA.excludeStatuses,
  };
}

// Serializes criteria into a URLSearchParams-compatible plain object,
// omitting any field left at its default/empty so links stay short and
// clean (e.g. a blank search doesn't produce ?studentClass=&deptCode=&...).
export function criteriaToSearchParams(criteria) {
  const out = {};
  if (criteria.studentClass) out.studentClass = criteria.studentClass;
  if (criteria.deptCode) out.deptCode = criteria.deptCode;
  if (criteria.grades?.length) out.grades = criteria.grades.join(',');
  if (criteria.studentId) out.studentId = criteria.studentId;
  if (criteria.scholarshipName) out.scholarshipName = criteria.scholarshipName;
  if (criteria.grantSupportDiv) out.grantSupportDiv = criteria.grantSupportDiv;
  if (criteria.enrollmentStatus && criteria.enrollmentStatus !== DEFAULT_CRITERIA.enrollmentStatus) out.enrollmentStatus = criteria.enrollmentStatus;
  if (criteria.remarks) out.remarks = criteria.remarks;
  if (criteria.type) out.type = criteria.type;
  if (criteria.period) out.period = criteria.period;
  if (criteria.intlFlag) out.intlFlag = criteria.intlFlag;
  if (criteria.excludeStatuses?.length) out.excludeStatuses = criteria.excludeStatuses.join(',');
  return out;
}

// R228 §2.4 (P10): you type ONE year-month; the system finds awards whose
// STORED range contains that month (periodStart <= input <= periodEnd).
// Both sides are plain "yyyy/mm" strings, which compare correctly with
// string comparison since the format is fixed-width and zero-padded.
function periodContains(periodStart, periodEnd, inputYm) {
  if (!inputYm) return true;
  if (!periodStart || !periodEnd) return false;
  return periodStart <= inputYm && inputYm <= periodEnd;
}

// R228 §2.5: the two filters that are ALWAYS ON and must never be exposed as
// form fields. Rule 1 (scholarship number not null) is enforced here since
// the mock data model always carries scholarshipNo — a record missing it
// would never have been creatable via the Update screen's save rule either
// (§7.4's "if 学籍番号 or 奨学金№ is empty, the edit is undone"). Rule 2
// (department valid on enrollment date) is NOT enforced here — the mock
// data model has no department-validity-window or admissionDate fields yet
// (same known gap already flagged in businessRules/studentInfo.js for the
// Student module's Department dropdown), so faithfully implementing it would
// require inventing a whole date-window subsystem not backed by any real
// data. Documented here as a known gap rather than silently skipped.
function passesAlwaysOnFilters(record) {
  return !!record.scholarshipNo;
}

// The full filter engine. `students` is the array from mockDb.getStudents()
// (needed for department/grade/enrollment/guarantor lookups that live on
// the student record, not the scholarship record itself).
export function filterScholarships(allScholarships, students, criteria) {
  const studentsById = new Map(students.map(s => [s.id, s]));

  return allScholarships.filter(record => {
    if (!passesAlwaysOnFilters(record)) return false;

    const student = studentsById.get(record.studentId);

    // P01 学生分類 (Student Class) — optional.
    if (criteria.studentClass && String(record.studentClassCd) !== String(criteria.studentClass)) return false;

    // P02 学科 (Department) — optional; cascades from P01 in the UI, but the
    // filter itself just matches the student's current departmentCd. See
    // Note.md §2.3: results show the OLD department name at the time of
    // enrollment even though the dropdown only lists CURRENT departments —
    // that display-side distinction is handled in the UI layer, not here.
    if (criteria.deptCode && student?.departmentCd !== criteria.deptCode) return false;

    // P03 学年 (Grade) — checkboxes, tick more than one; empty = no filter.
    if (criteria.grades?.length > 0 && !criteria.grades.includes(String(student?.grade))) return false;

    // P04 学籍番号 (Student Number) — comma-separated, `contains` partial
    // match against ANY of the typed values (Note.md §2.3: "typing 126
    // finds everything containing 126").
    if (criteria.studentId) {
      const parts = criteria.studentId.split(',').map(s => s.trim()).filter(Boolean);
      if (parts.length > 0 && !parts.some(p => record.studentId?.includes(p))) return false;
    }

    // P05 奨学金名 (Scholarship Name) — exact match against the dropdown value.
    if (criteria.scholarshipName && record.name !== criteria.scholarshipName) return false;

    // P06 給付支援区分 — ⚠ Note.md §2.2 explicitly marks this "no filter in
    // the XL". Intentionally NOT filtering on it here — see also §11 item 7
    // ("Ask the client: how is it supposed to filter?"). The field is still
    // shown on the search form (so the UI matches the documented screen
    // layout) but submitting it has no effect, exactly as documented.

    // P07 在籍区分 (Enrollment Status) — the only field with a default.
    // 1 = enrolled only (在籍F='*'), 0 = not enrolled (anything else incl. NULL).
    if (criteria.enrollmentStatus === '1' && student?.statusCd !== 'active') return false;
    if (criteria.enrollmentStatus === '0' && student?.statusCd === 'active') return false;

    // P08 備考 (Remarks) — free text, partial match.
    if (criteria.remarks && !(record.remarks || '').includes(criteria.remarks)) return false;

    // P09 種別 (Type) — free text, partial match against the RAW code. Per
    // Note.md §2.3/§8, do not attempt to interpret 1/2/全/半 — just match
    // the literal character(s) typed against the literal stored value.
    if (criteria.type && !(record.type || '').includes(criteria.type)) return false;

    // P10 期間 (Period) — one box, range-overlap search. See periodContains
    // above; Note.md §2.4.
    if (criteria.period && !periodContains(record.periodStart, record.periodEnd, criteria.period)) return false;

    // P11 留学生フラグ (Overseas Flag) — blank = everyone, 1 = overseas
    // only, 0 = exclude overseas.
    if (criteria.intlFlag === '1' && !record.internationalStudentF) return false;
    if (criteria.intlFlag === '0' && record.internationalStudentF) return false;

    // P12 異動者の表示 — ★ Note.md §2.3: TICKING EXCLUDES. This is backwards
    // from the usual "tick to include" pattern — ticking 退学 means "hide
    // students whose irregularFlag is 退学", not "show only withdrawn
    // students". excludeStatuses is the list of TICKED (i.e. to-be-hidden)
    // statuses.
    if (criteria.excludeStatuses?.length > 0 && criteria.excludeStatuses.includes(record.irregularFlag)) return false;

    return true;
  });
}

// R228 §3 (R01, the ONLY display item on the results screen): counts AWARDS
// (student class + student id + scholarship no combinations), not students.
// Since scholarshipNo is already unique per record in this mock's data
// model, this is just the filtered array's length — kept as a named helper
// so the "counts awards, not students" rule is documented at the call site
// rather than silently relying on array.length reading correctly.
export function countAwards(filteredScholarships) {
  const seen = new Set();
  filteredScholarships.forEach(r => seen.add(`${r.studentClassCd}|${r.studentId}|${r.scholarshipNo}`));
  return seen.size;
}
