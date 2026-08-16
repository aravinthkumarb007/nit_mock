// Business rules for Module 6: Correspondence / Dispatch (日工大通信発送先管理).
// Source: R231 (Cognos design workbook — 【日工大通信】発送先管理 search/list),
// R232/R233 (combined design workbook — 【日工大通信】発送先（新規登録・更新）),
// Node_設計書_日工大通信発送先管理保守.xlsx (REST interface), and
// src/pages/Correspondence/{CorrespondenceSearch,CorrespondenceForm}.jsx.
//
// This entry replaces a prior version that was built without R231/R232/R233
// having been supplied yet — that version's category list and job-title
// vocabulary were the mock author's own placeholder guesses, later
// confirmed (by these 2 workbooks) to not match the real master data. The
// rebuild below corrects the category taxonomy against R231's own dropdown
// screenshot + department-visibility callout, adds the department-based
// visibility filtering the old version explicitly flagged as missing, and
// documents R232/R233's field/validation/confirmation/save-payload detail
// in full. Also: the route itself (`/correspondence`) did not resolve to
// any file in the current app tree before this rebuild — it has been split
// into 3 real routes (search/list, new registration, update), mirroring the
// Candidates/Scholarships split pattern.
//
// UPDATED (this pass, alongside the Alumni/Graduate-Faculty module rebuild):
// this pass's fresh reading of the Node.js interface workbook resolved the
// previously-open "no HTTP endpoint documented" gap (see the old
// importExportRules entry below, now updated) — POST /cmn/nitcommunication
// destination/i (create) and /cmn/nitcommunicationdestination/ud
// (update/delete, folded into one endpoint via a 削除 flag parameter that is
// received but never written to the DB) are both fully specified. This pass
// also closed the cross-module gaps flagged as "important" open questions
// against the Alumni/Graduate-Faculty module: the school-search widget in
// CorrespondenceForm.jsx now reads mockDb.getSchoolMasters() (the SAME
// shared store Alumni's school-master screen writes) instead of its own
// disconnected 7-row sample list, the 学校マスタ追加 action now navigates to
// Alumni's real /alumni/schools/new route instead of showing nothing, the
// R231-search-result school-name drillthrough now navigates to
// /alumni/schools/:cd instead of a stub info message, and the job-title
// dropdown now imports JOB_TITLE_OPTIONS from correspondenceLogic.js (the
// same list Alumni's own search screen uses) instead of a second,
// differently-valued local list.

const correspondence = {
  key: 'correspondence',
  label: 'Correspondence / Dispatch',
  labelJp: '日工大通信発送先管理',
  sourceReport: 'R231 (【日工大通信】発送先管理) + R232/R233 (【日工大通信】発送先（新規登録・更新）)',
  screens: [
    {
      key: 'correspondence-search',
      label: 'Recipient Search / List (発送先管理) — R231',
      cognosDoc: 'R231, v1.6 (2025/4/7, ticket H-C-00184) — latest/authoritative version',
      route: '/correspondence/search',
      screenBehavior: [
        {
          text: 'This module manages no student records — it maintains the mailing address book used to physically distribute the "日工大通信" (NIT Correspondence newsletter) to institutional and individual recipients (designated technical high schools, other universities, government offices, press contacts, retired faculty, alumni currently teaching elsewhere). All recipient data lives in a single table, 001_T_日工大通信発送先.',
          confidence: 'confirmed',
          evidence: 'R231 sheet 01 report overview',
        },
        {
          text: 'The search screen has exactly 9 documented filters (P01-P09): 発送分類 (required), 発送停止区分, 連番 (checkbox, controls serial-number display on labels), 印刷不可除外 (checkbox), 校長名／氏名 (label switches on category=1), 都道府県（学校） + 学校名 (shown only for category 1/2/22), 会社名・学校名 (shown only for category NOT in 1/2/22 — mutually exclusive with the school fields), and ソート順 (added v1.2/H-C-00103, 3 options).',
          confidence: 'confirmed',
          evidence: 'R231 sheet 02, rows 53-62',
        },
        {
          text: 'The results list has exactly 11 columns (R1-R11), none marked deleted — result count, row number (drill-through, conditional on a "卒業生切替" report variable), category, name/principal, school-name-or-company-name (mutually exclusive by category), postal code, prefecture, address, shipping status, remarks. Grouping is applied at two points: prefecture and school name.',
          confidence: 'confirmed',
          evidence: 'R231 sheet 03, rows 53-66',
        },
        {
          text: 'A previously-only-suspected claim (that a related master screen list cites this module\'s Tack Label Printing feature via document R235) is now confirmed spurious in a specific way: R235 belongs entirely to the separate Alumni/Graduate-Faculty module, but R231 itself DOES contain a real, working drill-through (D02) into a genuine separate Cognos tack-seal-printing report, carrying 11 named parameters (印刷設定, 印刷順, 発送分類CD, 印刷種類, 部署略称有無, 連番, 発送停止区分, 印刷不可除外, 卒業生有無, kencd, s_name, 会社名, 氏名). That target report\'s own design specification was never captured in a workbook or was not included in this hand-off — a genuine content gap, separate from the master-list citation error.',
          confidence: 'confirmed',
          evidence: 'R231 sheet 03 drill-through D02, rows 94-117',
        },
        {
          text: 'タックシール印刷 (Tack Seal / Label Print) is now a working feature in this rebuild rather than a placeholder message — it restores the SAME client-side print behavior the prior mock implemented before this module\'s R231/R232/R233 rebuild (a live label-sheet preview modal, filterable by category and shipping status, with configurable column count and start position, opened in a new window and sent to window.print()). This is explicitly a stand-in for R231\'s own real drill-through target (D02, into a genuine separate Cognos report) — not a reconstruction of that report\'s actual confirmed layout, since its design workbook was never supplied. If/when that workbook arrives, this modal should be revisited against its real field/layout spec rather than assumed correct as-is.',
          confidence: 'confirmed',
          evidence: 'Prior Correspondence.jsx TackSealModal; R231 D02 parameter list',
        },
      ],
      fieldRules: [
        {
          field: '発送分類 (Mailing category, 発送分類CD)',
          rule: 'Real master table 001_TBL_発送分類 has 16 usable codes (1,2,3,4,6,7,8,9,10,11,13,22, plus aggregate codes 98,99); codes 5,12,14,15 exist in the master but are explicitly never shown to any department per R231\'s own footnote. The PRIOR mock\'s 11-value CATEGORY_OPTIONS list used entirely fabricated codes/labels matching NONE of the real 16 (e.g. the old mock\'s code "3" was "後援会役員"/Alumni Association Officer; the real code 3 is "工学系大学の工学部長"/Dean of Engineering at another university) — this has been corrected in correspondenceLogic.js\'s CATEGORY_OPTIONS, sourced directly from R231\'s dropdown screenshot.',
          confidence: 'confirmed',
          evidence: 'R231 sheet 02 dropdown screenshot (image5.png) vs. prior Correspondence.jsx CATEGORY_OPTIONS',
        },
        {
          field: '発送分類 — department-based visibility',
          rule: 'This dropdown is a content filter tied to session/department context — 8 named department flags each see a different subset of the 16 real categories (入試室FLG/工業教育研究所FLG/教職教育センターFLG/教育研究推進室FLG → codes 1,2,22; 教務課FLG → 3,4; 総務部FLG → 11,13,99; 総合企画室FLG → 6,7,8,9,10,98; システム管理室FLG → all). The PRIOR mock implemented none of this — every user saw the same fabricated 11-option list regardless of department. Implemented now in correspondenceLogic.js\'s DEPARTMENTS + resolveVisibleCategories(), but there is no real login/session context in this mock, so the rebuilt search screen adds an explicit "Login Department" selector as a stand-in for what a real session would supply — this selector itself is NOT part of R231\'s own documented fields.',
          confidence: 'confirmed',
          evidence: 'R231 drawing2.xml department-flag callout',
        },
        {
          field: '後援会 (Alumni Association) department flag',
          rule: 'Revision history v1.5 (SG-00046, 2022/6/12) states 後援会 users should behave the same as 総務課 users, but the current (v1.6) department-flag formula never lists a 後援会FLG explicitly — only 8 flags are named, and 後援会 is not among them. Modeled in correspondenceLogic.js\'s DEPARTMENTS as its own entry sharing 総務部\'s category set, which matches the revision-history INTENT, but this is an approximation, not a confirmed mapping — needs client confirmation of whether 後援会 truly maps onto 総務部FLG under the hood or carries a separate flag that simply wasn\'t re-documented.',
          confidence: 'unknown',
          evidence: 'R231 revision history v1.5 vs. v1.6 drawing2.xml flag list',
        },
        {
          field: '発送分類CD=99/98 aggregation scope',
          rule: 'R231 documents THREE different statements about what these aggregate codes mean, and they don\'t all agree: (1) the search-results FILTER expression says 99→(11,13) and 98→(6,7,8,9,10) — this is the one explicitly tied to revision history v1.3/v1.4 and is what correspondenceLogic.js\'s expandAggregateCategory() implements; (2) the department-flag callout says 総務部FLG=1 sees categories in(11,13,99) — a dropdown-VISIBILITY statement, not a filter-expansion statement, and includes literal 99 itself; (3) the sheet-01 overview footnote summarizes the range as "総務部総務課（発送分類CD：6～11,13,99)" which looks like a stale summary predating the v1.4 addition of code 98 and possibly the v1.3 change. Implemented the FILTER-expansion interpretation (the one confirmed by revision history) since it is the only one of the three tied to a specific, dated change; the other two readings should be reconciled against a live Cognos instance if precision matters here.',
          confidence: 'unknown',
          evidence: 'R231 sheet 03 filter #1 vs. drawing2.xml vs. sheet 01 footnote',
        },
        {
          field: '新規追加 (Add New) button visibility',
          rule: 'Hidden when 発送分類=99 (aggregate "総務部" view) is selected — recipients can\'t be filed directly under an aggregated category. Implemented as canAddNewUnderCategory() in correspondenceLogic.js.',
          confidence: 'confirmed',
          evidence: 'R231 sheet 03 button B01 remark',
        },
        {
          field: '校長名／氏名 label + 学校名／会社名 mutual exclusivity',
          rule: '発送分類CD=1 → the name field is labeled "校長名" (Principal Name), otherwise "氏名" (Name). Independently, 発送分類CD ∈ {1,2,22} → shows the school-name field (with drill-through into the school master) and hides the company field; any other category → shows 会社名・学校名 and hides the school field. Both rules are implemented identically on the search filters, the results columns, and the add/edit form.',
          confidence: 'confirmed',
          evidence: 'R231 §5, R232/R233 §1',
        },
        {
          field: 'designated_school_a / designated_school_b columns',
          rule: 'Two populated, actively-used database columns tied by name to NIT\'s "designated school" recommendation-quota program for feeder high schools, present in the live DB but mentioned in NEITHER Cognos design workbook (R231 nor R232/R233). The PRIOR mock implemented both as "Recommendation A/B" checkboxes — a plausible-looking but entirely unverified guess, evidently reverse-engineered from the DB schema rather than documentation. This rebuild DROPS those two checkboxes from the form entirely rather than carrying forward an unconfirmed guess silently — if the client confirms the columns are still needed, they should be re-added with real requirements, not the old placeholder UI.',
          confidence: 'unknown',
          evidence: 'Live DB columns absent from both design documents; prior Correspondence.jsx lines 1182-1213',
        },
        {
          field: 'Job-title dropdown (職名CD/職名) for alumni-teacher recipients',
          rule: "R232/R233 document this dropdown as sourced from master table 001_TBL_卒業生教員_職種 — a table that conceptually belongs to the separate Alumni/Graduate-Faculty module, not this one. This IS a genuine, confirmed cross-module data dependency, but it is now RESOLVED at the data-sharing level: the rebuilt form imports JOB_TITLE_OPTIONS from correspondenceLogic.js, the exact same list Alumni's own AlumniSearch.jsx screen uses, so the two modules can no longer disagree about what a given 職名CD value displays as. The list's actual VALUES are still a placeholder (only code \"1 教諭\" is confirmed by R232/R233's own example annotation; the master table's real full row set was never supplied in any workbook) — that part of the gap remains open, see openQuestions.",
          confidence: 'confirmed',
          evidence: 'R232/R233 §1 I30 field definition; correspondenceLogic.js JOB_TITLE_OPTIONS (shared with Alumni)',
        },
        {
          field: '学校名検索 school-search widget → school-master maintenance',
          rule: 'Both R231 (drill-through D05, added v1.1/H-C-00090) and R232/R233 (button B02 学校マスタ追加, drill-through D01) confirm this module should be able to drill INTO the school master (001_TCD_学校住所) to add/edit a school. That school master is owned/written only by the separate Alumni/Graduate-Faculty module\'s screens. RESOLVED this pass: the Alumni module\'s R236/R237 school-master screens are now real routes (/alumni/schools/:cd, /alumni/schools/new), so this module\'s school-search widget reads mockDb.getSchoolMasters() (the SAME shared array Alumni writes) instead of a disconnected local sample list, the 学校マスタ追加 button navigates to /alumni/schools/new for real, and R231\'s own search-result school-name cell now drills through to /alumni/schools/:cd (previously a stub info message) — matching D05\'s and B02/D01\'s documented behavior exactly.',
          confidence: 'confirmed',
          evidence: 'R231 D05; R232/R233 B02/D01; mockData.js getSchoolMasters()/saveSchoolMaster(); pages/Alumni/AlumniSchoolMaster.jsx',
        },
      ],
      validationRules: [
        {
          field: '氏名／校長名 (I03), 〒 (I04), 備考 (I12), 元住所 (I13)',
          rule: '≤255 characters each. 備考 allows line breaks.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §1',
        },
        {
          field: '区郡市 (I06), 町村字 (I07), 番地 (I08), 建物名 (I09), TEL (I10), 会社名・学校名 (I36)',
          rule: '≤50 characters each.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §1',
        },
        {
          field: '卒業年月 (I31)',
          rule: 'Positive integer, exactly 6 digits, format yyyymm where mm is 01–12. Only shown/validated for categories 2 and 22.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §1',
        },
        {
          field: 'All other fields (発送分類, 職名, 学校情報, 都道府県, 発送停止区分, etc.)',
          rule: 'No field on either the New-Registration or Update form is marked 必須 (required) at the design-table level — every row\'s 必須/オプション column reads "オプション" (optional), including 氏名／校長名 itself. The rebuilt form nonetheless treats 氏名／校長名 and 発送停止区分 as required in practice (blocking submission), matching the PRIOR mock\'s behavior and ordinary data-quality expectations for a mailing list, but this is NOT literally what R232/R233\'s own field table specifies — flagged here so a stricter reading (nothing required) isn\'t mistaken for an oversight.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §1 — every I-field row\'s 必須/オプション column',
        },
      ],
      errorConfirmationRules: [
        {
          text: 'Neither R231 nor R232/R233 contains any verbatim error-message text anywhere (checked every sheet, comment, and drawing text box in both workbooks) — this is the single largest documentation gap found across both design docs. The only validation-adjacent content that exists is a tri-state report variable ("エラーあり": あり=has-error / なし=no-error / 入力なし=nothing-entered) with a stated PURPOSE ("if the input contains an error, or if nothing was entered, an error message is displayed") but no stated WORDING for either the error or no-input case.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §2/§3, sheet 02_3 variable table',
        },
        {
          text: 'The one confirmation-screen mockup captured in either workbook (via embedded screenshot) shows the exact verbatim NO-ERROR header text for the Add/Registration flow: 「以下の内容で追加します。よろしいですか？」("The following content will be added. Are you sure?"). No separate mockup exists for the Update flow\'s header wording, nor for either error-state or no-input-state wording. This rebuild\'s Update-flow header text ("以下の内容で更新します。よろしいですか？") substitutes 更新 for 追加, mirroring the one documented sentence exactly — written to parallel the confirmed text, not itself transcribed from any source.',
          confidence: 'unknown',
          evidence: 'R232/R233 §3, sheet 02_3 embedded screenshot image1.png',
        },
        {
          text: 'The confirmation screen also shows an explicit inline warning specific to the delete-checkbox state: 「このレコードを削除します※以下に入力がある場合は、無効となります。」("This record will be deleted. *Any input below becomes invalid.") — confirming delete and other-field-edits are mutually exclusive within a single save action; whichever the user checks, the delete flag wins.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §3/§4, embedded screenshot image1.png',
        },
      ],
      importExportRules: [
        {
          text: 'RESOLVED this pass (previously an open question — see the superseded text below, kept for history): the Node.js REST interface IS fully documented in Node_設計書_日工大通信発送先管理保守.xlsx, which was not read in the prior pass. Create: POST /cmn/nitcommunicationdestination/i, full bindingParams field list (氏名/卒業年月/卒業学科CD/卒業学科/高校CD/設立/会社名/高校名/高校都道府県CD/高校都道府県/architecture/指定校（Ａ推薦）/指定校（Ｂ）/定時/定時ﾁｪｯｸ/職名CD/職名/〒/都道府県CD/都道府県/区郡市/町村字/丁･地番･番地/ｱﾊﾟｰﾄ･ﾏﾝｼｮﾝ等/備考), PK (ID) assigned server-side via "NEXT VALUE FOR CaratData.001_AutoNo_日工大通信". Update/Delete: POST /cmn/nitcommunicationdestination/ud, same bindingParams plus a 削除 flag (0=update, 1=delete) and keyParams.ID; the DB-mapping sheet explicitly notes 削除 is "処理判断のため画面から受け取るパラメータではあるがDBには送らない" (received for branching logic, never written to the DB) — confirming there is genuinely only ONE update/delete endpoint, not two.',
          confidence: 'confirmed',
          evidence: 'Node_設計書_日工大通信発送先管理保守.xlsx 01-1/01-2/02.DBマッピング',
        },
        {
          text: 'SUPERSEDED — kept for history only, see the resolved entry above: a prior pass, working only from the Cognos workbooks (R232/R233), found no HTTP endpoint URL, method, or JSON payload schema documented — only a one-line "PK assigned server-side via sequence" annotation and a DB-column mapping table. That was accurate for what R232/R233 alone document; the missing piece was simply in a separate Node.js workbook not yet read at the time.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §5, sheet 02_3 cell AZ55 (Cognos side only — see Node workbook for the endpoint spec)',
        },
        {
          text: 'Delete is implemented as a checkbox (削除, I02) on the Update screen only — it does not exist on the New-Registration screen at all, and there is no separate delete button or delete screen. CONFIRMED this pass via the Node interface doc: the same /cmn/nitcommunicationdestination/ud endpoint carries the delete intent via its 削除 parameter, exactly as previously inferred — there is no separate DELETE endpoint.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §4; Node_設計書_日工大通信発送先管理保守.xlsx 01-2 (削除 parameter, 必須, "更新時は0、削除時は1であること")',
        },
      ],
      relatedData: [
        { table: '001_T_日工大通信発送先', note: '33 columns, PK = surrogate ID (Node.js-assigned sequence on create), ~2,437 rows, live — the single save target for both New Registration and Update; SHARED with the Alumni/Graduate-Faculty module', confidence: 'confirmed' },
        { table: '001_TBL_発送分類', note: '4 columns, 16 rows — real delivery-category master; the rebuilt CATEGORY_OPTIONS now matches this instead of the prior fabricated list', confidence: 'confirmed' },
        { table: '001_TCD_学校住所', note: '12 columns, PK=(category_kbn/kbn, school_cd/cd), ~6,590 rows, live — school-address master, joined via 高校CD; owned/written by the Alumni/Graduate-Faculty module', confidence: 'confirmed' },
        { table: '001_TCD_学校住所_CARAT', note: '7 columns, PK=cd alone, ~6,238 rows, LAST_USED over a year before every other table in this module, referenced by neither design doc — strong candidate for exclusion from migration, pending explicit client sign-off', confidence: 'inferred' },
        { table: '001_T_郵便番号MST / 郵便番号MST', note: '8 columns, ~141,103 rows — postal-code lookup used by the 住所検索 (address search) button', confidence: 'confirmed' },
        { table: '001_TBL_都道府県', note: 'Prefecture master — used for the 都道府県 dropdown and the postal-code search-result display fields (検索都道府県/検索市区町村/検索町域名)', confidence: 'confirmed' },
        { table: '001_TBL_卒業生教員_職種', note: 'Job-title master for the 職名 dropdown (category 2/22 only) — cross-module dependency, conceptually owned by Alumni/Graduate-Faculty', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'important', text: 'Locate or approve ground-up requirements gathering for the missing Tack Label Printing design document — R231\'s own drill-through (D02, 11 parameters) confirms the report exists, but its design spec was never captured or handed off.', evidence: 'R231 drill-through D02 vs. missing design doc' },
        { priority: 'important', text: 'Confirm the true aggregation/visibility scope of category 99 (総務部) and 98 (総合企画室) — R231 itself states this 3 different, not-fully-consistent ways (filter expansion vs. dropdown visibility vs. overview summary).', evidence: 'R231 sheet 03 filter #1 vs. drawing2.xml vs. sheet 01 footnote' },
        { priority: 'clarification', text: 'Confirm whether 後援会 (Alumni Association) users share 総務部FLG under the hood, or carry an undocumented separate flag — v1.5\'s revision-history note isn\'t reflected in v1.6\'s own department-flag formula.', evidence: 'R231 revision history v1.5 vs. current drawing2.xml' },
        { priority: 'important', text: 'Confirm the intended UI treatment for designated_school_a/b — the prior mock\'s "Recommendation A/B" checkboxes were an unverified guess with no documentation backing; this rebuild removed them rather than carry the guess forward. If the client confirms these columns are still needed, real requirements are needed before re-adding UI for them.', evidence: 'Live DB columns absent from both design docs' },
        { priority: 'clarification', text: 'Get the real 001_TBL_卒業生教員_職種 (job-title master) row data — RESOLVED at the cross-module data-sharing level this pass (Correspondence and Alumni now share one JOB_TITLE_OPTIONS list, so they can no longer disagree), but the list\'s actual VALUES are still a placeholder; only code "1 教諭" is confirmed by R232/R233\'s own example annotation.', evidence: 'R232/R233 I30; correspondenceLogic.js JOB_TITLE_OPTIONS' },
        { priority: 'clarification', text: 'Can the stale 001_TCD_学校住所_CARAT table be dropped from migration scope?', evidence: 'No design-doc reference; LAST_USED over a year stale' },
        { priority: 'clarification', text: 'Confirm the real verbatim confirmation-screen header text for the Update flow, and for the error/no-input states — only the Add-flow no-error text was captured in either workbook\'s embedded screenshots.', evidence: 'R232/R233 §3/§8 gap #9' },
      ],
    },
    {
      key: 'correspondence-form',
      label: 'New Registration (R233) + Update (R232) + Confirmation',
      cognosDoc: 'R232 (更新/Update) + R233 (新規登録/New Registration), v1.1 (2021/5/18, ticket H-C-00089) — latest/authoritative version',
      route: '/correspondence/new, /correspondence/edit/:id',
      screenBehavior: [
        {
          text: 'R232 (Update) and R233 (New Registration) are two separate report/screen definitions in the same workbook, but they share the SAME confirmation screen (02_3) and write to the SAME target table/columns. R233\'s field table is essentially a stripped copy of R232\'s, with every field that only makes sense for an existing record (削除 checkbox, and most of the address/graduation/school fields) explicitly marked "なし（更新のみ、新規登録では表示なし）" (none — update-only, not shown on new registration).',
          confidence: 'confirmed',
          evidence: 'R232/R233 §1/§6',
        },
        {
          text: 'The only revision recorded for this workbook (v1.1, H-C-00089, 2021/5/18) was a bug fix: when a recipient\'s associated school-master record is NULL, COALESCE it to an empty string so the Update/Save button does not become unclickable. The note explicitly states no design-TABLE content changed as a result — meaning the fix was implementation-level (query/backend), not a documented field change. This is itself a gap: the exact COALESCE expression/target field is not spelled out beyond the one-sentence description.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §7 revision history v1.1',
        },
        {
          text: 'Both the Update screen\'s and the New-Registration screen\'s button table list button B04 as literally "更新" (Update) with identical action text, and BOTH screens\' embedded screenshot mockups show a button labeled 更新 — even on the screen titled 【日工大通信】発送先新規登録 (New Registration). This reads as a copy-paste artifact in the design doc (New Registration\'s button "should" arguably read 登録/追加), but since it\'s consistent across both the table AND both screenshots, it may reflect the real production screen reusing one button/action for both flows. Not resolved — flagged for confirmation against the live system.',
          confidence: 'unknown',
          evidence: 'R232/R233 §4, embedded screenshots image2/image6/image7',
        },
      ],
      fieldRules: [
        {
          field: '発送分類 (I01, display-only on both forms)',
          rule: 'Not entered by the user on either form — the category selected on the originating (Search) screen is what gets saved. The rebuilt CorrespondenceForm.jsx shows this read-only on Update; on New Registration it is shown as an editable dropdown seeded from the originating screen\'s selection (via router state), since R233 must still let the user pick SOME category when arriving without one pre-selected — this editable-on-new/read-only-on-update split is an implementation choice to satisfy "carried from the originating screen" without blocking New Registration when no category was pre-chosen.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §5, sheet 02_3 cell AZ56',
        },
        {
          field: '学校名検索表示 (I17) / 学校名検索 (I18)',
          rule: 'Both explicitly marked "※更新項目ではない" (not an update/persisted field) — these are UI-only widgets for picking a school, not database columns themselves; only the resolved 学校コード/学校名/etc. fields they populate are actually saved.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §1 I17/I18',
        },
        {
          field: '定時 (I29) / 職名 (I30) / 卒業年月 (I31) / 卒業学科 (I32)',
          rule: 'Shown only for categories 2 and 22 (alumni-teacher recipients) — not shown for category 1 (principal) despite category 1 also being a "high school" category for address-field purposes. This is a narrower set than HIGH_SCHOOL_CATS as a whole, implemented separately as GRAD_FIELD_CATS/isGradFieldCategory() in correspondenceLogic.js.',
          confidence: 'confirmed',
          evidence: 'R232/R233 §1 field-visibility notes',
        },
      ],
      validationRules: [
        { field: '(see correspondence-search screen\'s validationRules — identical rules apply, since R232/R233\'s own field table is what those rules are sourced from)', rule: '—', confidence: 'confirmed', evidence: 'R232/R233 §1' },
      ],
      errorConfirmationRules: [
        { text: '(see correspondence-search screen\'s errorConfirmationRules — this screen IS where those confirmation-screen findings originate)', confidence: 'confirmed', evidence: 'R232/R233 §2/§3' },
      ],
      importExportRules: [],
      relatedData: [
        { table: '001_T_日工大通信発送先', note: 'Save target for every field on both forms — see the full R01-R19 field-to-column mapping table in R232/R233 §5; every row maps into this one table', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'clarification', text: 'Confirm whether New Registration\'s save/proceed button really is labeled 更新 in production, or whether the design doc\'s button table is a copy-paste artifact from the Update screen.', evidence: 'R232/R233 §4/§6' },
        { priority: 'important', text: 'Get the exact COALESCE expression from the v1.1 (H-C-00089) fix — the revision-history note describes the fix\'s intent but not its exact implementation, and no design-table content was updated to reflect it.', evidence: 'R232/R233 §7' },
      ],
    },
  ],
};

export default correspondence;
