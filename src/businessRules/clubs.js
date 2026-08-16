// Business rules for Module 5: Clubs (学内クラブ活動).
// Source: R221_Cognos_設計書_【学内クラブ活動】マスター保守.xlsx,
// R222_Cognos_設計書_【学内クラブ活動】会員登録・更新.xlsx,
// R223_Cognos_設計書_【学内クラブ活動】構成会員名簿.xlsx,
// R224_Cognos_設計書_【学内クラブ活動】団体結成届.xlsx,
// R225_Cognos_設計書_【学内クラブ活動】構成会員数.xlsx,
// R226_Cognos_設計書_【学内クラブ活動】加盟団体別人数.xlsx,
// Node_設計書_マスター保守.xlsx, Node_設計書_会員更新.xlsx, and
// nitas-app/src/pages/Clubs/*.jsx.
//
// REBUILT (this pass): a prior pass had already produced a thorough,
// well-corroborated set of findings against a different, now-superseded
// summary document (previously cited here as "NITAS_Module5_Clubs.docx").
// Full independent reading of the actual 6-workbook/32-worksheet Excel
// corpus + 2 Node interface docs this pass CONFIRMED that prior pass's two
// biggest findings (headcount-column ownership; R223's missing
// drill-throughs) were both already correctly diagnosed AND already fixed
// in the current ClubsMaster.jsx/ClubsMembers.jsx/ClubsRoster.jsx — no
// further action needed there. This pass's own close reading of the actual
// source material surfaced 4 NEW findings the prior summary document
// apparently never covered: (1) R222's own documented duplicate-membership
// and student-classification-CD checks were never implemented; (2) R221's
// documented "9999 = clear this field" convention was never implemented;
// (3) a real data-model bug where 加盟団体 (a fixed 6-value category
// dropdown per R221 I23) and 学外加盟団体 (free-text federation name, R221
// I24) were swapped throughout the seed data and rendered as the wrong
// input types; and (4) — the most significant gap — R225 (Member Count by
// Grade) and R226 (Headcount by Affiliated Organization) were entirely
// unbuilt: no route, no screen, no mockData support existed anywhere for
// either, confirmed absent by full-text search before starting. All 4 are
// fixed this pass; see below.

const clubs = {
  key: 'clubs',
  label: 'Clubs',
  labelJp: '学内クラブ活動',
  sourceReport: 'R221-R226 Cognos design workbooks + Node_設計書_マスター保守.xlsx + Node_設計書_会員更新.xlsx',
  screens: [
    {
      key: 'clubs-master',
      label: 'Club Master Maintenance + Organization Formation Notification',
      cognosDoc: 'R221 (Master Maintenance) + R224 (Formation Notification, print-only)',
      screenBehavior: [
        {
          text:
            'R221 and R224 are a matched write/read pair — they share almost the entirety of their field sets and source tables, and R224 performs no writes anywhere in its documented design (only a single print action). This strongly indicates R221 is the create/update path and R224 is the corresponding printed output of the same record. However, neither document contains a drill-through or "generate notice" button linking the two screens, and R221\'s own drill-through instead goes to the Member List (R223), not R224. Whether staff print an R224 notice as routine after every R221 update is not documented and should be asked directly.',
          confidence: 'inferred',
          evidence: 'R221/R224 shared field sets; no cross-reference between the two documents',
        },
        {
          text:
            'CONFIRMED this pass via full independent reading of R221\'s own design workbook: its own registration/update input-item table (I23) documents 加盟団体 (Affiliated Category) as a FIXED 6-value dropdown — 体育会/自主サークル/文化団体連合会/委員会/県人会/その他 — with 学外加盟団体 (I24, a SEPARATE 20-character free-text field) reserved for an external federation/league name. The prior implementation had these two swapped: affiliatedOrg held free-text federation names (e.g. "Kanto Football Association") in every seed row, and outsideAffiliation was almost always blank, and both were rendered as free-text Input fields with no dropdown. FIXED this pass: ClubsMaster.jsx now renders affiliatedOrg as the documented 6-option Select, mockData.js\'s 8 seed clubMasters rows were corrected to hold a real category value in affiliatedOrg and the federation name in outsideAffiliation, and R225/R226 (see their own screen sections below) group/aggregate by this now-correct category field.',
          confidence: 'confirmed',
          evidence: 'R221 02_1/03_1 I23/I24 dropdown-vs-free-text field specs; ClubsMaster.jsx affiliatedOrg field; mockData.js clubMasters seed rows',
        },
        {
          text:
            'CONFIRMED this pass via R221\'s own changelog (v1.3, tickets H-C-00150/H-C-00152) and Node_設計書_マスター保守.xlsx\'s 更新時 interface sheet: on an Update save, entering the literal text "9999" into officer1Id, officer2Id, feeMonthly, feeAnnual, feeUnion, instructionFee, officerReelectionMonth, or obCount is the documented mechanism for NULLing that field out — not a real data value. For officer1Id/officer2Id specifically, the Node doc states the paired officer-name field is deleted in lock-step ("役員1入力が「9999」入力された場合、連動して削除される"). This was not implemented anywhere in the prior ClubsMaster.jsx. FIXED this pass: apply9999DeleteConvention() in commitSave() converts "9999" in any of these fields to null before saving (Update only — a brand-new record has nothing to null out), and matching field tooltips were added so this isn\'t a silent, undiscoverable convention in the UI.',
          confidence: 'confirmed',
          evidence: 'R221 changelog v1.3 H-C-00150/H-C-00152; Node_設計書_マスター保守.xlsx 01-2(更新時) K36-K69 "※9999の場合nullで更新する" annotations',
        },
      ],
      fieldRules: [
        {
          field: 'Member-count columns on the club master record (10 columns: by grade, by grade+gender, new-student count, total)',
          rule:
            'R221\'s own design document states explicitly, in a save-confirmation annotation, that these fields are "not updated here" — the maintenance screen displays them read-only and excludes them from its own save logic. CONFIRMED this pass (independently re-derived from R222\'s own confirmation-screen "※人数の増減ルール" annotation table) that the true write path is R222 (Member Registration/Update), via an explicit 12-case increment/decrement state-transition table keyed on the OLD and NEW 在籍区分 (enrollment status: 入部/退部/休部) values. Both ClubsMaster.jsx (read-only display, excluded from save payload) and ClubsMembers.jsx (mockDb.adjustClubHeadcount() on add/edit/delete) already correctly implement this as a single coordinated fix — verified still working as of this pass, no further action needed.',
          confidence: 'confirmed',
          evidence: 'R221 save-confirmation annotation "not updated here"; R222 02_4 "※人数の増減ルール" 12-case table; ClubsMaster.jsx / ClubsMembers.jsx / mockData.js adjustClubHeadcount()',
        },
        {
          field: 'Affiliated Category vs. Outside Affiliated Organization (加盟団体 / 学外加盟団体)',
          rule:
            'See the screenBehavior entry above — fixed this pass. 加盟団体 is now a 6-option Select matching R221 I23\'s documented domain exactly; 学外加盟団体 is a 20-char-max free-text field per I24.',
          confidence: 'confirmed',
          evidence: 'R221 02_1/03_1 I23/I24',
        },
      ],
      dropdownRules: [
        {
          field: 'Affiliated Category (加盟団体)',
          source: 'R221 I23',
          rule: '体育会/自主サークル/文化団体連合会/委員会/県人会/その他 — fixed 6-value list, no other source table documented. Implemented as AFFILIATED_ORG_OPTIONS in ClubsMaster.jsx.',
          confidence: 'confirmed',
          evidence: 'R221 I23 BE column: "体育会/自主サークル/文化団体連合会/委員会/県人会/その他"',
        },
      ],
      importExportRules: [],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '002_学内ｸﾗﾌﾞMST', note: '~51 columns incl. 加盟団体/学外加盟団体 and the 10 member-count columns; PK = 年度クラブコード (academic-year + club code composite)', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'clarification', text: 'Is printing an R224 formation notice routine after every R221 update, or independent/occasional?', evidence: 'No cross-reference between R221 and R224' },
      ],
    },
    {
      key: 'clubs-members-roster',
      label: 'Member Registration/Renewal + Member List',
      cognosDoc: 'R222 (Registration/Renewal) + R223 (Member List)',
      screenBehavior: [
        {
          text:
            'R223\'s own design defines two drill-throughs — clicking a member\'s student ID opens R222\'s update screen for that row, and a page-level Add button opens R222\'s registration screen for a new member. VERIFIED this pass, independently re-read from R223\'s own HTML-output sheet (D01/D02 drill-through definitions): both are already correctly implemented in the current ClubsRoster.jsx/ClubsMembers.jsx (react-router navigation carrying route state, consumed by ClubsMembers.jsx\'s location.state effect). No further action needed on this finding.',
          confidence: 'confirmed',
          evidence: 'R223 D01/D02 drill-through definitions; ClubsRoster.jsx openMemberEdit/openMemberAdd; ClubsMembers.jsx location.state effect',
        },
        {
          text:
            'Club membership records are year-scoped by design (the membership table\'s composite key includes 年度クラブコード, which embeds the academic year). No automatic "roll forward" mechanism exists anywhere in the documentation to copy a continuing member\'s row into the next year — registration is always a manual, one-student-at-a-time action.',
          confidence: 'confirmed',
          evidence: 'Year-scoped composite keys (R222 02_1/02_3 filters on 年度クラブコード)',
        },
        {
          text:
            'CONFIRMED this pass via full reading of R222\'s own 02_3 (New Registration) sheet: two distinct, previously-unimplemented safeguards are documented on the registration path. (1) I03\'s own check spec (AU66) states "002_学内クラブ活動に同一の学生のレコードが存在する場合は登録不可" (registration is refused if the same student already has a row for this club+year) — the changelog independently confirms this was added in v1.1 specifically because staff had accidentally re-registered an already-current member ("すでに会員となっている学生を登録しようとしたときに気づけるように", H-C-00151). (2) The 02_4 confirmation-screen R01 annotation (added v1.2/SG-00062) restricts registration to 学生分類CD IN (1,2,3) — undergraduate/graduate students only. Neither check existed anywhere in the prior ClubsMembers.jsx. FIXED this pass: handleStudentLookup() rejects both cases immediately (with the documented Japanese error text "入会済の会員です。" for the duplicate case), and handleModalNext() re-checks both defensively at submit time in case the club/year selection changed after the lookup ran.',
          confidence: 'confirmed',
          evidence: 'R222 02_3 I03 AU66 "登録不可"; R222 changelog v1.1 H-C-00151, v1.2 SG-00062; R222 02_4 R01 "学部生・院生が登録可能"; ClubsMembers.jsx handleStudentLookup/handleModalNext',
        },
      ],
      fieldRules: [
        {
          field: 'Grade, gender, and academic category on the membership row',
          rule:
            'Explicitly documented as copied ONCE from the student master at registration time and never re-synced afterward — a deliberate historical snapshot so a past year\'s roster still shows what grade a student held during that specific club-year. These fields are locked read-only on the update screen (VERIFIED still correctly implemented this pass). If staff ever renew a membership by editing an existing row instead of creating a new year-keyed one, this snapshot goes stale with no built-in detection.',
          confidence: 'inferred',
          evidence: 'R222 field-lock behavior + registration workflow design; ClubsMembers.jsx department/grade Select disabled={!!editTarget}',
        },
        {
          field: 'New-registration eligibility (学生分類CD)',
          rule:
            'Only 学生分類CD 1, 2, or 3 may be registered as a new club member (SG-00062, v1.2/2024-08-20) — implemented this pass as a hard block with an explicit error message naming the offending classification code.',
          confidence: 'confirmed',
          evidence: 'R222 02_4 confirmation-screen R01 annotation (added SG-00062)',
        },
      ],
      dropdownRules: [],
      importExportRules: [],
      validationRules: [
        {
          field: 'Duplicate membership (同一学生・同一クラブ・同一年度)',
          rule: 'New registration must be refused if a row already exists for this student+club+academicYear combination. Implemented this pass at both lookup time and submit time.',
          confidence: 'confirmed',
          evidence: 'R222 02_3 I03 AU66; R222 changelog v1.1 H-C-00151',
        },
      ],
      errorConfirmationRules: [
        { trigger: 'Duplicate membership detected on new registration', message: '入会済の会員です。 (This student is already registered as a member of this club for [year].)', confidence: 'confirmed', evidence: 'R222 02_4 R01 error-message column (AA94): "入会済の会員です。"' },
      ],
      relatedData: [
        { table: '002_学内ｸﾗﾌﾞ活動', note: '13 columns, PK = 年度クラブコード + 学生分類CD + 学籍番号, holds 在籍フラグ (*=入部/NA=退部/null=休部)', confidence: 'confirmed' },
        { table: '010_TBL_クラブ種別', note: '2 columns — club-type lookup', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'clarification', text: 'Has staff ever renewed a membership by editing an existing row rather than creating a new year-keyed one, causing the grade/gender/category snapshot to go stale?', evidence: 'No automated detection exists; question for current system users' },
      ],
    },
    {
      key: 'clubs-member-count',
      label: 'Member Count by Grade (new this pass)',
      cognosDoc: 'R225',
      screenBehavior: [
        {
          text:
            'This report was ENTIRELY UNBUILT prior to this pass — confirmed by full-text search across src/pages/Clubs (no "R225" or "構成会員数" reference anywhere) before starting. R225\'s own design is a single-prompt (target academic year, required; an OPTIONAL "4th-year exclusion date") Excel-default-output report, grouped by 加盟団体 category with per-club grade-1/2/3 + total columns, category subtotal rows, and a grand-total row — implemented this pass as ClubsMemberCount.jsx, matching the 【別紙】出力サンプル sheet\'s exact column layout and grouping.',
          confidence: 'confirmed',
          evidence: 'R225 02.プロンプト設計 P01/P02; R225 03.レポート設計 R01-R16; R225 【別紙】出力サンプル',
        },
        {
          text:
            'The "4th-year exclusion date" mechanic itself is under-specified: the source states only that "構成人数は4年生除外月日によって総人数と異なる場合があります" (counts may differ once this date passes) and a formula gating on `current_date` vs. the parameter, without stating what real-world event this date represents (a semester cutover? actual graduation processing?) or where its default/typical value comes from operationally. This mock implements the literal formula (grade-1... actually grade-4 members excluded once today\'s date is on/after the entered exclusion date) but the OPERATIONAL MEANING of the date remains an assumption.',
          confidence: 'assumption',
          evidence: 'R225 03.レポート設計 F02 filter formula; no operational description of what event this date represents',
        },
      ],
      fieldRules: [],
      dropdownRules: [],
      importExportRules: [
        { text: 'Documented default output format is Excel — implemented this pass via a real XLSX generator (handleExcelExport) matching the sample sheet\'s row layout, not a message-only stand-in.', confidence: 'confirmed', evidence: 'R225 01.レポート概要 デフォルトの出力形式: Excel' },
      ],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '002_学内ｸﾗﾌﾞMST, 002_学内ｸﾗﾌﾞ活動 (aggregated)', note: 'Grouped by 加盟団体; grade-1/2/3 counts recomputed live from 002_学内クラブ活動 rows without a leaveDate, optionally excluding grade-4', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'clarification', text: 'What real-world event does the "4th-year exclusion date" parameter represent operationally, and is there a typical/default value staff use?', evidence: 'R225 provides only the filter formula, no operational description' },
      ],
    },
    {
      key: 'clubs-org-headcount',
      label: 'Headcount by Affiliated Organization (new this pass)',
      cognosDoc: 'R226',
      screenBehavior: [
        {
          text:
            'This report was ENTIRELY UNBUILT prior to this pass — confirmed by full-text search across src/pages/Clubs (no "R226" or "加盟団体別人数" reference anywhere) before starting. R226\'s own design is a single-prompt (target academic year only) HTML-default-output report showing, per 加盟団体 category: total headcount (総人数), female headcount (sum of 1-4年女人数), and new-student headcount (新入生人数). Implemented this pass as ClubsOrgHeadcount.jsx. Unlike R225, this report reads the club master\'s OWN stored headcount columns directly rather than recomputing from the roster — consistent with R221\'s "not updated here" / R222-owns-these-columns rule documented in the clubs-master section above.',
          confidence: 'confirmed',
          evidence: 'R226 02.プロンプト設計 P01; R226 03.レポート設計 R01-R04',
        },
      ],
      fieldRules: [],
      dropdownRules: [],
      importExportRules: [],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '002_学内ｸﾗﾌﾞMST (aggregated)', note: 'Grouped by 加盟団体; totals summed from each club\'s own stored 総人数/女性人数(1-4年女人数の合計)/新入生人数 columns', confidence: 'confirmed' },
      ],
      openQuestions: [],
    },
  ],
};

export default clubs;
