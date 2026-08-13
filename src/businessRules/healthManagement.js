// Business rules for Module 3: Health Management (保健管理).
// Source: the 6 Cognos design workbooks the client supplied for the
// /health/ledger page and its drill-through/print buttons —
//   R02_Cognos_設計書_学生健康管理.xlsx                 (main Ledger form)
//   R02～R09_Cognos_設計書_学生健康管理ヘッダー共通.xlsx  (shared header, used by all 6 screens below)
//   R04_Cognos_設計書_健康診断履歴.xlsx                  (Health Checkup History)
//   R07_Cognos_設計書_健康診断結果通知書.xlsx             (Health Results Notification print)
//   R08_Cognos_設計書_再検査のお知らせ.xlsx               (Re-examination Notice print)
//   R09_Cognos_設計書_健康診断証明書.xlsx                 (Health Certificate print)
// This REPLACES an earlier version of this file that was written against a
// different, non-overlapping set of R-numbers (R04/R09/R20/R21/R16/R18) —
// that version predates the 6 workbooks above and did not describe this
// page at all. The `checkup-ops` / `clinic-visits` screens below still
// reflect that earlier pass (their source docs were not part of this
// rebuild) and are carried over unchanged, clearly labeled as such.

const healthManagement = {
  key: 'health-management',
  label: 'Health Management',
  labelJp: '保健管理',
  sourceReport:
    'R02 / R02～R09ヘッダー共通 / R04 / R07 / R08 / R09 Cognos design workbooks (最新設計書_20260731)',
  screens: [
    {
      key: 'health-ledger',
      label: 'Student Health Management (Ledger)',
      cognosDoc: 'R02 + shared R02～R09 header + R04 (inline tab) + R07/R08/R09 (print buttons)',
      screenBehavior: [
        {
          text:
            'The shared header (used identically by this Ledger and by R04/R07/R08/R09) documents 9 read-only display fields (student ID, kanji name, kana name, birthdate, nationality, student classification, department, grade, gender) plus a student photo at a fixed path convention (Reportimages/students/{studentId}.jpg). It does NOT document any allergy/medical-alert warning indicator, badge, or color-coded flag anywhere — the only flag-like field in the whole header spec is a cohabitation/separate-residence flag (別居フラグ), and that is used ONLY silently, as a drill-through parameter passed to child reports; it is never rendered as a visible icon or warning on screen. This directly contradicts the "header with the photo, name, and warnings" framing used to describe this page — implemented here without any warning indicator, since none exists in the source.',
          confidence: 'confirmed',
          evidence: 'R02～R09ヘッダー共通, 02.レポート設計 — R01-R09 field table; no 警告/アラート/フラグ表示 anywhere',
        },
        {
          text:
            'Two fields visible in the header\'s embedded screenshot mockup — blood type (血液型) and RH factor, plus an exam date (検査年月日) — are NOT itemized in the shared header\'s formal R01-R09 field table. They may belong to the Ledger\'s own body (R02) rather than the shared header component. Implemented here as part of the Ledger body\'s "Basic Details" tab (matching where R02\'s own field table documents blood type/RH/inspection date), not the shared header — but this placement is a judgment call, not a confirmed fact.',
          confidence: 'assumption',
          evidence: 'R02～R09ヘッダー共通 embedded screenshot vs. formal field table (mismatch); R02 02_1 field table',
        },
        {
          text:
            'R04 (Health Checkup History)\'s own ドリルスルー定義 (drill-through definitions) table contains only a placeholder row ID with every other column (destination, parameters, new-window flag) left blank, and its ボタン項目 (buttons) table has column headers but zero button rows — despite screenshots showing buttons. Combined with R04\'s report-overview sheet stating HTML output rendered in the same window, this strongly suggests R04 is a same-page TAB inside the Ledger, not a genuine separate Cognos drill-through target. Implemented as an in-page tab ("Health Checkup History") rather than a route, per this reading — flagged as an interpretation, since the task description referred to it as one of the drill-through "buttons."',
          confidence: 'inferred',
          evidence: 'R04 02.レポート設計 — ドリルスルー定義/ボタン項目 tables effectively empty; 01.レポート概要 output=HTML',
        },
        {
          text:
            'R07, R08, and R09 are each genuine PDF-output print specs reached via buttons (matching the shared header\'s own drill-through parameter tables, which document real destinations/parameters/new-window-PDF behavior for all three). Implemented as print-preview modals triggered by buttons on the Ledger, each modeling that report\'s own template/branching logic, rather than as separate routes — none of the 3 specs describes a standalone browsable page a user navigates to directly.',
          confidence: 'confirmed',
          evidence: 'R02～R09ヘッダー共通 drill-through parameter tables (2 tables: from-Ledger and from-other-screens); R07/R08/R09 01.レポート概要 output=PDF',
        },
        {
          text:
            'Every screen in this module is tagged "Health Management Center Operations (Sensitive Personal Information)" in the master screen list — the highest sensitivity marker seen anywhere in the project. Despite this, the "Intended Users" field is blank in every one of the source workbooks, and no role/permission keyword was found anywhere across the module\'s design sheets.',
          confidence: 'confirmed',
          evidence: 'All source workbooks\' 使用ユーザー field left blank',
        },
      ],
      fieldRules: [
        {
          field: 'Delete convention on nearly every editable field (R02)',
          rule:
            'Deleting a value is NOT done by blanking the field. The literal value 9999 (or 9999/12/31 for date fields) must be entered/stored to signal deletion. Dropdown fields that display a blank/half-width-space option are internally processed as 9999 as well ("ドロップダウンリストに空白指定のものは、レポートの表示は半角スペースで対応しているが、裏側では「9999」として処理する"). Implemented as an explicit "Clear (9999扱い)" action per measurement group, rather than relying on the browser\'s native field-clear/backspace behavior, so the 9999 sentinel is written to the record instead of an empty string.',
          confidence: 'confirmed',
          evidence: 'R02 02_1.レポート設計（入力）, field-level ※ notes',
        },
        {
          field: 'Height (身長) / Weight (体重) paired validation (R02)',
          rule:
            'Height and weight must always be registered or deleted TOGETHER. Entering or deleting only one of the pair while leaving the other unchanged is an explicit validation error (CHK_BMI再１身長 / CHK_BMI再１体重 formulas), for the initial exam and for each retest (再検1/再検2) independently. Implemented as a save-time check per measurement row (Initial / Retest 1 / Retest 2) that blocks the save with an inline error if exactly one of the two is filled/cleared.',
          confidence: 'confirmed',
          evidence: 'R02 02_1, validation formulas CHK_BMI再１身長/CHK_BMI再１体重',
        },
        {
          field: 'BMI (R02, 02_4パラメータチェック・NODEjs連携)',
          rule:
            'BMI = round(weight(kg) / height(cm)^2 * 10000, 1), computed via a Node.js integration query, independently for the initial exam, retest 1, and retest 2. Resolves to blank/null if either height or weight is the 9999 sentinel, zero, or missing. Implemented as an auto-computed read-only field recalculated on every height/weight change, matching this formula and null-handling exactly.',
          confidence: 'confirmed',
          evidence: 'R02 02_4, BMI formula + null-handling branches',
        },
        {
          field: 'BMI letter grade (A/B/C/D) (R02, 02_4)',
          rule:
            'Looked up against a per-fiscal-year master table (検査判定基準, columns A_BMI/B_BMI/C_BMI/D_BMI and their _L lower-bound counterparts) via CASE logic: null BMI -> null grade; BMI < D_BMI_L -> D; < C_BMI_L -> C; < A_BMI -> A; < B_BMI -> B; < C_BMI -> C; else -> D. The actual per-fiscal-year threshold VALUES live in a separate document ("健康診断判定ロジック.xlsx") that was referenced by name in this workbook but not supplied as part of this rebuild — see openQuestions. Implemented with the CASE-branch structure faithfully reproduced, but using placeholder threshold constants (clearly marked in code) rather than real per-fiscal-year medical thresholds.',
          confidence: 'confirmed structure / unknown thresholds',
          evidence: 'R02 02_4 BMI-grade CASE logic; 健康診断判定ロジック.xlsx referenced but not supplied',
        },
        {
          field: 'Exam fiscal year cutover (R02, R08, R09 — same rule, 3 independent citations)',
          rule:
            'Exam fiscal year is not simply the calendar year of the exam date. It compares the exam date against a cutover month/day stored in a master table (006_年度切替日MST): if the exam date falls BEFORE the cutover month/day, exam fiscal year = calendar year of exam date MINUS 1; if ON/AFTER the cutover, exam fiscal year = calendar year as-is. Example given in the docs: cutover = March 21 -> an exam on 2021/3/20 resolves to fiscal year 2020; an exam on/after 3/21 resolves to fiscal year 2021. Implemented as a computed exam-fiscal-year value driving which grading scale (pre/post FY2023) and which discontinued-field set applies to a given record.',
          confidence: 'confirmed',
          evidence: 'R02 別紙_検査年度ロジック; R08 【別紙】検査年度ロジック; R09 別紙_検査年度ロジック — same formula in all 3',
        },
        {
          field: '2023 health-checkup vendor change (R02, R04, R07, R09 — ticket H-C-00131)',
          rule:
            'The health-checkup service vendor changed for fiscal year 2023. From FY2023 onward: (a) several raw fields become permanently blank because the new vendor\'s CSV feed no longer supplies them — LDL cholesterol, triglycerides (post-meal and fasting), GOT, GPT, γ-GTP, urobilin, and several old per-item initial-judgment fields superseded by consolidated fields; (b) the judgment/grade scale changes from old A/B/C/D/E to new A/B/C/D1/D2/E on most judgment fields; (c) new consolidated judgment fields are added (vision, hearing, physical/body, urine, blood-pressure judgments) plus a new waist-circumference (腹囲) field; (d) abnormal-value red-flag thresholds widen from flagging only grade "D" to flagging "D, D1, D2, OR E" on several combined-judgment fields (urine protein/occult-blood, blood pressure). Implemented gated by the computed exam fiscal year: records with exam fiscal year >= 2023 use the new A/B/C/D1/D2/E scale, show the new consolidated judgment fields, and disable/hide the discontinued raw fields; records before FY2023 keep the old A/B/C/D/E scale and the old fields.',
          confidence: 'confirmed',
          evidence: 'R02 別紙_2023年度健診項目変更; R04 別紙_2023年度健診項目変更; R07/R09 same ticket H-C-00131',
        },
        {
          field: 'Department name display (shared header + R09, ticket H-C-00185)',
          rule:
            'A student\'s displayed department name must resolve to whichever name was valid AT THEIR ENROLLMENT DATE, not the department\'s current name — via a filter joining admission date against the department master\'s validity date range (学科開始日/学科終了日). Special-case overrides: student classification code 5 -> always show literal "Research Student (研究生)" instead of any real department name; code 9 -> always show literal "International Student Special Curriculum (留学生別科)". Implemented as a resolveDepartmentName(student) helper applying the classification-code overrides first, then falling back to the department master lookup — the enrollment-date-range join itself is approximated (no department-validity-range master exists yet in mock data) and flagged as a gap rather than silently assumed correct.',
          confidence: 'confirmed rule / approximated implementation',
          evidence: 'R02～R09ヘッダー共通 v1.4 (H-C-00185); R09 v1.5 (same ticket)',
        },
        {
          field: 'Blood pressure labels on the Health Examination Certificate (R09)',
          rule:
            'Carried over from the prior version of this file: R09\'s own field table labels the value sourced from "BP upper number" (血圧上) as diastolic and "BP lower number" (血圧下) as systolic — the reverse of conventional medical mapping and of R04\'s own plain upper/lower labels elsewhere in the same report family. Confirmed present in the Japanese source, not a translation artifact. The R09 print preview intentionally omits a "Systolic/Diastolic" qualifier on this row for exactly this reason.',
          confidence: 'confirmed',
          evidence: 'R09 field table vs. R04 field table',
        },
      ],
      dropdownRules: [
        {
          field: 'Judgment/grade fields, post-FY2023 (R02, R04, R07, R09)',
          source: '064_TBL_検査判定結果',
          rule:
            'New scale is A / B / C / D1 / D2 / E (previously A/B/C/D/E). Applies to: vision, hearing, physical/body, urine, blood-pressure, chest X-ray, and per-item blood-panel judgments (LDL, triglycerides, GOT, GPT — with γ-GTP split into separate male/female threshold columns γGTP_M/γGTP_W). Judgment fields before the computed exam fiscal year 2023 keep the old A/B/C/D/E scale for that record.',
          confidence: 'confirmed',
          evidence: '064_TBL_検査判定結果 column list across R02/R04/R07/R09',
        },
      ],
      importExportRules: [],
      validationRules: [
        {
          field: 'Inspection date (検査年月日)',
          rule: 'Required on save, per R02\'s own required-field marking.',
          confidence: 'confirmed',
          evidence: 'R02 02_1 field table required-column marker',
        },
      ],
      errorConfirmationRules: [
        {
          trigger: 'Height/weight pair mismatch on save',
          message: 'Height and weight must be registered or deleted together — enter or clear both, not just one.',
          confidence: 'confirmed',
          evidence: 'R02 02_3.レポート設計（入力確認） error-message table',
        },
      ],
      relatedData: [
        { table: '006_T_健康状態MST', note: 'Raw per-exam measurement values (height/weight/vision/hearing/urine/BP/etc.), each stored 3x (initial/retest1/retest2)', confidence: 'confirmed' },
        { table: '064_TBL_検査判定結果', note: 'Computed A/B/C/D1/D2/E letter-grade judgments only, separate from the raw-value table above; authority for all abnormal-value red-flagging and re-exam-trigger logic across R02/R04/R07/R08/R09', confidence: 'confirmed' },
        { table: '006_年度切替日MST', note: 'Fiscal-year cutover date master, drives the exam-fiscal-year formula used identically in R02/R08/R09', confidence: 'confirmed' },
        { table: '検査判定基準', note: 'Per-fiscal-year BMI grade thresholds (A_BMI/B_BMI/C_BMI/D_BMI + _L lower bounds); values not supplied, see openQuestions', confidence: 'confirmed structure / unknown values' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'The actual raw-value-to-letter-grade threshold logic (how a blood pressure reading, BMI, or lab value becomes an A/B/C/D1/D2/E grade) lives in "健康診断判定ロジック.xlsx" (Health Checkup Judgment Logic), referenced by name in R02/R07/R08/R09 but not supplied for this rebuild. Implemented with placeholder thresholds only — please supply this document or confirm the real thresholds before this goes further than a mock.', evidence: 'R02 02_4, R07/R09 references to 健康診断判定ロジック.xlsx' },
        { priority: 'important', text: 'Are blood type (血液型), RH factor, and exam date genuinely part of the Ledger body (R02), or should they instead live in the shared header component used by all 6 screens? They appear in the header\'s screenshot mockup but not in its formal field table.', evidence: 'R02～R09ヘッダー共通 screenshot vs. field table mismatch' },
        { priority: 'important', text: 'Is R04 (Health Checkup History) truly meant to be a same-page tab, or should it be a genuine separate drill-through screen? Its own drill-through/button tables are essentially empty, which is unusual for a screen the task description calls a drill-through "button."', evidence: 'R04 02.レポート設計 — empty ドリルスルー定義/ボタン項目 tables' },
        { priority: 'clarification', text: 'Is the R09 blood-pressure label inversion (血圧上=diastolic, 血圧下=systolic) intentional, or a documentation error that should be corrected before this is issued as a real signed document to employers/scholarship bodies?', evidence: 'R09 field table vs. R04 field table' },
        { priority: 'critical', text: 'What role/department may view or edit each Health Management screen, and is there any field-level masking or audit-logging requirement — especially for the formally-issued Health Examination Certificate (R09)?', evidence: 'Blank 使用ユーザー field across all source workbooks' },
      ],
    },
    {
      key: 'health-history',
      label: 'Health Checkup History (inline tab) + 3 print buttons (R07/R08/R09)',
      cognosDoc: 'R04 (inline tab) + R07 (Results Notification) + R08 (Re-exam Notice) + R09 (Certificate)',
      screenBehavior: [
        {
          text:
            'R04\'s 4 historical sub-lists (medical history/anamnesis, hearing & diagnostics, body measurements, blood test results) are each sorted independently by exam year-month DESCENDING (most recent first). There is no year-over-year delta/trend calculation anywhere in the spec — purely a stacked historical list for visual side-by-side comparison by the reader. Implemented exactly as 4 independently-sorted read-only tables, no computed deltas added.',
          confidence: 'confirmed',
          evidence: 'R04 02.レポート設計 sort-order columns on all 4 sub-lists',
        },
        {
          text:
            'R04\'s abnormal-value red-flagging: LDL/triglycerides(post-meal)/triglycerides(fasting)/GOT/GPT flag red on judgment="D"; γ-GTP flags red on a SEX-CONDITIONAL threshold (male uses γGTP_M="D", female uses γGTP_W="D"); urine protein, urine glucose, and urine occult blood all flag red off ONE SHARED judgment column (尿判定 = D/D1/D2/E) even though they are 3 different displayed values; blood-pressure systolic and diastolic both flag red off ONE SHARED judgment column (血圧判定 = D/D1/D2/E). Implemented with these exact shared-column and sex-conditional flagging rules, not per-field independent thresholds.',
          confidence: 'confirmed',
          evidence: 'R04 02.レポート設計 red-flag formulas per field',
        },
        {
          text:
            'R07 (Health Results Notification) is composed of up to 4 distinct page templates selected per-record via boolean page-control expressions: Cohabiting (同居, 2 addressees sharing one address); Living Apart – Student copy (別居_本人, addressed to student only); Living Apart – Guarantor copy (別居_保証人, mailed separately, addressed to guarantor only); Research Student (研究生, triggered when student classification code = 5, has NO blood-test items at all — LDL/triglycerides/GOT/GPT/γ-GTP/ZTT all omitted). If guarantor info is entirely missing, the record still falls into the Cohabiting template. A prefecture-code exclusion applies for direct/bulk print runs (students with prefecture code >= 98, i.e. foreign/overseas addresses, are excluded) but is SKIPPED when reached via single-student drill-through from the Ledger. FY2020 triggers a COVID-era header-wording variant. Implemented modeling all 4 templates and the prefecture-exclusion/drill-through-bypass distinction; the FY2020 COVID wording variant is modeled as a documented historical branch, not actively selectable from today\'s date.',
          confidence: 'confirmed',
          evidence: 'R07 03_1〜03_4 page-design sheets; 別紙_ページセット仕様',
        },
        {
          text:
            'R08 (Re-examination Notice) eligibility is a derived, non-stored flag: a student qualifies if ANY of exactly 9 judged first-round-exam fields carries grade "D" — LDL, triglycerides(post-meal), triglycerides(fasting), GOT, GPT, γGTP(male threshold), γGTP(female threshold), ECG, chest X-ray. The notice\'s heading text is dynamically composed: the 7 blood-panel items collapse into one literal string ("Blood re-examination"); ECG failure and chest-X-ray failure each echo their own raw finding text; multiple simultaneous failures concatenate with "." (e.g. "Blood. X-ray re-examination"). Implemented with this exact 9-field OR-condition and concatenation logic, following the v1.2 (ticket SG-00026) revision, which the spec flags as the authoritative/most-recent version of the ECG and X-ray trigger conditions specifically.',
          confidence: 'confirmed',
          evidence: 'R08 03.レポート設計 — 9-field flag + heading concatenation logic; revision v1.2/SG-00026',
        },
        {
          text:
            'R09 (Health Examination Certificate) has NO certificate-serial-number, issuance-log, or per-fiscal-year-gated tracking mechanism anywhere in its design (confirmed via exhaustive search for 証明書番号/発行番号/連番 — zero hits). This differs from a similar certificate elsewhere in this app family (Student Info\'s R242 Certificates, which DOES have a serial-tracking table). Also: as of v1.6 (ticket H-C-00205), the Gender field was deliberately REMOVED from the printed certificate layout (field definition remains in the design table but is no longer shown). Implemented with no serial-number field and no Gender row on the printed certificate, matching the source exactly — flagged in case serial tracking is actually expected in production.',
          confidence: 'confirmed',
          evidence: 'R09 exhaustive text search (zero hits); v1.6/H-C-00205 layout change',
        },
        {
          text:
            'R09 has 2 independent historical-variant mechanisms layered on top of each other: (a) the same exam-fiscal-year cutover logic used in R02/R08, and (b) a 2023 vendor-change-driven layout/wording revision affecting vision decimal precision (2 decimals -> 1 decimal, plus a new "0.1 or below" display), the hearing-result delimiter character, and the chest-X-ray abnormal threshold wording. Both are modeled as gated by the computed exam fiscal year rather than by today\'s date, so historical records print in their period-correct format.',
          confidence: 'confirmed',
          evidence: 'R09 別紙_健康診断証明書（新レイアウト）/（2023新レイアウト）annexes',
        },
        {
          text:
            'R07 has 2 hardcoded signature names baked directly into the report design (Center Director, Physician) rather than looked up from a personnel master — the changelog itself shows a DESIGN-DOCUMENT edit was needed when the director changed. R09 similarly hardcodes an industrial-physician name, and the source document is internally inconsistent about which name is current (3 different names appear across its v1.7 revision note, its layout annexes, and its raw field value). Implemented with a single placeholder name per signature slot, clearly commented as needing a real personnel-master lookup rather than a hardcoded string in production.',
          confidence: 'confirmed (hardcoding) / unknown (which name is current)',
          evidence: 'R07 changelog v1.2 director-name edit; R09 v1.7/H-C-00210 name inconsistency',
        },
        {
          field: 'Department name shown on print screens in this module',
          rule:
            'Confirmed via an explicit ticket (H-C-00185): department name must be resolved by joining the student\'s admission date against the department master\'s effective date range, not the department\'s current name. Same rule as the shared header — see health-ledger screen above.',
          confidence: 'confirmed',
          evidence: 'H-C-00185; R09 v1.5',
        },
      ],
      fieldRules: [
        {
          field: 'Blood pressure labels on the Health Examination Certificate (R09)',
          rule:
            'The certificate\'s own field table labels the value sourced from "BP upper number" (血圧上) as diastolic, and the value from "BP lower number" (血圧下) as systolic — the REVERSE of the conventional medical mapping, and the reverse of how R04\'s own plain upper/lower labels are used elsewhere in the same report family. The English translation preserves the same inverted pairing, so this is not a translation artifact — it already exists, unresolved, in the Japanese source.',
          confidence: 'confirmed',
          evidence: 'R09 field table vs. R04 field table + EN translation',
        },
      ],
      dropdownRules: [],
      importExportRules: [],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [],
      openQuestions: [
        { priority: 'critical', text: 'Are the blood-pressure labels on the Health Examination Certificate actually swapped in production, or does a downstream correction exist that this design doc doesn\'t show? This prints on a document submitted externally.', evidence: 'R09 field table' },
        { priority: 'important', text: 'Which of the 3 different physician names found across R09\'s v1.7 revision note, layout annexes, and raw field value is actually current?', evidence: 'R09 v1.7/H-C-00210' },
        { priority: 'clarification', text: 'Is serial-number/issuance tracking actually expected for the Health Examination Certificate, given a similar certificate elsewhere in the app (R242) has one and this one confirmedly does not?', evidence: 'R09 vs. R242 Certificates (studentInfo.js)' },
      ],
    },
    {
      key: 'checkup-ops',
      label: 'Health Checkup Operations (undocumented — genuinely out of this rebuild\'s scope)',
      cognosDoc: 'No design workbook for this screen was ever supplied to this project (this is DIFFERENT from clinic-visits/R20/R21 below, which previously shared this key by mistake in an earlier pass of this file)',
      screenBehavior: [
        {
          text:
            'HealthCheckupOps.jsx (/health/checkup-ops) implements four tabs (CSV bulk import, same-day examinee list, recheck extraction, judgment-criteria editor). None of the 10 Cognos workbooks reviewed across this module (R02, R02～R09ヘッダー共通, R04, R07, R08, R09, R16, R18, R20, R21) documents this screen — its own source document was never supplied. The judgment-criteria tab in particular invents a drastically simplified global-threshold model in place of whatever the real system\'s judgment table actually looks like (see health-ledger screen\'s note on the still-missing "健康診断判定ロジック.xlsx"). This entry now correctly reflects that R20/R21 (previously miscategorized under this same "checkup-ops" key in an earlier pass) actually belong to the clinic-visits screen below, at route /health/visits — checkup-ops itself remains fully undocumented.',
          confidence: 'confirmed (undocumented) ',
          evidence: 'HealthCheckupOps.jsx vs. all 10 supplied Cognos workbooks — zero overlap',
        },
      ],
      fieldRules: [],
      dropdownRules: [],
      importExportRules: [],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [],
      openQuestions: [
        { priority: 'critical', text: 'Please supply the design document for the Health Checkup Operations screen (/health/checkup-ops), or approve ground-up requirements gathering for it — no source document for this screen has been provided at any point in this project.', evidence: 'HealthCheckupOps.jsx has no corresponding Cognos workbook among any of the 10 reviewed so far' },
      ],
    },
    {
      key: 'clinic-visits',
      label: 'Clinic Visits (医務室利用状況一覧・登録・編集)',
      cognosDoc: 'R20 (医務室利用状況一覧, List) + R21 (医務室利用（登録、編集画面）, Registration/Update)',
      screenBehavior: [
        {
          text:
            'The list screen (R20) has 7 search fields, not the simpler set previously implemented: fiscal year (年度, dropdown, param PRM_年度, derived from the visit date with an April 1 fiscal-year cutover — NOT the same as a plain calendar-year textbox), year-month (年月, YYYYMM numeric), full date (年月日, YYYYMMDD numeric), classification (分類, dropdown sourced from master 064_TBL_病名分類), diagnosis name (病名, free-text substring/"contains" match — not exact match), student ID, and an explicit sort-order dropdown with 8 options (date/student-ID/name/diagnosis-name, each ascending or descending — name sort uses the KANA reading, not the displayed kanji). The sort-order field itself was a later addition (v1.2, ticket H-C-00116) — it did not exist in the report\'s original design.',
          confidence: 'confirmed',
          evidence: 'R20 02.プロンプト設計, P01-P07 fields',
        },
        {
          text:
            'The result grid\'s real column set is R01-R08: date (日付, primary sort, descending, drill-through), time (時間, secondary sort added later per v1.1/C-00041), student ID (display form), grade (学年 — explicitly marked "不要"/unnecessary in the source and should NOT be rendered as a column), name (kanji, concatenated surname+given name), classification, diagnosis name, and staff sign-off (サイン). No conditional formatting/red-flagging exists anywhere in this design — the grid is plain text, no severity color-coding.',
          confidence: 'confirmed',
          evidence: 'R20 03.レポート設計, R01-R08 field table',
        },
        {
          text:
            'The most recent and authoritative revision to R20 (v1.3, 2023/04/10, ticket H-C-00130) changed how a record\'s student identity is resolved: filtering now keys off the internal DB学籍番号 + DB学生分類CD pair (joined through 002_学籍番号管理MST) rather than the display-facing 表示学籍番号 alone — because the same displayed student ID is not guaranteed to be a stable unique key across all student-classification types. Any rebuild of the search/filter logic should resolve display ID -> (DB学籍番号, DB学生分類CD) first, the same id-mapping distinction already documented for the Health Ledger\'s drill-through parameters.',
          confidence: 'confirmed',
          evidence: 'R20 変更履歴 v1.3 (H-C-00130) + 03.レポート設計 filter table',
        },
        {
          text:
            'R21 (Registration/Update) is genuinely two Cognos pages behind one drill-through target: a Registration screen (no delete checkbox, date defaults to system date) and an Update screen (has the delete checkbox, no date default documented). Both funnel through a shared confirmation screen before the actual save, which itself hands off to a Node.js endpoint rather than Cognos writing to the DB directly. The confirmation screen shows one of three header messages depending on whether any errors were found, no parameters were entered at all, or everything is clean — this per-field confirm-before-commit step did not exist in the previously-implemented flow in the same shape (the existing mock\'s confirm screen is a reasonable but not identically-worded stand-in).',
          confidence: 'confirmed',
          evidence: 'R21 02_1/02_3/02_4 sheets',
        },
        {
          text:
            'CONFIRMED (not merely suspected, now that R21 has been read in full): the delete checkbox added to the Update screen (v1.2, 2024/05/10, ticket referenced only as "削除ボタンの挙動を追記" in the changelog — note the changelog itself says "button" while the actual artifact added is a checkbox, a mismatch in the source document\'s own wording) has NO corresponding update anywhere in R21\'s own Node.js integration sheet (02_5). That sheet\'s documented payload (endpoint https://nit-nodejs.us-south.cf.appdomain.cloud/hpec/usageinfo/i, fields 日付/時間/サイン/病名分類/病名/処置/学生分類CD/学籍番号/表示学籍番号/AutoNo) carries no delete-specific flag, no alternate endpoint, and no branch logic tied to the checkbox at all. There is genuinely no authoritative source for what a delete request should look like. Per the decision made when rebuilding this screen, the mock keeps its existing behavior (delete checkbox routes to a separate mockDb.deleteClinicVisit call) as a reasonable stand-in, NOT as a confirmed contract — production would need this negotiated with the Node.js backend team, or the referenced-but-not-supplied external doc "Cognos_設計書_【別紙】NODE連携資料.xlsx" would need to be located and checked.',
          confidence: 'confirmed (the gap) / unknown (the correct payload shape)',
          evidence: 'R21 変更履歴 v1.2 vs. 02_5.レポート設計（パラメータチェック・NODEjs連携）— zero delete-related content',
        },
        {
          text:
            'A field-naming mismatch exists between the UI label and the underlying DB/API contract: the screen labels this field 症状 ("Symptoms") but the Node.js payload key and the underlying column are 処置 ("Treatment/procedure") — confirmed via R21\'s own remark that the column was expanded to varchar(800) under the 処置 name. Max length is 800 characters (with line breaks preserved via a token substitution), separate from 病名 (diagnosis name, max 50 characters) and サイン (staff sign-off, max 50 characters).',
          confidence: 'confirmed',
          evidence: 'R21 02_1 remarks + 02_5 bindingParams payload keys',
        },
      ],
      fieldRules: [
        {
          field: 'Category/classification dropdown (分類)',
          rule: 'Sourced from master table 064_TBL_病名分類 in both R20 (list filter + display column) and R21 (registration/edit input) — the actual code/label values are not in either workbook and must come from the master table itself, which was not supplied.',
          confidence: 'confirmed structure / unknown values',
          evidence: 'R20 P04/R06; R21 I07',
        },
      ],
      dropdownRules: [],
      importExportRules: [
        {
          text:
            'R21\'s Update screen has a Delete checkbox (v1.2, 2024/05/10) with no corresponding Node.js payload specification for how a delete request differs from a normal save — see screenBehavior above for full detail. This was previously flagged as a suspected gap before R21 itself was available; it is now a CONFIRMED gap having read the actual document.',
          confidence: 'confirmed',
          evidence: 'R21 変更履歴 v1.2 vs. 02_5 Node.js integration sheet',
        },
      ],
      validationRules: [
        { field: '病名 (diagnosis name)', rule: 'Max 50 characters. Error message (verbatim): "ここに入力できる文字数は、50文字までです。"', confidence: 'confirmed', evidence: 'R21 02_4/02_5' },
        { field: 'サイン (staff sign-off)', rule: 'Max 50 characters, same generic message as 病名.', confidence: 'confirmed', evidence: 'R21 02_4/02_5' },
        { field: '症状/処置 (symptom/treatment)', rule: 'Max 800 characters, line breaks preserved. Error message: "ここに入力できる文字数は、800文字までです。"', confidence: 'confirmed', evidence: 'R21 02_4/02_5' },
        { field: '学籍番号 (student ID, Registration screen)', rule: 'Not formally required by the field table, but functionally required — entering a student ID absent from 002_学籍番号管理MST and pressing Update shows a red inline error: "※無効な学籍番号です※".', confidence: 'confirmed', evidence: 'R21 02_3, R13' },
      ],
      errorConfirmationRules: [
        { trigger: 'Confirmation screen, no errors found', message: '以下の内容で追加します。よろしいですか？ ("The following will be added. Are you sure?")', confidence: 'confirmed', evidence: 'R21 02_4, H01' },
        { trigger: 'Confirmation screen, one or more field errors', message: '入力内容に誤りがあります。エラーメッセージを確認してください。 (shown in red)', confidence: 'confirmed', evidence: 'R21 02_4, H02' },
        { trigger: 'Confirmation screen, zero parameters entered at all', message: '更新情報が入力されていません。', confidence: 'confirmed', evidence: 'R21 02_4, H03' },
      ],
      relatedData: [
        { table: '064_T_利用情報', note: 'Core transaction table for clinic visits — 日付, 時間, 病名分類, 病名, 処置 (labeled 症状 in the UI), サイン, AutoNo', confidence: 'confirmed' },
        { table: '064_TBL_病名分類', note: 'Diagnosis classification master — referenced repeatedly, actual code/label values never supplied', confidence: 'confirmed structure / unknown values' },
        { table: '002_学籍番号管理MST / 002_学籍基本情報MST', note: 'Student ID + basic-info masters — resolve display ID to internal DB学籍番号/DB学生分類CD pair (v1.3 rule) and to kanji name concatenation', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'What is the correct Node.js request shape for a delete (same endpoint plus a flag, or a different endpoint/verb entirely)? R21\'s own Node.js integration sheet was never updated for this. The document references an external "Cognos_設計書_【別紙】NODE連携資料.xlsx" that might resolve this and was not supplied.', evidence: 'R21 変更履歴 v1.2 vs. 02_5' },
        { priority: 'important', text: 'Should the UI-facing label "症状" (Symptoms) be renamed to match its actual DB/API column name "処置" (Treatment), or is the label intentionally different from the underlying field name?', evidence: 'R21 02_1 remarks + 02_5 payload key mismatch' },
        { priority: 'clarification', text: 'What are the real code/label values behind the 病名分類 (diagnosis classification) master table? Only the table name is known.', evidence: 'R20 P04/R06; R21 I07 — 064_TBL_病名分類 not supplied' },
      ],
    },
    {
      key: 'clinic-diaries',
      label: 'Clinic Diaries (日誌一覧)',
      cognosDoc: 'R16 (日誌一覧, List) — the New Registration/Update screens are still undocumented drill-through targets only',
      screenBehavior: [
        {
          text:
            'The real list screen has only 2 filters — fiscal year (年度, dropdown, April 1 cutover) and year-month (年月, YYYYMM free-text, numeric only) — notably simpler than a richer filter set one might expect (no weather field, no attendee-count filter, no free-text notes search exists anywhere in the source). Per the decision made rebuilding this screen, the list/filter surface has been trimmed to match this exactly.',
          confidence: 'confirmed',
          evidence: 'R16 02.プロンプト設計, P01-P02',
        },
        {
          text:
            'Row granularity is ONE ROW PER DAY (not per visit) — each day has a single diary entry with a person-in-charge (担当) and 2 aggregate patient-count totals. The live (non-deleted) column set is exactly 5: 日付, 担当, 学生患者数, 教職員患者数, 証明書発行数. Three additional fields that appear in the design table (work-hours start/end, and a "accidents during PE class" count) are explicitly marked 項目削除 (deleted) in the source and must NOT be rendered as columns.',
          confidence: 'confirmed',
          evidence: 'R16 03.レポート設計, R01-R08 — R03/R04/R08 marked 項目削除',
        },
        {
          text:
            'The two aggregate counts are pure same-table sums, not joins to any other record: 学生患者数 (student patient count) sums 15 named disease/consultation-category columns on 064_T_日誌 (internal medicine, surgical, ophthalmology, ENT, dermatology, gynecology, dental, urology, health consultation, mental health, health guidance, school-doctor consultation, health examination, BP/urinalysis/measurement, other); 教職員患者数 (faculty/staff patient count) is the identical 15-category sum with a 教職員 prefix instead of 学生. This 15-category structure matches what the existing entry-form UI already implements (CATEGORIES_ROW1/ROW2) — confirming that detailed entry grid, even though R16 itself only documents the LIST screen\'s columns, not the registration form\'s fields.',
          confidence: 'confirmed (aggregation formula) / inferred (that it validates the existing entry-form categories)',
          evidence: 'R16 別紙 appendix, columns D/I (15-item sum formulas)',
        },
        {
          text:
            'The appendix\'s underlying table-schema fragment (別紙, column R) lists additional disease-category columns — respiratory, gastrointestinal, circulatory, and body-measurement — for both student and staff populations that exist in the schema but are NOT included in either aggregate sum formula. This is a genuine inconsistency between the schema and the aggregation spec, not something this document resolves.',
          confidence: 'confirmed (the inconsistency exists) / unknown (whether it is intentional)',
          evidence: 'R16 別紙, column R vs. columns D/I',
        },
        {
          text:
            'CONFIRMED: no relationship of any kind exists between Diary (日誌) records and Treatment Report (治療報告書) records. Exhaustive text search of R16 for "治療報告書" returned zero matches, and the Diary table (064_T_日誌, a per-day aggregate tally table) is structurally incompatible with the Treatment Report table (064_T_治療報告書, a per-incident record table with date/time/AutoNo/student ID/diagnosis) — there is no plausible join key between an aggregate-count table and a per-incident table. The "Diary <-> Treatment Report table dependency" note in the master screen list is very likely a spurious/copy-paste artifact, now confirmed from both sides (R16 here, and R18 independently below).',
          confidence: 'confirmed',
          evidence: 'R16 full-text search (zero hits); R16 別紙 schema vs. R18 064_T_治療報告書 schema — structurally incompatible',
        },
        {
          text:
            'The two registration/edit target screens ("日誌（新規登録）" and "日誌（更新）") are each named only as drill-through destinations (the Add button and a row-click respectively), with the Update variant passing AutoNo + 日付 as parameters. Neither screen has any field-level design content anywhere in R16 — this remains a confirmed documentation gap, not newly resolved by this pass.',
          confidence: 'confirmed',
          evidence: 'R16 02/03 ドリルスルー定義 tables — destination named, zero field detail',
        },
      ],
      fieldRules: [],
      dropdownRules: [],
      importExportRules: [],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '064_T_日誌', note: 'Per-day diary/tally table — 30 numeric category-count columns (15 student + 15 staff) plus 担当/証明書発行数; some schema columns (respiratory/GI/circulatory/body-measurement per population) are not included in the documented aggregate sums', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'Please supply design documents for the Diary New Registration and Update screens, or approve ground-up requirements gathering for them.', evidence: 'R16 names these only as undocumented drill-through targets' },
        { priority: 'clarification', text: 'Are the respiratory/GI/circulatory/body-measurement category columns (present in the table schema fragment but absent from the aggregate-sum formulas) intentionally excluded from the patient-count totals, or is this a spec/schema inconsistency?', evidence: 'R16 別紙, column R vs. columns D/I' },
      ],
    },
    {
      key: 'clinic-injuries',
      label: 'Treatment Reports (治療報告書一覧) — renamed from "Clinic Injuries" to match actual scope',
      cognosDoc: 'R18 (治療報告書一覧, List) — the New Registration/Edit screens are still undocumented drill-through targets only',
      screenBehavior: [
        {
          text:
            'R18\'s own sample data (visible in an embedded, non-anonymized screenshot) confirms this screen covers GENERAL ILLNESS as well as injury — diagnoses in the live sample include epilepsy, suspected vasovagal reflex, acute alcohol poisoning, cerebral hemorrhage, bruising, spontaneous pneumothorax, suspected duodenal ulcer, and lower back pain. The screen\'s own Japanese title is "【健康管理センター】治療報告書一覧" ("[Health Management Center] Treatment Report List"), not an injury-specific name. Per the decision made rebuilding this screen, the page has been renamed from "Clinic Injuries" to "Treatment Reports" to match this real scope, while keeping the existing print-preview feature (not contradicted by the source, just not confirmed by it either — R18\'s documented default output format is HTML, not PDF).',
          confidence: 'confirmed',
          evidence: 'R18 embedded screenshot sample data; 01.レポート概要 report title and default output format',
        },
        {
          text:
            'There is exactly ONE filter field on the list screen: 年度 (fiscal year, free-text numeric box, April 1 cutover), not a richer filter set. The result grid has 6 live columns (occurrence date/time — primary sort, descending; student ID; name; department; grade), plus a 7th field (区分/classification) that is explicitly marked deleted in the source and must not be rendered.',
          confidence: 'confirmed',
          evidence: 'R18 02.プロンプト設計 P01; 03.レポート設計 R01-R07 (R04 marked 削除)',
        },
        {
          text:
            'Record grain is per-incident (one row per treatment/incident occurrence, keyed by date/time + an AutoNo identifier), not per-student and not an aggregate — confirmed by the drill-through-to-edit parameters (PRM_発生日時, PRM_発生時間, PRM_AutoNo). There is no visitId-style join to the Clinic Visits table (064_T_利用情報) documented anywhere — Treatment Report appears to be its own atomic record, not a child of a Clinic Visit record.',
          confidence: 'confirmed',
          evidence: 'R18 03.レポート設計, drill-through D01 parameters',
        },
        {
          text:
            'CONFIRMED (independently corroborating R16\'s own finding): no relationship of any kind exists between Treatment Report and Diary records. Exhaustive text search of R18 for "日誌" returned zero matches. The "Diary <-> Treatment Report table dependency" note in the master screen list has no supporting evidence from either side of the claimed relationship.',
          confidence: 'confirmed',
          evidence: 'R18 full-text search (zero hits)',
        },
        {
          text:
            'The most recent revision (v1.1, 2024/11/08, ticket H-C-00185) added a required (必須) join filter resolving department name by the student\'s admission date against the department master\'s validity date range (`[入学年月日] >= [学科開始日] and [入学年月日] <= [学科終了日]`, joining 002_入学資格状況MST against 001_TBL_学科) — this is the SAME rule already flagged as a known gap in the current ClinicInjuries.jsx implementation (its mapDeptCode() comment already correctly describes the missing admissionDate field and missing department-name-versions table). R18 now CONFIRMS that gap is real and the existing code comment is accurate, not speculative.',
          confidence: 'confirmed',
          evidence: 'R18 変更履歴 v1.1 (H-C-00185); 03.レポート設計 filter table, required join',
        },
      ],
      fieldRules: [
        {
          field: 'Department name shown on the Treatment Report screen',
          rule: 'Must be resolved by joining the student\'s admission date against the department master\'s effective validity-date range, not by looking up the student\'s current department code against a single always-current name — confirmed via ticket H-C-00185 (2024-11-08), the same rule documented for the shared Health Ledger header.',
          confidence: 'confirmed',
          evidence: 'R18 変更履歴 v1.1; H-C-00185',
        },
      ],
      dropdownRules: [],
      importExportRules: [],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '064_T_治療報告書', note: 'Per-incident treatment/illness record — 発生日, 発生時間, 病名, AutoNo; a 区分/classification column was designed but later deleted', confidence: 'confirmed' },
        { table: '002_入学資格状況MST / 001_TBL_学科', note: 'Admission-status master (admission date) joined against department master\'s validity-date range (学科開始日/学科終了日) to resolve era-correct department name', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'Please supply design documents for the Treatment Report New Registration and Edit screens, or approve ground-up requirements gathering for them.', evidence: 'R18 names these only as undocumented drill-through targets ("治療報告書（登録）"/「治療報告書（編集）」)' },
        { priority: 'important', text: 'Is a real department-name-versions-by-date master table available anywhere in the broader NITAS documentation set? The mock data model currently has neither a student admission-date field nor a department-name-history table, so this confirmed rule cannot be implemented faithfully yet.', evidence: 'R18 v1.1 required filter; mockData.js student/department shape' },
      ],
    },
  ],
};

export default healthManagement;
