// Business rules for Module 2: Learning Support / Academic Support Center (学修支援).
// Source: R24_Cognos_設計書_学修支援対応票.xlsx, R25_Cognos_設計書_学修支援対応票検索.xlsx,
// R26_Cognos_設計書_【学修支援】受付票一覧.xlsx, R27_Cognos_設計書_【学修支援】受付票（登録、編集画面）.xlsx,
// R28_Cognos_設計書_【学修支援】受付票_集計.xlsx, Node_設計書_学修支援対応票.xlsx,
// Node_設計書_学修支援センター受付票.xlsx, and the rebuilt
// nitas-app/src/pages/AcademicSupport/*.jsx screens (this pass).
//
// REBUILT (this pass): the previous single LearningSupport.jsx mock only ever
// implemented an R24-style flow (search -> student profile -> free-text
// counseling notes). Full reading of all 7 source workbooks confirmed R24/R25
// and R26/R27/R28 are two structurally separate Cognos flows that never
// cross-reference each other's tables. Both are now built as coexisting,
// independent flows across 5 screens/routes — this resolves the previous
// "unknown: are R24 and R27 independent or does one supersede the other"
// open question below: they are independent, and both now exist in the app.

const learningSupport = {
  key: 'learning-support',
  label: 'Learning Support',
  labelJp: '学修支援',
  sourceReport:
    'R24/R25/R26/R27/R28 Cognos design workbooks + Node_設計書_学修支援対応票.xlsx + Node_設計書_学修支援センター受付票.xlsx',
  screens: [
    {
      key: 'consultation-search',
      label: 'Consultation Search (ConsultationSearch.jsx)',
      cognosDoc: 'R25 (学修支援対応票検索)',
      screenBehavior: [
        {
          text:
            'R25 is the search/roster screen for R24 (the Consultation Card) — it searches the student roster itself, not the reception-slip log. 7 optional filters (student ID, department, grade, last/first name kana, 2 checkboxes) plus a results grid; clicking a student\'s kanji name drills through to R24 (D1) carrying PRM_学籍番号 + PRM_学生分類CD.',
          confidence: 'confirmed',
          evidence: 'R25 §1 (レポート概要), P01-P07, R01-R07, D1',
        },
        {
          text:
            'The 在籍者以外 (Non-Enrolled) checkbox defaults unchecked, meaning the default search is enrolled-students-only; checking it does NOT add a filter on top of enrolled-only, it flips to showing non-enrolled students instead. Similarly, 対応歴有り (Has-History) defaults unchecked (no filter on history); checking it filters to students with at least one R24 counseling-history row.',
          confidence: 'confirmed',
          evidence: 'R25 P06/P07 default values and filter logic',
        },
        {
          text:
            'The results grid\'s 対応日 (Last Contact) column is documented as the MAX of 対応日付 across a student\'s counseling-history rows, not a list of all dates — implemented here by reading the first row of the already newest-first-sorted history array.',
          confidence: 'confirmed',
          evidence: 'R25 R07 column formula',
        },
      ],
      fieldRules: [],
      dropdownRules: [],
      importExportRules: [],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: 'm_008_student (学生基本情報, read-only from this screen)', note: 'Same student roster table used throughout Student Information', confidence: 'confirmed' },
        { table: 't_008_student_counselhist (008_学生相談履歴, read-only from this screen)', note: 'Read only to compute Has-History filter and Last-Contact column', confidence: 'confirmed' },
      ],
      openQuestions: [],
    },
    {
      key: 'consultation-card',
      label: 'Consultation Card (ConsultationCard.jsx)',
      cognosDoc: 'R24 (学修支援対応票)',
      screenBehavior: [
        {
          text:
            'R24 is reached only via R25\'s drillthrough (D1), never browsed to directly — this mock enforces that by making /learning-support/card/:studentId a route with no sidebar entry and redirecting back to the search screen with an error if the student ID is not found.',
          confidence: 'confirmed',
          evidence: 'R25 D1; ConsultationCard.jsx load() redirect-on-not-found',
        },
        {
          text:
            'R24\'s large student-profile display (address, guarantor, family, high-school activity) exists purely so Learning Support Center staff have context while writing a counseling note or updating academic-performance fields — it is not itself part of the "Learning Support" business function, and is borrowed from the same profile-display pattern as the Student Information module\'s student card.',
          confidence: 'confirmed',
          evidence: 'R24 field inventory: R01-R179 mirror the student-profile field list; only R180-R184 + I01-I03 are the true counseling-log/performance fields',
        },
        {
          text:
            'R24 is backed by two structurally different, non-overlapping data flows on the same screen: (1) 学修状況 (academic performance: 春/秋 credits + GPA, placement result, remarks) is one row per student, saved via an update-or-insert endpoint; (2) 対応歴 (counseling history) is a free-text, append-only log with one row per counseling session, saved via a create endpoint. Neither flow reads or writes the other\'s table.',
          confidence: 'confirmed',
          evidence: 'Node_設計書_学修支援対応票.xlsx 01-1 (counselingbasic/iu) vs. 01-2/01-3 (counselinghistory/i, /u)',
        },
        {
          text:
            'The academic-performance save uses an "update internally; if 0 rows affected, insert" pattern (not a separate create/update branch in the UI) — the Node endpoint /lsc/counselingbasic/iu documents this explicitly. This mock\'s saveAcademicPerformance() mirrors that: it always looks up the existing row by student ID and overwrites it, seeding one row per student on first save.',
          confidence: 'confirmed',
          evidence: 'Node_設計書_学修支援対応票.xlsx 01-1: "※内部的には更新を実施し、結果が0行の場合は、登録を実施する。"',
        },
      ],
      fieldRules: [
        {
          field: 'Handler / 担当者',
          rule:
            'Functionally mandatory for saving a counseling note, despite being labeled "optional" (オプション) in the UI-field spec table — the backend validation formula (CHK_担当者入力) flags an empty value as an error. Implemented here as a required Select. The field is a hardcoded 8-name list embedded directly in the Cognos report (岩﨑/沖/大島/佐藤/廣瀬/浅野/田村/山田, exported as R24_HANDLER_MASTER), not sourced from the real 32-row responder master table (008_TBL_対応者) that R27 uses.',
          confidence: 'confirmed',
          evidence: 'R24 I02, 02_6 CHK_担当者入力 formula',
        },
        {
          field: 'Counseling note content / 対応内容',
          rule:
            'Character limit is stated THREE different, contradictory ways across the same document: 2,400 characters (UI field spec, I03), 208 characters (backend validation formula CHK_対応内容入力), 7,200 characters (actual PostgreSQL column width per the Node DB-mapping sheet). No single authoritative limit can be derived from the document as written. This mock enforces 2,400 as the most conservative usable choice (matching the visible UI spec) pending client clarification — NOT resolved.',
          confidence: 'unknown',
          evidence: 'R24 I03 vs. 02_6 CHK_対応内容入力 formula vs. Node_設計書_学修支援対応票.xlsx 02.DBマッピング column width',
        },
        {
          field: 'Spring/Fall Credits (春取得単位/秋取得単位)',
          rule: 'Integer, up to 3 digits (999 max), per the Node request-body schema.',
          confidence: 'confirmed',
          evidence: 'Node_設計書_学修支援対応票.xlsx 01-1: "3桁以内の整数"',
        },
        {
          field: 'Spring/Fall GPA (春GPA/秋GPA)',
          rule: 'Numeric, 1 integer digit + up to 3 decimal digits (i.e. max 9.999).',
          confidence: 'confirmed',
          evidence: 'Node_設計書_学修支援対応票.xlsx 01-1: "整数1桁、小数3桁までの数値"',
        },
        {
          field: 'Placement Result (プレースメント結果) / Remarks (備考)',
          rule: 'Free text, max 258 characters and 208 characters respectively.',
          confidence: 'confirmed',
          evidence: 'Node_設計書_学修支援対応票.xlsx 01-1 field lengths',
        },
      ],
      dropdownRules: [
        {
          field: 'Handler (担当者)',
          source: 'Hardcoded 8-name list embedded in the Cognos report definition (NOT the real 008_TBL_対応者 master table R27 uses, which has 32 rows)',
          rule: 'A low-risk, high-value improvement candidate for a future pass: migrate this dropdown to read from the real 32-row responder master table instead of a list requiring a design-doc edit every time staff changes. Confirm with the client before treating as an intended change — kept as the documented hardcoded list in this rebuild.',
          confidence: 'inferred',
          evidence: 'R24 change history shows names added by hand over time',
        },
      ],
      importExportRules: [],
      validationRules: [
        {
          field: 'Save routing (登録先)',
          rule:
            'The confirmation screen (02_4/02_5) is shared by both save flows and branches on an internal "登録先" variable (1 = academic-performance fields shown/saved, 2 = counseling-history fields shown/saved). The exact UI action that sets this variable is not cleanly documented as a single button; this mock instead gives each flow its own always-visible Save button (Academic Performance section vs. Counseling History section), which is simpler and unambiguous but is a deliberate simplification of the shared-confirmation-screen design.',
          confidence: 'inferred',
          evidence: 'R24 02_4/02_5, variable V02 (登録先)',
        },
      ],
      errorConfirmationRules: [
        {
          trigger: 'Save academic performance',
          message: 'Confirm dialog ("Save the entered academic-performance information?") before calling mockDb.saveAcademicPerformance.',
          confidence: 'confirmed',
          evidence: 'R24 02_4/02_5 confirmation screen for 登録先=1',
        },
        {
          trigger: 'Add counseling note',
          message: 'Confirm dialog ("Register this counseling note?") before calling mockDb.saveCounselingHistory; handler required, notes max 2,400 chars enforced client-side first.',
          confidence: 'confirmed',
          evidence: 'R24 02_4/02_5 confirmation screen for 登録先=2, CHK_担当者入力, CHK_対応内容入力',
        },
      ],
      relatedData: [
        { table: '008_学生相談履歴 (t_008_student_counselhist)', note: '対応日付/対応内容/担当者 — free-text counseling log, insert-only, AutoNo PK generated by a DB sequence', confidence: 'confirmed' },
        { table: '008_学生相談基本情報 (m_008_student_consel_basic)', note: '春取得単位/春GPA/秋取得単位/秋GPA/プレースメント結果/備考 — one row per student, update-or-insert', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'important', text: 'What is the actual, single authoritative character limit for 対応内容 (counseling note content)? The source document states 2,400 / 208 / 7,200 in three different places.', evidence: 'R24 I03 vs. CHK_対応内容入力 vs. PostgreSQL column width' },
        { priority: 'clarification', text: 'Should the Handler dropdown be migrated to read from the real 32-row 008_TBL_対応者 master table instead of the hardcoded 8-name list?', evidence: 'R24 change history; R27 already uses the real master table for its equivalent Responder field' },
      ],
    },
    {
      key: 'reception-slip-list',
      label: 'Reception Slip List (ReceptionSlipList.jsx)',
      cognosDoc: 'R26 (【学修支援】受付票一覧)',
      screenBehavior: [
        {
          text:
            'R26 is the list/search screen for R27\'s structured reception-slip data — genuinely separate from R24/R25\'s student-roster search. Fiscal year (年度) is the only required filter; ~14 further optional filters (date range, department, grade, task/item, responder, name/ID with a partial/starts/ends match-type selector) narrow the results.',
          confidence: 'confirmed',
          evidence: 'R26 §1 (レポート概要): "学修支援センターへの相談受付票を一覧表示する。受付票の登録、更新画面へ遷移することができる。"; P01-P15',
        },
        {
          text:
            'The Excel-export layout documented in R26\'s 04.EXCEL設計 sheet has MORE columns than the on-screen results grid (adds 曜日/終了時間/出身校名/SA対応者/特記事項/ファイル作成要, 16 columns total vs. 9 on screen) — a real Excel generator matching that exact 16-column layout was NOT built in this pass; the Excel Export button is a mock stand-in (message only), unlike the Student Information module\'s StudentDownload.jsx, which does generate real .xlsx files.',
          confidence: 'confirmed',
          evidence: 'R26 04.EXCEL設計 sheet, 16 columns vs. R01-R09 on-screen columns',
        },
        {
          text:
            '3 header actions drill through to the other 3 screens in this module: Bulk Print (B01) opens R27\'s New Registration variant (D02), Excel Export (B02) is this screen\'s own Excel output (D03), and Aggregation (B03) drills to R28 (D04) carrying PRM_年度.',
          confidence: 'confirmed',
          evidence: 'R26 B01/B02/B03, D02/D03/D04',
        },
      ],
      fieldRules: [
        {
          field: 'Fiscal Year (年度)',
          rule: 'Required, 4-digit integer text. Defaults to the current Japanese fiscal year (April-start) rather than the calendar year.',
          confidence: 'confirmed',
          evidence: 'R26 P01 (必須); Node_設計書_学修支援センター受付票.xlsx 年度 "4桁以内の整数"',
        },
      ],
      dropdownRules: [
        {
          field: 'Task (用件) / Item (項目)',
          source: '008_TBL_用件項目 (composite-key master table, exported as TASK_ITEM_MASTER)',
          rule: 'Cascading pair — selecting a Task filters which Items are offered (getItemsForTask()). Row data (5 tasks, mixed item counts per task) is an [ASSUMPTION] placeholder: the real master-table contents were not supplied in the design workbook, only the cascading structure and column layout are confirmed.',
          confidence: 'assumption',
          evidence: 'R26 P07/P08 dropdown source query; TASK_ITEM_MASTER structure confirmed by R27 02_1/02_4, row data not supplied',
        },
        {
          field: 'Responder (対応者)',
          source: '008_TBL_対応者 (32 rows in the real system, exported here as a 9-row RESPONDER_MASTER)',
          rule: 'Row data is an [ASSUMPTION] placeholder — only the existence of "SA" as a real selectable row (order 9) is confirmed by the source documents; the other 8 rows here are invented placeholder names, not the real 32-row list.',
          confidence: 'assumption',
          evidence: 'R27 02_4 confirms 32 rows including "SA"; real row contents not supplied in any workbook',
        },
      ],
      importExportRules: [
        {
          text:
            'Excel Export (B02/D03) is documented as producing a 16-column file distinct from the 9-column on-screen grid. This mock\'s Excel Export button shows a success message only — it does not generate a real file. Flagged as an open scope item rather than silently narrowed to the on-screen columns.',
          confidence: 'confirmed',
          evidence: 'R26 04.EXCEL設計 sheet',
        },
      ],
      validationRules: [],
      errorConfirmationRules: [
        { trigger: 'Bulk Print', message: 'Confirm dialog ("Print all reception slips in the current search result?") before routing to the print stand-in.', confidence: 'confirmed', evidence: 'R26 B01' },
      ],
      relatedData: [
        { table: '008_学修支援受付票 (t_008_learning_support_reception)', note: '16 columns, composite PK = 年度 + 受付日 + 開始時間 + 学生分類CD + 学籍番号; read here for search results', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'important', text: 'Should the Excel Export button generate a real 16-column .xlsx file matching R26\'s 04.EXCEL設計 layout (as StudentDownload.jsx does for Student Information), rather than a mock success message?', evidence: 'R26 04.EXCEL設計 sheet not yet implemented as a real export' },
        { priority: 'clarification', text: 'What are the real row contents of 008_TBL_対応者 (32 rows) and 008_TBL_用件項目? Only structure/cascading behavior is confirmed; this mock uses placeholder row data.', evidence: 'RESPONDER_MASTER / TASK_ITEM_MASTER in mockData.js are marked [ASSUMED]' },
      ],
    },
    {
      key: 'reception-slip-form',
      label: 'Reception Slip Register / Edit (ReceptionSlipForm.jsx)',
      cognosDoc: 'R27 (【学修支援】受付票（登録、編集画面）)',
      screenBehavior: [
        {
          text:
            'R27 is a SINGLE Cognos report with two entry variants (02_1 Update, 02_2 New Registration) sharing one field layout, funneling into one shared confirmation page (02_3) before an actual Node.js save — not two independent screens. This mock reflects that with one component handling both cases via the :id route param (id === "new" for New Registration).',
          confidence: 'confirmed',
          evidence: 'R27 §1 (レポート概要), 02_1/02_2/02_3',
        },
        {
          text:
            'New Registration requires a student-lookup step (student ID search) before the reception-detail fields become relevant. A documented precondition variable ("表示学籍番号選択": 0/1/2) gates whether the Register button and/or an error message ("存在する学籍番号を入力してください。") show. This mock implements the same gating via foundStudent/studentNotFound state, showing the detail form only once a student is found (or always, when editing an existing slip).',
          confidence: 'confirmed',
          evidence: 'R27 02_2, P01 (学籍番号 lookup), variable "表示学籍番号選択"',
        },
        {
          text:
            'The documented CHK_終了時間 (end-time check) formula is a confirmed copy-paste artifact: it actually validates an unrelated, non-existent "symptom" parameter (PRM_症状) that has no bearing on this report — a genuine no-op in the source system. This mock deliberately does NOT reproduce that broken formula; it implements the obviously-intended end-after-start-time validation instead, with a code comment citing this exact deviation.',
          confidence: 'confirmed',
          evidence: 'R27 02_4 CHK_終了時間 formula body references PRM_症状; ReceptionSlipForm.jsx handleSave() comment',
        },
        {
          text:
            'Time fields are entered as 4 separate dropdowns (開始時間_時/開始時間_分/終了時間_時/終了時間_分), each a fixed list (hours 00-23, minutes 00-59), not free-text or a single time picker.',
          confidence: 'confirmed',
          evidence: 'R27 02_1 I09-I12',
        },
      ],
      fieldRules: [
        {
          field: 'Reception Date (受付日)',
          rule: 'Required — part of the record\'s composite primary key, making "optional" operationally implausible regardless of how the input-spec table labels it. Both mockup screenshots show a required-field asterisk. Implemented as required.',
          confidence: 'inferred',
          evidence: 'R27 input-spec table vs. mockup screenshots showing a required asterisk; composite PK includes 受付日',
        },
        {
          field: 'Start Time (開始時間_時/開始時間_分)',
          rule: 'Required — also part of the composite primary key (開始時間 is a keyParam on the update endpoint).',
          confidence: 'confirmed',
          evidence: 'Node_設計書_学修支援センター受付票.xlsx keyParams (年度/受付日/開始時間/学生分類CD/学籍番号)',
        },
        {
          field: 'End Time (終了時間_時/終了時間_分)',
          rule:
            'The end-hour sub-field is the true gate for the whole end-time pair: if end-hour has no input, end-minute is not required either. If end-hour IS entered, end-minute becomes required (enforced in handleSave, not via a declarative form rule, since it is a cross-field condition). When both are entered, end time must be later than start time (see screenBehavior on the broken source formula).',
          confidence: 'confirmed',
          evidence: 'R27 02_1 field notes; explicit end-time-gating rule',
        },
        {
          field: 'SA Responder (SA対応者)',
          rule: 'Only enterable when Responder = "SA" — free text, max 20 characters, for naming the specific student-assistant since "SA" alone is a generic role marker. Disabled/cleared in the UI when Responder is not SA.',
          confidence: 'confirmed',
          evidence: 'R27 field notes for I09/I14; Node_設計書_学修支援センター受付票.xlsx SA対応者 "20文字以内"',
        },
        {
          field: 'Special Notes (特記事項)',
          rule: 'Free text, max 400 characters.',
          confidence: 'confirmed',
          evidence: 'Node_設計書_学修支援センター受付票.xlsx 特記事項 "400文字以内"',
        },
        {
          field: 'File Required (ファイル作成要否)',
          rule: 'Fixed 2-value list: 要 (Required) / 否 (Not Required). Defaults to 否 on new records — no documented default in the source, chosen as the more common/expected case.',
          confidence: 'assumption',
          evidence: 'R27 field notes (fixed list); default value not specified in source',
        },
        {
          field: 'Task (用件CD) / Item (項目CD)',
          rule: 'Cascading pair, same TASK_ITEM_MASTER source as R26\'s filter (see reception-slip-list dropdownRules — row data is an [ASSUMPTION] placeholder).',
          confidence: 'confirmed',
          evidence: 'R27 02_1/02_4 dropdown source',
        },
      ],
      dropdownRules: [
        {
          field: 'Responder (対応者)',
          source: '008_TBL_対応者 (32 rows, includes "SA" as a real row)',
          rule: 'Genuinely DB-driven per the source design (unlike R24\'s hardcoded Handler list). Row data is an [ASSUMPTION] placeholder in this mock (see reception-slip-list dropdownRules).',
          confidence: 'confirmed',
          evidence: 'R27 dropdown source query "P_対応者"',
        },
      ],
      importExportRules: [],
      validationRules: [
        {
          field: 'Duplicate check (重複チェック)',
          rule: 'On save, the combination of fiscal year + reception date + start hour + start minute + student class + student ID must not already exist as a different record (CHK_重複, update-only in the source, but this mock applies the same check on create too since a duplicate composite key is invalid either way). Implemented as isReceptionSlipDuplicate() in mockData.js, excluding the record\'s own ID when editing.',
          confidence: 'confirmed',
          evidence: 'R27 02_4 CHK_重複 formula; error message "登録済みデータと重複しています。"',
        },
        {
          field: 'Delete checkbox, Update variant',
          rule:
            'The source document\'s wording is genuinely ambiguous: "checking Delete is silently voided if the submission also contains input in any of the record\'s other editable fields." Since those fields are normally pre-populated with the existing saved values on Update, it is unclear whether "input present" means "any non-blank value" (which would make delete nearly unusable) or "actively changed by the user." This mock does NOT reproduce that ambiguous behavior — it implements a straightforward, unambiguous rule instead: an explicit Delete action (confirm dialog + Popconfirm) always deletes, independent of the other fields\' values. Documented here as a deliberate deviation, not a silent resolution.',
          confidence: 'unknown',
          evidence: 'R27 §6 annotation (R15/Delete checkbox); ReceptionSlipForm.jsx handleDelete() comment',
        },
      ],
      errorConfirmationRules: [
        {
          trigger: 'Save (Register or Update)',
          message: 'Both variants funnel into a shared "Input Confirmation" step ("The following content will be added/updated. Is that OK?") before the actual save; this mock uses the shared confirmSave() dialog for both. Save routes to /lsc/lscReceptionSlip/i (create) or /lsc/lscReceptionSlip/ud (update) per the Node design.',
          confidence: 'confirmed',
          evidence: 'R27 02_3, 02_4 URL routing; Node_設計書_学修支援センター受付票.xlsx 01-1/01-3',
        },
        {
          trigger: 'Delete',
          message: 'Confirm dialog ("Delete this reception slip? This action cannot be undone.") before calling mockDb.deleteReceptionSlip.',
          confidence: 'confirmed',
          evidence: 'ReceptionSlipForm.jsx handleDelete()',
        },
      ],
      relatedData: [
        { table: '008_学修支援受付票 (t_008_learning_support_reception)', note: 'Full create/update/delete target; composite PK = 年度+受付日+開始時間+学生分類CD+学籍番号', confidence: 'confirmed' },
        { table: '008_TBL_対応者 (t_008_responder)', note: '32-row responder master, includes "SA"', confidence: 'confirmed' },
        { table: '008_TBL_用件項目 (t_008_task_item)', note: 'Composite-key master jointly encoding the Task and Item cascading lists', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'What is the correct interpretation of the Delete-checkbox voiding rule on the Update variant? This mock implements "delete always deletes" instead of the ambiguous documented behavior.', evidence: 'R27 §6, row 69 (R15) annotation' },
        { priority: 'important', text: 'What is the actual, intended validation formula for end-time-after-start-time? The documented CHK_終了時間 formula is a copy-paste artifact from an unrelated report and is a no-op; this mock implements the obviously-intended check instead.', evidence: 'R27 02_4 CHK_終了時間 formula references PRM_症状' },
        { priority: 'clarification', text: 'Is File Required (ファイル作成要否) truly defaulted to 否 on new records? No default is specified in the source.', evidence: 'R27 field notes list a fixed 2-value list with no documented default' },
      ],
    },
    {
      key: 'reception-slip-summary',
      label: 'Reception Slip Aggregation (ReceptionSlipSummary.jsx)',
      cognosDoc: 'R28 (【学修支援】受付票_集計)',
      screenBehavior: [
        {
          text:
            'R28 has no independent input/prompt screen ("プロンプトなし（受付票一覧から遷移）") — it is reached only via R26\'s Aggregation button (D04), carrying PRM_年度. This mock enforces the same access pattern: /learning-support/summary has no sidebar entry, and reads the fiscal year from a ?fy= query param (falling back to the current fiscal year if absent, since a user could still type the URL directly).',
          confidence: 'confirmed',
          evidence: 'R28 §1 (レポート概要): "プロンプトなし（受付票一覧から遷移）"; D04',
        },
        {
          text:
            'The documented default output format is Excel, producing 3 pivot tables in one export: (1) Task/Item x 12 fiscal-year months (April-March order) visit tally, all task/item combinations shown regardless of visitor count (zero-filled, not omitted), (2) visits by grade, (3) visits by department. This mock renders the same 3 tables on screen with an Excel-export button as a mock stand-in (same scope caveat as R26\'s Excel Export — no real file is generated).',
          confidence: 'confirmed',
          evidence: 'R28 §1 (default output = Excel), 03_1 sheet C01-C17',
        },
        {
          text:
            'The department-tally table has a documented special case: the 建築学科 (Architecture) department is split into 2 sub-courses by the last 3 digits of the student ID ("★集計条件の追加" footnote). This mock\'s department model (機械/電気/情報 — Mechanical/Electrical/Information) has no Architecture department at all, so this split mechanism is NOT reproduced. Flagged as an open question rather than silently dropped, with an on-screen footnote referencing it.',
          confidence: 'confirmed',
          evidence: 'R28 03_1 sheet, C17 footnote "★集計条件の追加"; ReceptionSlipSummary.jsx rss_deptNote',
        },
      ],
      fieldRules: [],
      dropdownRules: [],
      importExportRules: [
        {
          text: 'Excel Export button is a mock stand-in (message only) — same scope note as R26\'s Excel Export; no real 3-table .xlsx pivot file is generated in this pass.',
          confidence: 'confirmed',
          evidence: 'R28 03_1 sheet (documented default output format = Excel)',
        },
      ],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '008_学修支援受付票 (t_008_learning_support_reception)', note: 'Read-only source for all 3 pivot tables, filtered by fiscal year', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'important', text: 'How should the 建築学科 (Architecture) department 2-sub-course split (by student-ID last-3-digits) be reproduced, given this mock\'s department model has no Architecture department?', evidence: 'R28 03_1 sheet C17 footnote "★集計条件の追加"' },
        { priority: 'clarification', text: 'Should the Excel Export button generate a real 3-table .xlsx pivot file matching R28\'s documented C01-C17 layout?', evidence: 'R28 §1 default output format = Excel, not yet implemented as a real export' },
      ],
    },
  ],
};

export default learningSupport;
