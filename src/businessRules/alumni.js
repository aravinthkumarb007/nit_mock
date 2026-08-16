// Business rules for Module 7: Alumni / Graduate-Faculty Management (卒業生教員管理).
// Source: R235_Cognos_設計書_【卒業生教員管理】検索・一覧.xlsx,
// R236,R237_Cognos_設計書_【卒業生教員管理】学校マスタ（新規登録・更新）.xlsx,
// Node_設計書_学校マスタ（登録・更新）.xlsx, and this pass's rebuilt
// src/pages/Alumni/{AlumniSearch,AlumniSchoolMaster}.jsx.
//
// REBUILT (this pass): this entry's core architectural finding — that
// alumni-teacher "records" are not a separate entity, but ordinary
// Correspondence dispatch rows filtered to 発送分類CD IN (2,22) — was
// already correctly identified by a prior pass (see the confirmed
// screenBehavior entry below, preserved from that analysis) but had NOT yet
// been acted on: the actual Alumni.jsx mock still stored these rows in a
// wholly separate `alumni` array with its own save/delete functions, and
// /alumni was a single monolithic route with no real /alumni/schools/:cd
// screen despite R236/R237 requiring one. This pass closes that gap: the
// module is now split into 2 real routes (R235 search/list, R236/R237
// school-master register/update) that read/write the SAME shared data
// mockData.js's dispatches and schoolMasters arrays Correspondence itself
// uses — see mockData.js's getAlumniTeachers()/saveAlumniTeacher() and
// getSchoolMasters()/saveSchoolMaster() for the unified implementation.

const alumni = {
  key: 'alumni',
  label: 'Alumni / Graduate-Faculty',
  labelJp: '卒業生教員管理',
  sourceReport: 'R235 + R236/R237 Cognos design workbooks + Node_設計書_学校マスタ（登録・更新）.xlsx',
  screens: [
    {
      key: 'alumni-search',
      label: 'Search/List + Adhesive Labels + Roster Printing + Excel Output',
      cognosDoc: 'R235 (Search/List, also the sole design source for 4 further output-format variants)',
      screenBehavior: [
        {
          text:
            'This module tracks graduates who went on to become teachers at high schools/middle schools. Rather than owning its own recipient data, it is built almost entirely on top of the SAME mailing-list table Module 6 (Correspondence/Dispatch) already documents, filtered down to two specific delivery categories.',
          confidence: 'confirmed',
          evidence: 'R235 table references match Module 6\'s 001_T_日工大通信発送先 filtered to 発送分類CD IN (2,22)',
        },
        {
          text:
            'This module\'s "New Registration" and "Update" actions are NOT separate screens — R235\'s own design document is explicit that they are drill-through buttons handing the user off to Module 6\'s own R232/R233 screens, writing to the SAME table Module 6 catalogued. IMPLEMENTED this pass: AlumniSearch.jsx\'s "卒業生教員追加 (B05)" button navigates to /correspondence/new (Module 6\'s own CorrespondenceForm) with the category pre-filled, exactly as R235\'s drill-through (D05/D09) specifies, rather than a separate Alumni-owned form. The unresolved half of this finding remains open: nothing in either module\'s documentation describes what should happen if a record\'s category is edited away from an alumni-teacher category during an edit made through Module 6\'s own interface (it would silently disappear from this module\'s view) — no concurrency control, consistency check, or audit-trail differentiation is documented for either module, and this rebuild does not invent one.',
          confidence: 'confirmed',
          evidence: 'R235 drill-through definitions -> Module 6\'s R232/R233; corroborated independently from Module 6\'s own design doc; AlumniSearch.jsx B05 button',
        },
        {
          text:
            'CONFIRMED this pass via direct reading of Node_設計書_学校マスタ（登録・更新）.xlsx: that workbook\'s own 処理概要 (process summary) field literally reads "「年度毎」のロッカー貸出登録管理をする。登録できる学生は、在籍者のみとなる。" ("manages per-fiscal-year locker rental registration; only enrolled students may register") — a description that has nothing to do with a school-address master and is a confirmed copy-paste artifact from an unrelated locker-management feature\'s design document. The actual REQUEST BODY schema documented on the same sheet (〒/add/s_name/F_ind/kencd/ken bindingParams, kbn+cd keyParams) is unambiguously the school-master fields R236/R237 describe, so this rebuild trusts the schema and ignores the mismatched prose description rather than reproducing a locker-rental narrative anywhere in the UI.',
          confidence: 'confirmed',
          evidence: 'Node_設計書_学校マスタ（登録・更新）.xlsx 01-1 処理概要 vs. its own REQUEST BODY schema',
        },
      ],
      fieldRules: [
        {
          field: 'Label-printing target report (both Adhesive Label variants)',
          rule:
            'The Excel workbook\'s own drill-through definitions state both label-printing buttons hand off to a Scholarship-module report. The PPTX deck covering the same screens names the hand-off target as a report belonging to THIS module instead. The master screen list states there is no separate design document at all beyond R235 itself. All three of this module\'s own reference sources disagree about which report actually gets invoked, and none of the materials resolve it.',
          confidence: 'unknown',
          evidence: 'R235 Excel drill-through defs vs. PPTX vs. master screen list — three-way disagreement',
        },
      ],
      dropdownRules: [],
      importExportRules: [
        {
          text:
            'Four further output-format variants (two label-printing modes, roster printing, Excel export) are all sourced from R235\'s own design sheets — not separate reports.',
          confidence: 'confirmed',
          evidence: 'R235 sheet 04 output-mode variants',
        },
      ],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '001_T_日工大通信発送先 (shared with Module 6)', note: 'Filtered to 発送分類CD IN (2,22) for this module\'s view. IMPLEMENTED this pass: AlumniSearch.jsx reads this via mockDb.getAlumniTeachers(), which filters the SAME mockData.js `dispatches` array Correspondence\'s own screens read/write — no separate `alumni` array remains.', confidence: 'confirmed' },
        { table: '001_TCD_学校住所 (shared with Module 6)', note: 'AlumniSearch.jsx\'s "卒業生在籍校のみ" unchecked branch reads this directly (via mockDb.getSchoolMasters()) to compute schools with NO alumni-teacher on file for the selected category — see fieldRules/screenBehavior above for the two-branch filter logic this pass corrected.', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'Resolve the concurrency/consistency question for the shared mailing-list table: what should happen if a record\'s category is edited away from an alumni-teacher category, and should Module 6 and Module 7 edits to the same record be coordinated?', evidence: 'No documented safeguard in either module' },
        { priority: 'important', text: 'Which report is actually invoked by the two label-printing buttons — the Scholarship-module report (per the Excel drill-through) or a report belonging to this module (per the PPTX)?', evidence: 'Three-way disagreement across R235 Excel, PPTX, and master screen list' },
        { priority: 'clarification', text: 'What are the real, complete option lists for the job-title and graduation-department dropdowns? This pass unified the two previously-DIFFERING inline lists (Correspondence\'s and Alumni\'s) into one shared source (correspondenceLogic.js JOB_TITLE_OPTIONS/GRAD_DEPT_OPTIONS), but neither original list was confirmed against a master-data source — the unification removes the inconsistency, not the underlying uncertainty.', evidence: 'No master-data table documented for either dropdown in any reviewed workbook' },
      ],
    },
    {
      key: 'alumni-school-master',
      label: 'School Master (New Registration / Update)',
      cognosDoc: 'R236 (New Registration) + R237 (Update)',
      screenBehavior: [
        {
          text:
            'The school-address master table has a clean, well-corroborated write-path story: R236/R237 are its ONLY write path. This module\'s own screen-verification deck names both of its own entry points (a clickable school code and an "add school" button from this module\'s search screen). Independently, Module 6\'s own design document — analyzed with no knowledge of this module\'s materials — documents two MORE entry points into these same two screens, from Module 6\'s own search screen. All three sources agree on the parameters passed. This is the strongest multi-source-corroborated relationship found anywhere in the project: Module 6\'s screens only READ the school master; this module\'s screens are where it gets WRITTEN.',
          confidence: 'confirmed',
          evidence: 'This module\'s own PPTX + Excel doc + independently-produced Module 6 report, all agreeing',
        },
      ],
      fieldRules: [
        {
          field: 'School category field',
          rule:
            'Documented as having THREE possible values when the system displays a record back (middle school / high school / "other"), but the registration screen\'s own dropdown offers only the first two. Nothing explains how a record carrying the third value would ever get created if the only data-entry screen doesn\'t offer it. This rebuild REPRODUCES the exact asymmetry rather than silently adding a 3rd registration option to "fix" it: AlumniSchoolMaster.jsx\'s registration dropdown offers only 0/1 (SCHOOL_KBN_REGISTER_OPTIONS), while the Update view can still DISPLAY a "9 その他" value read-only if a record somehow carries one — since the real system apparently has the same gap, papering over it would misrepresent what was actually specified.',
          confidence: 'unknown',
          evidence: 'Display-value domain vs. registration-screen dropdown options; AlumniSchoolMaster.jsx SCHOOL_KBN_DISPLAY vs. SCHOOL_KBN_REGISTER_OPTIONS',
        },
      ],
      dropdownRules: [
        {
          field: 'School category',
          source: 'R236/R237 registration dropdown',
          rule: 'Currently offers only 2 of the 3 documented display values — see fieldRules above. Reproduced as-is in AlumniSchoolMaster.jsx rather than resolved.',
          confidence: 'unknown',
          evidence: 'R236/R237 dropdown vs. display-value domain',
        },
      ],
      importExportRules: [],
      validationRules: [
        {
          field: 'Delete action on the school-master Update screen',
          rule:
            'A destructive delete operation is exposed directly on this update screen with no additional authorization gate described anywhere — consistent with the project-wide finding that no module has a documented access-control model.',
          confidence: 'confirmed',
          evidence: 'R237 delete action, no visible auth gate',
        },
      ],
      errorConfirmationRules: [],
      relatedData: [
        { table: '001_TCD_学校住所', note: 'School-address master, shared with Module 6, written ONLY through this module\'s R236/R237. IMPLEMENTED this pass: AlumniSchoolMaster.jsx reads/writes this via the SAME mockDb.getSchoolMasters()/saveSchoolMaster()/deleteSchoolMaster() functions Correspondence\'s own school-search widget (CorrespondenceForm.jsx) reads from — one shared array, no divergent copy.', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'clarification', text: 'How can a school record acquire the third ("other") category value if the only registration dropdown offers just two options?', evidence: 'Display-value domain vs. dropdown — deliberately reproduced, not resolved, in AlumniSchoolMaster.jsx (SCHOOL_KBN_DISPLAY vs. SCHOOL_KBN_REGISTER_OPTIONS)' },
        { priority: 'important', text: 'What role/department may perform the destructive delete action on a school-master record?', evidence: 'No documented access-control model in this or any module' },
        { priority: 'resolved', text: 'RESOLVED this pass: the school-master Node.js endpoint\'s own 処理概要 prose describes an unrelated locker-rental feature — confirmed as a copy-paste documentation artifact by cross-checking against the endpoint\'s own REQUEST BODY schema, which unambiguously matches R236/R237\'s fields. The schema was trusted; the locker-rental narrative is not reproduced anywhere in the UI.', evidence: 'Node_設計書_学校マスタ（登録・更新）.xlsx 01-1 処理概要 vs. its own REQUEST BODY schema' },
      ],
    },
  ],
};

export default alumni;
