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
            'This is NOT a nationality picker. It is a single checkbox meaning "has a non-blank nationality value" (i.e., an is-foreign-national toggle). RESOLVED: the mock now implements it as a single checkbox (foreignNationalOnly) in StudentSearch.jsx, matching the design doc — the earlier country-selector mismatch this note originally flagged has already been fixed.',
          confidence: 'confirmed',
          evidence: 'R207 §1.6 filter #20; src/pages/StudentInfo/StudentSearch.jsx',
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
            'Present in a later design revision but not wired to any result column — business purpose on a student SEARCH screen (rather than the certificate-issuance screen) is unclear. RESOLVED (this pass): It is now implemented in the mock UI as `certPrintDateRange`.',
          confidence: 'confirmed',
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
            'RESOLVED (this pass): the R209 (現住所) design document was supplied in a later delivery (src/student_information/Module/R209_Cognos_設計書_【学生情報保守】現住所.txt) and has now been fully analyzed. R209 is update-only (the current-address row always pre-exists per student), has its own "same as guarantor address" checkbox (mirroring the Guarantor tab\'s own "same as student address" checkbox in the opposite direction), and shares an identical 3-tier field-value-priority rule with R210: explicit typed input > postal-code-lookup value > "same as X" copy. Both the reciprocal checkbox and the field-length limits (postal 8, ward/city 16, town 30, street 20, building 30, phone 15) are now implemented in StudentDetail.jsx\'s Address tab.',
          confidence: 'confirmed',
          evidence: 'R209 §01 overview + §02_1/02_2 field/rule tables; Node_設計書_現住所(更新).txt',
        },
        {
          text:
            'R209\'s own overview text is a near-verbatim copy of R210\'s ("学生一名の正保証人の情報を更新する" — literally says "update one student\'s primary GUARANTOR info" on the CURRENT ADDRESS screen\'s own overview sheet). Treated as a spec-authoring copy/paste artifact, not a real behavioral rule — R209 does update 現住所 (current address), not guarantor data.',
          confidence: 'confirmed',
          evidence: 'R209 §01 row 12 vs R210 §01 row 12 (identical wording)',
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
        {
          field: 'Qualifications / License (資格免許, R212) — now implemented as its own tab',
          rule:
            'Genuinely list-like: a student can hold multiple distinct qualification rows, keyed by 学生分類CD+学籍番号+資格内容 (資格内容 is part of the key, so no duplicate content per student). No documented maximum count. 資格内容 required on new registration (<=28 chars); 取得年 optional, positive integer <=4 digits. The registration screen\'s 資格内容 dropdown is sourced from the master list TBL_資格内容; the update screen\'s equivalent dropdown is sourced from the student\'s own existing 資格免許MST rows — a real domain-list difference, not an error, per the source doc.',
          confidence: 'confirmed',
          evidence: 'R212 §02_1/02_2/02_3 field tables; Node_設計書_資格免許.txt',
        },
        {
          field: 'Family Structure (家族構成, R213) — now implemented as its own tab',
          rule:
            'The OPPOSITE cardinality model from Qualifications: exactly 5 fixed family-member slots (氏名1-5/続柄1-5/職業又は学校1-5/年齢1-5/備考1-5) stored as flat columns on one row per student, update-only, with NO add/remove capability — "records are never newly registered from this screen." Every field in every slot is independently optional. Field lengths: name <=16, relation <=6, occupation/school <=10, remarks <=36, age positive integer (Cognos UI says <=3 digits; the Node interface schema says <=4 — flagged as a probable copy-paste carry-over from Qualifications\' 取得年 spec, not resolved).',
          confidence: 'confirmed',
          evidence: 'R213 §02_1/02_2 field tables; Node_設計書_家族構成更新.txt',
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
        { priority: 'important', text: 'What is the correct precedence order when postal-lookup, "same as guarantor," and manual entry conflict on the address block? The mock now implements a plausible reading (typed input > postal lookup > "same as X" copy) but the source doc\'s own footnote numbering (①③②) is genuinely out of sequence and unconfirmed.', evidence: 'R209/R210 confirm-screen footnotes, rows out-of-sequence' },
        { priority: 'resolved (this pass)', text: 'On-Campus Friends, Hobbies/Special Skills, blood type, RH factor, relationship-to-guardian, published name, and name-change date are all now implemented on the Personal/Friends tabs.', evidence: 'R208 R12/R19/R20/R26; R211 I06-I49' },
        { priority: 'important', text: 'R212\'s update-screen 資格内容 dropdown reads from the student\'s own existing rows, while the registration screen\'s equivalent dropdown reads from the TBL_資格内容 master — confirm this asymmetry is intentional before assuming the mock\'s single shared free-text input (rather than two differently-sourced dropdowns) is an acceptable simplification.', evidence: 'R212 §02_1 row 74 vs §02_2 row 64' },
        { priority: 'clarification', text: 'R213\'s Node update endpoint\'s keyParams lists only 学籍番号 (no 学生分類CD), while the Cognos confirmation screen shows both as hidden PK-like fields — confirm whether 学生分類CD is genuinely part of 002_家族構成MST\'s key.', evidence: 'R213 Node §01-1 rows 46-47 vs Cognos §02_2 rows 143-144' },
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
        {
          text:
            'RE-EXAMINED (this pass): the R241 base-population claim above conflicts with a second, equally-plausible reading of the same filter text. R241\'s own filter table lists `[更新日時] is not null` on the 留学生 table with NO 必須/オプション flag, which — read literally — scopes results to students who ALREADY HAVE a 留学生 record, not "every student via LEFT JOIN." Neither this document nor the one that produced the LEFT-JOIN claim above can be fully reconciled from the extracted text alone; the mock currently keeps its existing "non-Japanese nationality only" filter, which is a THIRD plausible reading, different from both. All three readings are live possibilities. This is the single largest open scope question for this screen and should be resolved with the client\'s actual running report / a real screenshot before further work, rather than picking one interpretation silently.',
          confidence: 'unknown',
          evidence: 'R241 §03 row 77 filter text vs. the LEFT JOIN claim above (also sourced from R241, different reading)',
        },
        {
          text:
            'International Student maintenance (R239 update / R240 new-registration) is a SINGLE Cognos report with two entry variants sharing one field layout, funneling into one shared confirmation page before the actual save — not two independent screens. New Registration is really "attach the first 留学生 row to an existing student," gated by a 3-state variable that blocks the Update button until a valid 学籍番号 resolves to a real student; it is not a blank ad-hoc form.',
          confidence: 'confirmed',
          evidence: 'R239/R240 §01 overview + §02_2 rows 176-186 (New-Registration precondition variables)',
        },
        {
          text:
            'RESOLVED (this pass): StudentInternational.jsx\'s edit modal previously covered only ~4 of the ~14 documented 留学生 fields (Student ID/Name/Nationality/Visa Type/one expiry date). Now implements all of them: romanized name (<=50 chars), residence-status dropdown expanded to the full 6-value list (was missing その他 and blank), period-of-residence text (<=10), separate start/end residence dates, residence card number (<=15), housing insurance status + its own expiry date, activity-outside-status-of-residence, and special notes (<=80, multiline). Nationality is now read-only in the edit modal (it belongs to 002_学籍基本情報MST, not to this screen, per the source doc) instead of being directly editable here.',
          confidence: 'confirmed',
          evidence: 'R239/R240 field tables R01-R18; src/pages/StudentInfo/StudentInternational.jsx',
        },
        {
          text:
            'The Cognos label for the housing-insurance field is 在宅総合補償 ("at-home") while the Node/DB column is named 住宅総合補償 ("housing") — almost certainly the same field with a typo in one of the two source documents (在宅/住宅 look nearly identical). Not resolved either way; the mock uses one field internally and labels it "Housing Insurance" without picking a side on the kanji.',
          confidence: 'unknown',
          evidence: 'R239/R240 §02_1 rows 77-78 vs Node §01-1/01-2 field names',
        },
      ],
      fieldRules: [
        {
          field: 'Download category checkboxes (11 total)',
          rule:
            'Several categories (guarantors, pre-admission, friends, family, seminars) exist as checkboxes in the mock but previously had no effect on the exported file at all. RESOLVED (this pass): They are now implemented and generate their respective sheets with mock data.',
          confidence: 'confirmed',
          evidence: 'R216 §1.5; code inspection of StudentDownload.jsx',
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
            'IMPLEMENTED (this pass): the Student Card\'s Certificates tab previously had a bare 2-button preview modal with no historical logic at all. Now implements all of R242\'s documented rules for 4 document variants (JP/EN x Graduation-or-Completion-Certificate/Academic-Transcript): the degree-name cutover at 1992-03-02 (legacy 工学士/工学修士 vs current 学士（工学）/修士（工学）), the "在籍期間証明書" (Certificate of Enrollment Period) title for non-graduates added in v1.6, department-name historical overrides keyed on admission year [ASSUMED mapped onto this mock\'s M/E/I departments rather than the source doc\'s literal numeric dept codes 2/4 — see fieldRules], the N->合/P and T->認/T grade-code display mapping, the year-2000/2001 grading-scale-legend split, explicit "0" credit display, and per-(証明書CD, fiscal-year) sequential certificate numbering via a new mockDb.getNextCertificateNumber() counter matching the Node 証明書番号管理 design. The English Transcript\'s documented "Mail"/"Male" typo (R242 item R54) is reproduced faithfully for legacy parity — see the existing open question below on whether to keep or fix it.',
          confidence: 'confirmed',
          evidence: 'R242 §02_1/02_2 full field walkthrough + business rules 5-9; src/pages/StudentInfo/StudentDetail.jsx certificate modal',
        },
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
            'Contains a literal, confirmed typo in the underlying report expression: prints "Mail" instead of "Male" for male students. This is presumably still live in the production legacy system. The equivalent field on the English Graduation Certificate does NOT have this bug. IMPLEMENTED (this pass) exactly as documented — the mock\'s English Transcript prints "Mail", the English Graduation Certificate prints "Male" — pending the open question below on whether legacy byte-for-byte parity is actually wanted long-term.',
          confidence: 'confirmed',
          evidence: 'R242 item R54 CASE expression',
        },
        {
          field: 'Department-name historical overrides — mapping onto this mock\'s M/E/I departments',
          rule:
            '[ASSUMED] The source doc keys its two historical department-name overrides (department code 2, pre-1984; department code 4, pre-2009) to its own numeric 001_TBL_学科 codes, which do not correspond 1:1 to this mock\'s M/E/I department model. The mock reproduces the MECHANISM (a date-sensitive legacy department name lookup keyed on the student ID\'s admission year) using department "E" for the pre-1984 cutover and "I" for the pre-2009 cutover as stand-ins, not the literal source dept-code pairing. Needs the real 001_TBL_学科 code list before this is production-accurate.',
          confidence: 'unknown',
          evidence: 'R242 rows 517-524, 544-551; src/pages/StudentInfo/StudentDetail.jsx resolveCertificateDeptName()',
        },
        {
          field: 'Transcript grade table — no real grades data model',
          rule:
            '[ASSUMED] Neither mockData.js nor any other part of this codebase models actual per-subject grades (科目名/単位/評価). The Certificates tab\'s transcript preview renders 3 illustrative sample rows to demonstrate the documented grade-code mapping and zero-credit display rules, clearly labeled as sample data — it is not a real transcript.',
          confidence: 'unknown',
          evidence: 'R242 rows 282-317 (成績 table); src/pages/StudentInfo/StudentDetail.jsx SAMPLE_TRANSCRIPT_ROWS',
        },
        {
          field: 'Grading-scale legend (Academic Transcript)',
          rule:
            'The letter-grade tally header and legend change definition depending on the student ID\'s year: IDs from year ≤2000 use a 3-tier scale (A/B/C); IDs from year ≥2001 use a 4-tier scale (AA/A/B/C) — this is a real historical grading-policy change, not a display bug. IMPLEMENTED (this pass) in the Certificates tab\'s transcript preview.',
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
        { priority: 'important', text: 'Confirm whether migration should reproduce the "Mail"/"Male" typo exactly (byte-for-byte legacy parity) or fix it. IMPLEMENTED (this pass) as reproduced-faithfully, pending this decision — the mock\'s English Transcript prints "Mail" today.', evidence: 'R242 item R54' },
        { priority: 'critical', text: 'RESOLVED (this pass): Tack Seal and Photo Inquiry are now built as genuine internal pages of the Candidates search flow (drill-throughs D07/D08), matching R201\'s own design rather than treating the master screen list\'s "not included" tag as authoritative. If the client\'s scope document is meant to override R201 here, that would need to be raised explicitly — this pass assumed R201\'s own design is correct per the instruction to rebuild "entirely based on R201\'s design and rules."', evidence: 'R201 drill-through/page structure; src/pages/Candidates/CandidatesLabels.jsx, CandidatesPhotos.jsx' },
        { priority: 'important', text: 'Supply the real code/label lists for the 4 exam-type/dept master tables referenced by 【別紙】受験番号採番ロジック — the current mock uses a plausible placeholder set, not confirmed production codes.', evidence: 'R201 appendix gives structure only, no row data' },
        { priority: 'important', text: 'Who assigns the sequence-number portion of a new exam number (the last 2-3 digits) when registering a new candidate via B01/D02? R201 documents the NUMBERING SCHEME (digit layout) but not the numbering AUTHORITY (who/what allocates the next sequence value, or how collisions are prevented).', evidence: 'R201 【別紙】受験番号採番ロジック has no allocation-authority section' },
        { priority: 'clarification', text: 'Pre-enrollment candidates (especially newly-registered ones via B01) may have no guarantor address on file yet — confirm whether Tack Seal printing should simply skip them (current mock behavior, mirroring Scholarships\' §6.2 "drops out of the run" rule) or block/warn some other way.', evidence: 'R201 03_1 sheet has no explicit no-guarantor handling rule' },
      ],
    },
    {
      key: 'questionnaire',
      label: 'New-Student Admissions Questionnaire',
      cognosDoc: 'R243',
      screenBehavior: [
        {
          text:
            'R243 is a READ-ONLY report over pre-collected data, not a data-entry form — the design doc\'s own "プロンプト設計" (input-prompt) sheet is explicitly "なし" (none) and its "screen input items" section has a header row with zero data rows. It displays the one-time new-student entrance/orientation survey (入学時アンケート — "enrollment-time questionnaire", NOT a graduating-student or general/all-students survey), originally collected on paper. A companion view embeds the scanned original paper survey PDF directly.',
          confidence: 'confirmed',
          evidence: 'R243 §01 overview + "プロンプト設計: なし"; §03_2 iframe embed of the scanned PDF',
        },
        {
          text:
            'IMPLEMENTED (this pass): a new read-only "Admissions Questionnaire (R243)" tab was added to the Student Card (StudentDetail.jsx), sourced from a new mockDb.getQuestionnaireByStudent() accessor and QUESTIONNAIRE_SECTIONS field catalog (mockData.js) covering all 58 documented fields (R01-R58), grouped into the same logical sections the design doc\'s row groupings imply (respondent info, university-choice reasons, high-school study habits, subject-comprehension self-ratings, pre-admission assignment feedback, university-life plans, daily-life/circumstances, and the 2 late-added named-teacher fields). A structured-answers / scanned-paper-form view toggle mirrors the source design\'s two report pages (03_1 display screen vs. 03_2 survey-paper sheet with its embedded PDF); the scanned-form view documents the embed point (survey/入学前アンケートPDF.pdf) rather than faking a PDF viewer, since no scanned files exist in this mock environment. Only seeded for 2 of the 16 mock students (20261001, 20261002) — every other student correctly renders the tab\'s "no record on file" state, which is expected and correct per the design doc\'s framing of this as a one-time survey collected only from students at the moment of their own admission (students who enrolled before the survey existed, or who never submitted one, are expected to have no record).',
          confidence: 'confirmed',
          evidence: 'R243 field table R01-R58; src/pages/StudentInfo/StudentDetail.jsx (Questionnaire tab); src/services/mockData.js QUESTIONNAIRE_SECTIONS / getQuestionnaireByStudent()',
        },
      ],
      fieldRules: [],
      dropdownRules: [],
      importExportRules: [],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '入学時アンケート_学生支援課', note: 'Single upstream table, one row per student, backing all 58 question fields. IMPLEMENTED (this pass) as db.questionnaires in mockData.js, seeded for 2 of 16 mock students.', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'clarification', text: 'R243\'s question *types* (rating scale vs. free text vs. single/multi-choice) are never specified in the design doc since it is a read-only report of pre-collected paper-survey data, not an input form. The `type` tag on each field in QUESTIONNAIRE_SECTIONS (mockData.js) is an assumption inferred from the field\'s own label/context, not sourced from the document — confirm the real answer-value domains (and, ideally, obtain the actual paper survey form) before treating these types or the seeded sample answers as production-accurate.', evidence: 'R243 field table, all types marked [ASSUMED]' },
        { priority: 'clarification', text: 'Only 2 of 16 mock students were seeded with a questionnaire record, chosen arbitrarily to demonstrate both the populated and "no record on file" states. Confirm whether a wider or different seeding pattern (e.g. all current first-year/2026-admission students) is wanted for demo purposes.', evidence: 'src/services/mockData.js getQuestionnaireByStudent() seed data' },
      ],
    },
  ],
};

export default studentInfo;
