// Business rules for Module 2: Learning Support (学修支援).
// Source: NITAS_Module2_LearningSupport.docx (R24 + R27 design workbooks)
// and nitas-app/src/pages/LearningSupport.jsx.

const learningSupport = {
  key: 'learning-support',
  label: 'Learning Support',
  labelJp: '学修支援',
  sourceReport: 'NITAS_Module2_LearningSupport.docx',
  screens: [
    {
      key: 'learning-support-center',
      label: 'Learning Support Center (Search / Student Profile / Counseling Log / Reception Slip)',
      cognosDoc: 'R24 (counseling log) + R27 (structured reception slip) — two structurally different record types',
      screenBehavior: [
        {
          text:
            'R24 and R27 are two structurally different record types documented in two entirely separate Cognos workbooks that never reference each other\'s tables. R24 is a free-text, append-only counseling-note log (date + handler + note). R27 is a structured appointment/session-log with full create/edit/delete, case-type categorization, and time-range tracking. Whether these two flows are meant to be independent, or one supersedes the other operationally, is not answered anywhere in the source materials — do not assume either way.',
          confidence: 'unknown',
          evidence: 'R24 and R27 workbooks never cross-reference each other\'s tables',
        },
        {
          text:
            'R24\'s large student-profile display (address, guarantor, family, health, scholarship, etc.) exists purely so Learning Support Center staff have context while writing a counseling note — it is not itself part of the "Learning Support" business function. Scoping/estimation should treat the counseling-note feature (small) separately from the embedded profile display (large but borrowed from the student-card pattern).',
          confidence: 'confirmed',
          evidence: 'R24 field inventory: only R180-R184 + I01-I03 are the true counseling-log fields',
        },
        {
          text:
            'The current mock (`LearningSupport.jsx`) implements something close to R24 (search + profile + free-text note log) but does NOT implement R27 at all — no reference to R27\'s vocabulary (受付票, 用件, 項目CD, SA対応者, ファイル作成要否) exists anywhere in the codebase. If R27\'s structured reception-slip functionality is a real requirement, it needs to be built as new development, not a refinement of the existing screen.',
          confidence: 'confirmed',
          evidence: 'Full-text search of nitas-app source tree for R27 vocabulary returns zero matches',
        },
      ],
      fieldRules: [
        {
          field: 'Handler / Responder (担当者), R24',
          rule:
            'Functionally mandatory for saving a counseling note, despite being labeled "optional" in the UI-field spec table — the backend validation formula flags an empty value as an error for this flow. The field is a hardcoded 8-name list embedded directly in the Cognos report, not sourced from the real 32-row responder master table that already exists in the database.',
          confidence: 'confirmed',
          evidence: 'R24 CHK_担当者入力 formula; R24 change history shows names added by hand',
        },
        {
          field: 'Counseling note content (対応内容), R24',
          rule:
            'Character limit is stated THREE different, contradictory ways across the same document: 2,400 characters (UI field spec), 208 characters (backend validation formula), 7,200 characters (actual PostgreSQL column width). No single authoritative limit can be derived from the document as written — do not pick one without client confirmation.',
          confidence: 'unknown',
          evidence: 'R24 UI spec vs. CHK_対応内容入力 formula vs. PostgreSQL column width',
        },
        {
          field: 'Reception Date (受付日), R27',
          rule:
            'The input-specification table marks this field optional, but both Register-screen mockups show a red required-field asterisk identical to the genuinely-required Start Time field. It is also part of the record\'s composite primary key, making "truly optional" operationally implausible. Treat as required pending client confirmation.',
          confidence: 'unknown',
          evidence: 'R27 spec table vs. mockup screenshots',
        },
        {
          field: 'Task (用件) / Item (項目), R27',
          rule:
            'A genuine cascading dropdown pair: selecting a Task filters which Items are offered, both sourced from the same master table with a composite key. The mock has no equivalent fields at all.',
          confidence: 'confirmed',
          evidence: 'R27 dropdown query filtered by 用件CD = PRM_用件',
        },
        {
          field: 'SA Responder (SA対応者), R27',
          rule:
            'Only enterable when the Responder field is set to "SA" — a free-text field (max 20 characters) for naming the specific student-assistant, since "SA" alone is a generic role marker.',
          confidence: 'confirmed',
          evidence: 'R27 field notes for I09/I14',
        },
        {
          field: 'End Time (終了時間), R27',
          rule:
            'The end-hour sub-field is the true gate for the whole end-time pair: if end-hour has no input, the record is NOT updated with an end time regardless of what was entered in end-minute. The documented rule "end time must be later than start time" has NO working validation formula anywhere in the parameter-check sheet — the formula labeled for this check actually validates an unrelated, non-existent "symptom" parameter (a confirmed copy-paste bug from a different report).',
          confidence: 'confirmed',
          evidence: 'R27 explicit end-time-gating rule; CHK_終了時間 formula references PRM_症状',
        },
      ],
      dropdownRules: [
        {
          field: 'Handler (担当者), R24',
          source: 'Hardcoded 8-name list embedded in the Cognos report definition (NOT the real 008_TBL_対応者 master table, which has 32 rows)',
          rule: 'A low-risk, high-value improvement candidate: migrate this dropdown to read from the real 32-row master table instead of a list requiring a design-doc edit every time staff changes. Confirm with the client before treating as an intended change.',
          confidence: 'inferred',
          evidence: 'R24 change history shows 2 manual edits as staffing changed',
        },
        {
          field: 'Responder (対応者), R27',
          source: '008_TBL_対応者 (32 rows, includes "SA" as a selectable option)',
          rule: 'Genuinely DB-driven, unlike R24\'s equivalent field.',
          confidence: 'confirmed',
          evidence: 'R27 dropdown source query "P_対応者"',
        },
      ],
      importExportRules: [],
      validationRules: [
        {
          field: 'Delete checkbox, R27 Update screen',
          rule:
            'Checking Delete is silently voided if the submission also contains input in any of the record\'s other editable fields. Since those fields are normally pre-populated with the existing saved values on Update, it is genuinely unclear whether "input present" means "any non-blank value" (which would make delete nearly unusable) or "actively changed by the user." This must be resolved before implementing delete.',
          confidence: 'unknown',
          evidence: 'R27 §6, row 69 (R15) annotation',
        },
      ],
      errorConfirmationRules: [
        {
          trigger: 'Save on R24 (counseling note or academic-performance update)',
          message: 'Routes through a shared confirmation screen distinguished by an internal "registration target" variable (1 = academic performance fields, 2 = counseling fields) — the exact UI button/path that leads into each branch is not cleanly documented.',
          confidence: 'unknown',
          evidence: 'R24 §7.1',
        },
        {
          trigger: 'Save on R27 (Register or Update)',
          message: 'Both funnel into an "Input Confirmation" intermediate screen ("The following content will be added. Is that OK?") with Back/Save buttons before the actual database write; Save\'s documented action is to hand off to the Node.js backend layer.',
          confidence: 'confirmed',
          evidence: 'R27 §3, §6',
        },
      ],
      relatedData: [
        { table: 't_008_student_counselhist (008_学生相談履歴)', note: '10 columns — free-text counseling log, insert-only, ~17,000 rows (actively used)', confidence: 'confirmed' },
        { table: 'm_008_student_consel_basic (008_学生相談基本情報)', note: '13 columns — academic performance fields (GPA/credits/placement), insert-or-update', confidence: 'confirmed' },
        { table: 't_008_learning_support_reception (008_学修支援受付票)', note: '16 columns, composite PK = fiscal year + reception date + start time + student class + student no.', confidence: 'confirmed' },
        { table: 't_008_responder (008_TBL_対応者)', note: '32-row responder master, used by R27, NOT used by R24', confidence: 'confirmed' },
        { table: 't_008_task_item (008_TBL_用件項目)', note: '6 columns, composite PK — jointly encodes both the Task and Item cascading lists', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'Are R24 and R27 meant to be entirely independent flows, or does one feed/supersede the other operationally?', evidence: 'Neither document references the other\'s tables' },
        { priority: 'critical', text: 'What is the actual, intended validation formula for end-time-after-start-time in R27? The documented formula is a copy-paste artifact from an unrelated report and is currently a no-op.', evidence: 'R27 CHK_終了時間 formula' },
        { priority: 'important', text: 'Is a separate, correctly-scoped R27 screen still to be built, or has that requirement been folded into the current R24-style mock?', evidence: 'LearningSupport.jsx implements R24-style features only' },
      ],
    },
  ],
};

export default learningSupport;
