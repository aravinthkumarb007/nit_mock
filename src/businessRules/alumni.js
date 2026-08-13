// Business rules for Module 7: Alumni / Graduate-Faculty Management (卒業生教員管理).
// Source: NITAS_Module7_Alumni.docx (R235, R236/R237 design workbooks, plus a
// dedicated screen-verification PPTX) and nitas-app/src/pages/Alumni.jsx.

const alumni = {
  key: 'alumni',
  label: 'Alumni / Graduate-Faculty',
  labelJp: '卒業生教員管理',
  sourceReport: 'NITAS_Module7_Alumni.docx',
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
            'This module\'s "New Registration" and "Update" actions are NOT separate screens — R235\'s own design document is explicit that they are drill-through buttons handing the user off to Module 6\'s own R232/R233 screens, writing to the SAME table Module 6 catalogued. The only difference arriving via this module\'s path is that the record\'s category is pre-filled as one of the two alumni-teacher categories. Nothing in either module\'s documentation prevents a record created this way from later being edited through Module 6\'s own Correspondence interface, or describes what happens if the category value is changed away from an alumni-teacher category during an edit (silently removing that record from this module\'s own view). This is the single most significant finding of the whole project: two entire modules share one write-target table with no documented concurrency control, consistency check, or audit-trail differentiation.',
          confidence: 'confirmed',
          evidence: 'R235 drill-through definitions -> Module 6\'s R232/R233; corroborated independently from Module 6\'s own design doc',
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
        { table: '001_T_日工大通信発送先 (shared with Module 6)', note: 'Filtered to 発送分類CD IN (2,22) for this module\'s view', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'Resolve the concurrency/consistency question for the shared mailing-list table: what should happen if a record\'s category is edited away from an alumni-teacher category, and should Module 6 and Module 7 edits to the same record be coordinated?', evidence: 'No documented safeguard in either module' },
        { priority: 'important', text: 'Which report is actually invoked by the two label-printing buttons — the Scholarship-module report (per the Excel drill-through) or a report belonging to this module (per the PPTX)?', evidence: 'Three-way disagreement across R235 Excel, PPTX, and master screen list' },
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
            'Documented as having THREE possible values when the system displays a record back (middle school / high school / "other"), but the registration screen\'s own dropdown offers only the first two. Nothing explains how a record carrying the third value would ever get created if the only data-entry screen doesn\'t offer it.',
          confidence: 'unknown',
          evidence: 'Display-value domain vs. registration-screen dropdown options',
        },
      ],
      dropdownRules: [
        {
          field: 'School category',
          source: 'R236/R237 registration dropdown',
          rule: 'Currently offers only 2 of the 3 documented display values — see fieldRules above.',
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
        { table: '001_TCD_学校住所', note: 'School-address master, shared with Module 6, written ONLY through this module\'s R236/R237', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'clarification', text: 'How can a school record acquire the third ("other") category value if the only registration dropdown offers just two options?', evidence: 'Display-value domain vs. dropdown' },
        { priority: 'important', text: 'What role/department may perform the destructive delete action on a school-master record?', evidence: 'No documented access-control model in this or any module' },
      ],
    },
  ],
};

export default alumni;
