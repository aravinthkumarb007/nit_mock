// Business rules for Module 1: Student Information (学生情報).
// Source: NITAS_Module1_StudentInformation.docx and its underlying Cognos
// design workbooks (R207/R208/R210-R220/R241/R242/R201), the PostgreSQL
// table-definition workbook, and nitas-app/src/pages/StudentInfo/*.jsx.
// Every rule below traces to a specific finding in that report — nothing
// here is generic or invented; gaps are tagged 'unknown' rather than filled.

const studentInfo = {
  key: 'student-info',
  label: 'Student Information',
  labelJp: '学生情報',
  sourceReport: 'NITAS_Module1_StudentInformation.docx',
  screens: [
    {
      key: 'search-list',
      label: 'Search / List (Student Card)',
      cognosDoc: 'R207 (Search/List) + R208 (Student Card)',
      screenBehavior: [
        {
          text:
            'The search screen shows an empty result grid until Search is pressed, but a blank search (no filters entered) returns ALL records rather than none — this "blank = show everything" rule is explicit in the design doc and must not be implemented as "blank = show nothing."',
          confidence: 'confirmed',
          evidence: 'R207 §1.3, B01 note',
        },
        {
          text:
            'The result grid defaults to ascending sort by Student ID — this must be the default on page load, not merely an available manual sort option.',
          confidence: 'confirmed',
          evidence: 'R207 §1.6, R02 sort column',
        },
        {
          text:
            'Clicking a student\'s Kanji-name cell opens the Student Card (R208) in a new window as HTML; a separate "Bulk Print" action re-invokes the same target in PDF format for every student in the current filtered result set.',
          confidence: 'confirmed',
          evidence: 'R207 §1.3 D01/D02',
        },
        {
          text:
            'The Student Card doubles as an on-screen dashboard (HTML) and a printable single-page dossier (PDF) — both are the same report, rendered in two output modes, not two different screens.',
          confidence: 'confirmed',
          evidence: 'R208 §2.1, default output format = HTML + PDF',
        },
        {
          text:
            'Department names must be resolved based on the department name that was valid at the time the student enrolled, not the current name — departments have been renamed over the years, and a naive join to the current department master will show wrong historical names for older students.',
          confidence: 'confirmed',
          evidence: 'R207 v1.6 (H-C-00185); recurs in R216/R217/R219/R220',
        },
      ],
      fieldRules: [
        {
          field: 'Student ID (学籍番号)',
          rule:
            'Paired with a match-type control: partial-match (default) / starts-with / ends-with. The mock implements this correctly.',
          confidence: 'confirmed',
          evidence: 'R207 P11/P21',
        },
        {
          field: 'Nationality checkbox (国籍)',
          rule:
            'This is NOT a nationality picker. It is a single checkbox meaning "has a non-blank nationality value" (i.e., an is-foreign-national toggle). The mock currently implements it as a country selector (all/JP/Other), which is a semantic mismatch that should be corrected.',
          confidence: 'confirmed',
          evidence: 'R207 §1.6 filter #20',
        },
        {
          field: 'Enrollment Category (在籍区分)',
          rule:
            '3-way selector: Enrolled-only (default) / Not-enrolled / All. Enrolled = 在籍F=\'*\'; anything else including NULL counts as not-enrolled.',
          confidence: 'confirmed',
          evidence: 'R207 P04, filter #10',
        },
        {
          field: 'Graduation-certificate print-date range (P20)',
          rule:
            'Present in a later design revision but not wired to any result column — business purpose on a student SEARCH screen (rather than the certificate-issuance screen) is unclear.',
          confidence: 'unknown',
          evidence: 'R207 §1.5 P20; open question Q1',
        },
      ],
      dropdownRules: [
        {
          field: 'Department (学科)',
          source: 'TBL_学科, filtered to 最新フラグ=1 (latest/current names only)',
          rule:
            'Cascades from Student Class. The mock currently hard-codes 3 options (M/E/I); production needs a live, DB-driven, cascading list.',
          confidence: 'confirmed',
          evidence: 'R207 P02',
        },
        {
          field: 'Student Class (学生分類)',
          source: 'TBL_学生分類CD',
          rule: 'Drives the department cascade and the row-level security group filters.',
          confidence: 'confirmed',
          evidence: 'R207 P01',
        },
        {
          field: 'Prefecture dropdowns (student / guarantor / origin-school)',
          source: '001_都道府県コード',
          rule: 'All prefecture pickers should be DB-driven, not a static hard-coded list.',
          confidence: 'confirmed',
          evidence: 'R207 P06/P08/P18',
        },
      ],
      importExportRules: [],
      validationRules: [
        {
          field: 'Row-level / department-scoped security',
          rule:
            'Mandatory "Business View" filters restrict results to the logged-in user\'s affiliated department/faculty/group. This access-control layer is not implemented anywhere in the mock.',
          confidence: 'confirmed',
          evidence: 'R207 §1.6 filters 22-26, all marked 必須 (Required)',
        },
      ],
      errorConfirmationRules: [],
      relatedData: [
        { table: 'm_002_student_no_management (学籍番号管理MST)', note: 'Student ID, grade, registry status, enrollment flag', confidence: 'confirmed' },
        { table: 'm_002_student_basic_info (学籍基本情報MST)', note: 'Names, DOB, gender, nationality', confidence: 'confirmed' },
        { table: 'm_001_dept (TBL_学科)', note: 'Department master, with 最新フラグ + validity date range', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'clarification', text: 'What is the business purpose of the graduation-certificate print-date filter on the Search screen?', evidence: 'R207 P20' },
        { priority: 'important', text: 'Should the new system reproduce the department/group-based row-level security, and what is the login-role-to-group mapping?', evidence: 'R207 filters 22-26' },
      ],
    },
    {
      key: 'maintenance-subscreens',
      label: 'Maintenance Sub-Screens (Address, Guarantor, Name/Contact/Friends, Qualifications, Family, High School, Enrollment History)',
      cognosDoc: 'R209 (missing) / R210 / R211 / R212 / R213 / R214 / R215',
      screenBehavior: [
        {
          text:
            'True navigation depth is two hops in one branch: Student Card -> Name/Emergency/Friend -> Qualifications or Enrollment History. All other maintenance screens (Guarantor, Family, Current Address, High School Activities) are reached directly from the Student Card in one hop.',
          confidence: 'inferred',
          evidence: 'R208 drill-through table + R211 internal drill-throughs D01-D04',
        },
        {
          text:
            'No design document exists anywhere in the provided materials for Current Address maintenance (R209). Its business rules must be inferred from the database table structure and from the Guarantor screen\'s read-only mirror of the same data — nothing about its exact validation, dropdown behavior, or button labels is confirmed.',
          confidence: 'unknown',
          evidence: 'Directory listing + grep confirm no R209 file exists',
        },
      ],
      fieldRules: [
        {
          field: 'Guarantor address block',
          rule:
            'A "Same as student address" checkbox triggers a copy-down of postal code / prefecture / city / town / lot / building from the student\'s own current-address record. The stated precedence order between typed input, postal-code lookup, and this checkbox is written out of sequence in the source document (①③②) and is genuinely ambiguous — do not assume a specific order without client confirmation.',
          confidence: 'unknown',
          evidence: 'R210 sheet 02_2, rows 81-84',
        },
        {
          field: 'Name fields (all 4: last/first x kana/kanji)',
          rule:
            'Every time a name field changes, the PRIOR value must be archived into a matching "old name" column on the same record. If the prior value was NULL, it must be converted to an empty string before archiving (this exact NULL-handling was a real, previously-fixed production bug).',
          confidence: 'confirmed',
          evidence: 'R211 confirmation-sheet rows 63-66; changelog SG-00052',
        },
        {
          field: 'Life/Vital Status (生死区分)',
          rule:
            'Stored as `*` = deceased, `9999` = a sentinel the Node.js integration layer converts to NULL on write; NULL displays as "alive". This 9999-to-NULL conversion is a backend responsibility, not a UI concern.',
          confidence: 'confirmed',
          evidence: 'R211 rows for I23',
        },
        {
          field: 'On-campus Friends (学内友人)',
          rule:
            'Fixed 3-friend-slot design (friend1/2/3 x name/department/grade), hard-coded as denormalized columns on one row per student — not a child table, so a student can never have more than 3 friends recorded.',
          confidence: 'confirmed',
          evidence: 'R211, table t_002_student_friends structure',
        },
        {
          field: 'Department name shown on every maintenance screen',
          rule:
            'Must always be scoped to the student\'s admission date, using the shared filter: admission date falls between the department\'s start and end validity dates. This is a mandatory rule repeated verbatim across all 6 maintenance screens (R210-R215).',
          confidence: 'confirmed',
          evidence: 'Recurs identically in R210, R211 (and elsewhere)',
        },
      ],
      dropdownRules: [
        {
          field: 'Prefecture (都道府県) on address fields',
          source: '001_TBL_都道府県',
          rule: 'Code 98 = "Overseas" — when selected, the prefecture display renders as a half-width space rather than a prefecture name.',
          confidence: 'confirmed',
          evidence: 'R210 note',
        },
        {
          field: 'Friend department dropdown',
          source: '001_TBL_学科, filtered to non-null 学科略号 (department abbreviation)',
          rule: 'Records with a NULL department abbreviation must be excluded from this specific dropdown\'s source query.',
          confidence: 'confirmed',
          evidence: 'R211 row 194',
        },
      ],
      importExportRules: [],
      validationRules: [
        {
          field: 'Guarantor screen — all input fields',
          rule:
            'Every field is individually optional; there is no documented "at least one field required" rule. The only guard is a generic error/no-input state flag.',
          confidence: 'confirmed',
          evidence: 'R210 §"入力確認"',
        },
        {
          field: 'Handler/responder-style free-text fields (e.g. 対応内容-equivalent on this module\'s screens)',
          rule:
            'Character-limit validations are individually specified per field (e.g. names ≤20 chars, phone ≤15 chars) — see per-field notes; there is no shared universal limit.',
          confidence: 'confirmed',
          evidence: 'R210 I06-I29',
        },
      ],
      errorConfirmationRules: [
        {
          trigger: 'Save with validation errors present',
          message: 'Generic error/no-input/proceed 3-state variable, computed as: errors>0 -> "あり" (has errors); nothing entered -> "入力なし" (no input); else -> "なし" (proceed).',
          confidence: 'confirmed',
          evidence: 'Identical formula appears on all 6 maintenance screens',
        },
        {
          trigger: 'Update/Save on any of the 6 maintenance screens',
          message: 'Always routes through an intermediate confirmation page ("以下の内容で追加します。よろしいですか？") before the actual save commits.',
          confidence: 'confirmed',
          evidence: 'R210/R211/R213/R214/R215 confirmation-page pattern',
        },
      ],
      relatedData: [
        { table: 'm_002_guarantor_master (正保証人MST)', note: 'One row per student — update-only, no create/delete on this screen', confidence: 'confirmed' },
        { table: 'm_002_student_current_address (学生現住所MST)', note: 'One row per student; canonical source for the "same as student" copy-down', confidence: 'confirmed' },
        { table: 't_002_student_friends (学内友人)', note: 'Fixed 3-slot friend record per student', confidence: 'confirmed' },
        { table: '002_TDAT_正保証人MST更新記録', note: 'Guarantor change-history/audit log — no documented producer in these design docs', confidence: 'unknown' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'Please supply the R209 (Current Address) design document — no field-level spec exists in the provided materials.', evidence: 'No R209 file found anywhere' },
        { priority: 'important', text: 'What is the correct precedence order when postal-lookup, "same as guarantor," and manual entry conflict on the address block?', evidence: 'R210 rows 81-84, out-of-sequence numbering' },
        { priority: 'critical', text: 'Should On-Campus Friends and Hobbies/Special Skills be implemented? Currently 0% present in the mock despite being core fields of this screen.', evidence: 'R211 I39-I47' },
      ],
    },
    {
      key: 'outputs',
      label: 'Output / Export Screens (Download, Labels, Photo Inquiry, Enrollment Summary, Summary by Prefecture, International Students)',
      cognosDoc: 'R216 / R217 / R218 / R219 / R220 / R241',
      screenBehavior: [
        {
          text:
            'Download (R216) and the International Student screen (R241) have OPPOSITE "no filter entered" behaviors: Download with nothing checked produces an EMPTY Excel file, while International Student search with nothing entered shows ALL records. This is a genuine legacy UX inconsistency, not a mistake in one or the other — both rules are documented as designed.',
          confidence: 'confirmed',
          evidence: 'R216 §"チェックボックスで選んだ項目..."; R241 §"画面上で入力した項目の検索結果を表示"',
        },
        {
          text:
            'Summary by Prefecture (R220) has NO input/prompt screen at all — every filter is hardcoded (currently-enrolled only, undergraduates only, valid prefecture names only, latest department names only). It is a fully static, parameter-less pivot report.',
          confidence: 'confirmed',
          evidence: 'R220 sheet list has no "02. プロンプト設計" sheet',
        },
        {
          text:
            'The International Student screen is NOT restricted to foreign nationals — its base population is a LEFT JOIN from the full student roster to the international-student table, so a search with no filters returns all students, most with blank international-specific columns.',
          confidence: 'confirmed',
          evidence: 'R241 filter F01 + screenshot showing 326 mostly-blank result rows',
        },
      ],
      fieldRules: [
        {
          field: 'Download category checkboxes (11 total)',
          rule:
            'Checking a category exports its data; leaving all unchecked produces a genuinely empty Excel workbook — this is explicit: "checking nothing is NOT the same as output everything." Several categories (guarantors, pre-admission, friends, family, seminars) exist as checkboxes in the mock but currently have no effect on the exported file at all.',
          confidence: 'confirmed',
          evidence: 'R216 §"チェックボックスで選んだ項目のデータを出力する"',
        },
        {
          field: 'Output structure (Download)',
          rule:
            'One "Master" sheet (one row per student) plus up to 5 separate repeating-record sheets — but ONLY for categories that are naturally one-to-many (qualifications, scholarships, club activities, academic transfers, international-student info). Guarantor/pre-admission/friends/family/seminar data merges into the Master sheet as extra columns; it does not get its own sheet.',
          confidence: 'confirmed',
          evidence: 'R216 output-structure table',
        },
        {
          field: 'Label paper size (印刷設定/用紙選択)',
          rule:
            'Exactly 2 fixed paper options exist: A4 10-up (2x5) and B4 20-up (4x5). No other sizes are defined anywhere in the source design.',
          confidence: 'confirmed',
          evidence: 'R217 P16',
        },
        {
          field: 'Photo file path (写真照会)',
          rule:
            'Photos are static files on the report server, named exactly `<student_id>.jpg` in a fixed relative folder — not stored as DB BLOBs. No documented fallback/placeholder behavior exists for a missing file.',
          confidence: 'confirmed',
          evidence: 'R218 formula for 顔写真',
        },
        {
          field: 'Enrollment Summary counts (在籍者集計)',
          rule:
            'Enrolled and On-Leave counts are always CURRENT-STATE counts, unrelated to whichever fiscal year was entered. Withdrawal/Expulsion/Deregistration counts ARE scoped to the entered fiscal year, using a Japanese-academic-year rule (a date in Jan-Mar counts toward the PREVIOUS fiscal year). A naive "filter the whole dataset by fiscal year" implementation would incorrectly zero out current enrolled/leave counts for past years.',
          confidence: 'confirmed',
          evidence: 'R219 design-doc comments',
        },
        {
          field: 'Summary by Prefecture bucketing (都道府県別集計)',
          rule:
            'The prefecture bucket is derived from the GUARANTOR\'s registered prefecture, not the student\'s own address and not the student\'s high school. "Origin prefecture" in this report means the guarantor\'s mailing address.',
          confidence: 'confirmed',
          evidence: 'R220 JOIN note',
        },
      ],
      dropdownRules: [
        {
          field: 'Residence status (在留資格) — International Student screen',
          source: 'Fixed list of exactly 4 values',
          rule: 'Student (留学) / Long-term resident (定住) / Permanent resident (永住) / Family stay (家族滞在). No other values exist in the source design.',
          confidence: 'confirmed',
          evidence: 'R241 P-series fields',
        },
      ],
      importExportRules: [
        {
          text:
            'Download (R216): Excel export. Role-based field/checkbox visibility exists in the design (session flags for Student Support / System Admin / Career Support departments control which of the 11 categories are even visible) — none of this permission gating is implemented in the mock; every field is visible to every user in the prototype.',
          confidence: 'confirmed',
          evidence: 'R216 visibility rule for P19/P20/P23-28',
        },
        {
          text:
            'Label Printing (R217): the result grid\'s postal-code column switches between the student\'s own postal code and the guarantor\'s postal code depending on which of the 4 print-setting options is selected (Primary Guarantor / Student Current Address / Student Name only / Joint Address).',
          confidence: 'confirmed',
          evidence: 'R217 print-setting remark',
        },
        {
          text:
            'Photo Inquiry (R218): output is paginated with a page break inserted at every change of department, sorted first by department code, then by grade + student ID ascending within each page.',
          confidence: 'confirmed',
          evidence: 'R218 "※学科で改ページ" comment',
        },
      ],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: 't_002_international_student (留学生)', note: '14 columns; no design document exists for its own Update/New-Registration screens', confidence: 'unknown' },
        { table: 'm_002_student_no_management, m_002_student_basic_info, m_002_guarantor_master', note: 'Feed the Download Master sheet', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'StudentDownload.jsx silently drops guarantor/pre-admission/friends/family/seminar data even when checked. Acceptable scope cut, or must these be added to match production?', evidence: 'R216 output-structure table vs. StudentDownload.jsx' },
        { priority: 'critical', text: 'Confirm the photo-storage strategy for the new system and the desired behavior for students with no photo on file.', evidence: 'R218 "顔写真" formula' },
        { priority: 'critical', text: 'Should the migrated International Student screen show ALL students (per the Cognos LEFT JOIN design) or remain restricted to non-Japanese students (current mock behavior)? This is a fundamental scope decision.', evidence: 'R241 filter F01' },
      ],
    },
    {
      key: 'certificates-candidates',
      label: 'Certificates (Graduation / Transcript, JP+EN) and Candidates/Successful-Applicant',
      cognosDoc: 'R242 (Certificates) / R201 (Candidates)',
      screenBehavior: [
        {
          text:
            'Certificates (R242) has no interactive input screen and no drill-throughs at all — it is pure report output. It is always invoked with a specific student + student-classification passed in as parameters by the calling screen (typically the Student Card); there is no ad-hoc certificate search UI.',
          confidence: 'confirmed',
          evidence: 'R242 empty button/drill-through tables',
        },
        {
          text:
            'One workbook drives 4 output variants via a single certificate-type parameter: Academic Transcript (JP), Graduation Certificate (JP), Graduation Certificate (EN), Academic Transcript (EN).',
          confidence: 'confirmed',
          evidence: 'R242 PRM_証明書CD values 1-4',
        },
        {
          text:
            'Candidates (R201) bundles Tack Seal printing and Photo Inquiry as internal pages of the SAME report object — reachable only by re-invoking R201 itself with a different render-mode flag, not as separate report objects. This conflicts with the master screen list, which marks the equivalent candidate-specific rows "Not included in the migration."',
          confidence: 'confirmed',
          evidence: 'R201 drill-through/page structure vs. NITAS_Screen_List.xlsx rows 34-35',
        },
      ],
      fieldRules: [
        {
          field: 'Degree title text (卒業証明書 / Graduation Certificate)',
          rule:
            'Format changed on a specific historical cutover date (1992-03-02). Graduations before that date use old-style degree names (e.g. 工学士); on/after that date, current-style names (e.g. 学士（工学）) are used. Both formats must be reproduced depending on the student\'s actual graduation date — this is a real historical business rule, not a display preference.',
          confidence: 'confirmed',
          evidence: 'R242 CASE expression for degree text',
        },
        {
          field: 'Department name on certificates',
          rule:
            'Two hardcoded historical overrides exist on top of the normal department-name resolution: department code 2 (Electrical) shows the literal old name for student IDs starting with year ≤1983; department code 4 (Systems) shows its old literal name for student IDs starting with year ≤2008. After those respective cutover years, the current department-master name is used instead.',
          confidence: 'confirmed',
          evidence: 'R242 department-name-resolution logic',
        },
        {
          field: 'Grade text substitution (Academic Transcript)',
          rule:
            'An "N" grade code displays as "合" (Pass) on the Japanese transcript but as "P" on the English transcript — same underlying grade, different displayed text depending on which certificate variant is being rendered.',
          confidence: 'confirmed',
          evidence: 'R242 grade CASE expression',
        },
        {
          field: 'Sex field, English Academic Transcript only',
          rule:
            'Contains a literal, confirmed typo in the underlying report expression: prints "Mail" instead of "Male" for male students. This is presumably still live in the production legacy system. The equivalent field on the English Graduation Certificate does NOT have this bug.',
          confidence: 'confirmed',
          evidence: 'R242 item R54 CASE expression',
        },
        {
          field: 'Grading-scale legend (Academic Transcript)',
          rule:
            'The letter-grade tally header and legend change definition depending on the student ID\'s year: IDs from year ≤2000 use a 4-tier scale (A/B/C); IDs from year ≥2001 use a 5-tier scale (AA/A/B/C) — this is a real historical grading-policy change, not a display bug.',
          confidence: 'confirmed',
          evidence: 'R242 grading-scale legend logic',
        },
      ],
      dropdownRules: [
        {
          field: '入試区分 (Exam Type) / 受験学科・専攻学科 (Dept./Major Applied To) — Candidates search',
          source: 'RESOLVED (this pass): 010_TBL_受験番号入試区分 + 010_TBL_受験番号受験学科 (undergrad) / 010_TBL_大学院受験番号入試区分 + 001_TBL_学科 (everyone else)',
          rule:
            'Both fields now genuinely swap their entire source list based on Student Class, per 【別紙】受験番号採番ロジック — not just re-filtered options from one shared list. ⚠ the REAL code/label lists for these 4 master tables were never supplied with the design workbook (only the appendix\'s digit-width/structural rule was) — the current code lists (UNDERGRAD_EXAM_TYPE_MASTER etc. in mockData.js) are a plausible placeholder set built to match the digit-width rule, not a confirmed real code list. Needs the actual master data before this is production-accurate.',
          confidence: 'confirmed',
          evidence: 'R201 【別紙】受験番号採番ロジック; src/services/mockData.js UNDERGRAD_EXAM_TYPE_MASTER/GRAD_EXAM_TYPE_MASTER/etc.',
        },
      ],
      importExportRules: [
        {
          text:
            'RESOLVED (this pass): the previous CSV survey-import (staging-table population) and batch student-promotion workflow — both confirmed scope discrepancies against the master screen list\'s "Not included in the migration" rows — have been REMOVED. R201\'s own design contains neither feature anywhere; this rebuild follows R201\'s design exactly rather than preserving functionality the client\'s own scope document excludes. If either capability is still wanted, it should be scoped and specified as new work, not re-added silently under the R201 umbrella.',
          confidence: 'confirmed',
          evidence: 'Candidates.jsx (removed) vs. NITAS_Screen_List.xlsx rows 27, 29-39; R201 has no import/promotion screens at all',
        },
      ],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '024_証明書番号管理', note: 'Certificate serial-number/audit table, gated by certificate type + current fiscal year', confidence: 'confirmed' },
        { table: '010_T_合格者調査票', note: 'Candidate survey record — the real source table for every field on the rebuilt Candidates screens', confidence: 'confirmed' },
        { table: '010_TBL_受験番号入試区分 / 010_TBL_大学院受験番号入試区分 / 010_TBL_受験番号受験学科', note: 'Exam-type and dept/major master tables for the exam-number encoding scheme — schema/structure confirmed via the appendix, but real row data not supplied', confidence: 'unknown' },
        { table: '010_WT_合格者調査票取込 / 009_合格者登録バッチログ', note: 'CSV-import staging and batch-promotion log tables — no longer used by the Candidates screens after this pass, since neither feature exists in R201\'s own design. Left undocumented here only as a historical note, not as an in-scope table.', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'important', text: 'Confirm whether migration should reproduce the "Mail"/"Male" typo exactly (byte-for-byte legacy parity) or fix it.', evidence: 'R242 item R54' },
        { priority: 'critical', text: 'RESOLVED (this pass): Tack Seal and Photo Inquiry are now built as genuine internal pages of the Candidates search flow (drill-throughs D07/D08), matching R201\'s own design rather than treating the master screen list\'s "not included" tag as authoritative. If the client\'s scope document is meant to override R201 here, that would need to be raised explicitly — this pass assumed R201\'s own design is correct per the instruction to rebuild "entirely based on R201\'s design and rules."', evidence: 'R201 drill-through/page structure; src/pages/Candidates/CandidatesLabels.jsx, CandidatesPhotos.jsx' },
        { priority: 'important', text: 'Supply the real code/label lists for the 4 exam-type/dept master tables referenced by 【別紙】受験番号採番ロジック — the current mock uses a plausible placeholder set, not confirmed production codes.', evidence: 'R201 appendix gives structure only, no row data' },
        { priority: 'important', text: 'Who assigns the sequence-number portion of a new exam number (the last 2-3 digits) when registering a new candidate via B01/D02? R201 documents the NUMBERING SCHEME (digit layout) but not the numbering AUTHORITY (who/what allocates the next sequence value, or how collisions are prevented).', evidence: 'R201 【別紙】受験番号採番ロジック has no allocation-authority section' },
        { priority: 'clarification', text: 'Pre-enrollment candidates (especially newly-registered ones via B01) may have no guarantor address on file yet — confirm whether Tack Seal printing should simply skip them (current mock behavior, mirroring Scholarships\' §6.2 "drops out of the run" rule) or block/warn some other way.', evidence: 'R201 03_1 sheet has no explicit no-guarantor handling rule' },
      ],
    },
  ],
};

export default studentInfo;
