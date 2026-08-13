// Business rules for Module 4: Scholarships (奨学金管理).
// Source: NITAS_Module4_Scholarships.docx (R227, R228 design workbooks)
// and nitas-app/src/pages/Scholarships.jsx.

const scholarships = {
  key: 'scholarships',
  label: 'Scholarships',
  labelJp: '奨学金管理',
  sourceReport: 'NITAS_Module4_Scholarships.docx',
  screens: [
    {
      key: 'scholarships-main',
      label: 'Scholarship Payment Form (Ikueikai) + Scholarship Search/List/Update',
      cognosDoc: 'R227 (Payment Form, Finance Div.) + R228 (Search/List/Update, Student Support Div.)',
      screenBehavior: [
        {
          text:
            'R227 is tagged "Screen input required" in the master list, but its own design document shows no save/update/persistence action anywhere — default output is PDF, and the single button performs "search and render as PDF" in one step. This tag is very likely a master-list labeling error; the actual screen is a pure parameterized print/report generator, structurally the same kind as Module 1\'s Tack Seal / label-printing family.',
          confidence: 'inferred',
          evidence: 'R227 design doc has no save/persist action; output format = PDF',
        },
        {
          text:
            '`Scholarships.jsx` self-identifies as implementing R228 only. A full-file search confirms zero references to Ikueikai or transfer-form concepts — R227 has no UI counterpart at all despite its "High" priority tag.',
          confidence: 'confirmed',
          evidence: 'Scholarships.jsx has no R227-related code',
        },
      ],
      fieldRules: [
        {
          field: 'Scholarship record fields exported to Excel (R228)',
          rule:
            'RESOLVED (this pass): the export now lays out all 49 documented columns in the exact documented order, including the 2 hidden sort-key columns (学生分類CD, 学籍番号). The 7 loan/grant detail fields and 3 special-circumstance flags (income-linked repayment, disaster-reconstruction quota, foster-care grant eligibility) still have no backing field anywhere in mockData.js\'s scholarship records — those specific columns are filled with a visible "—" marker rather than a blank cell, so the gap stays legible in the output rather than silently reading as complete.',
          confidence: 'confirmed',
          evidence: 'src/pages/Scholarships/scholarshipExcel.js EXCEL_COLUMN_HEADERS + buildScholarshipExportRows',
        },
        {
          field: 'asset_Category (資産区分) and target_ym (対象年月)',
          rule:
            'Both are real, live columns on the scholarship record table but appear in neither the Search screen, the Update screen, nor the Excel export specification. Most likely added to the schema after the design document was last revised (2025-02-20) — business purpose and intended UI treatment are unknown. Not modeled in this pass\'s mock data rebuild since the design document itself gives no UI treatment to build against.',
          confidence: 'unknown',
          evidence: 'Live schema columns absent from R228\'s field tables',
        },
        {
          field: 'Primary key is 3 columns (学生分類CD + 学籍番号 + 奨学金№)',
          rule:
            'RESOLVED (this pass): mockDb.saveScholarship/deleteScholarship now key on all three parts, matching Note.md §4.1/§9. Previously keyed only on studentId+name, which could not represent a student holding two scholarships of the same name, and could not represent the two hidden sort-key columns\' role in the real primary key at all.',
          confidence: 'confirmed',
          evidence: 'src/services/mockData.js mockDb.saveScholarship/deleteScholarship',
        },
      ],
      dropdownRules: [
        {
          field: 'Support Category Detail (支援区分内訳)',
          source: 'One of seven real R228 lookup tables',
          rule: 'RESOLVED (this pass): wired into both the Search form (as a filter) and the Update table (as an editable column), reading from the shared SUPPORT_DIV_DETAIL_MASTER list.',
          confidence: 'confirmed',
          evidence: 'src/pages/Scholarships/ScholarshipsSearch.jsx, ScholarshipsUpdate.jsx',
        },
        {
          field: '種別 (Type), 金利 (Interest Rate), 保証 (Guarantee) code meanings',
          rule: 'Per Note.md §2.3/§8, the design document never states what these codes mean, only that they exist. The rebuilt Search form and Update table render the RAW characters only — no English gloss was invented for any of the three, on the doc\'s own explicit instruction.',
          confidence: 'confirmed',
          evidence: 'Note.md §8 — "DO NOT TRANSLATE 種別, 金利 or 保証 into English"',
        },
      ],
      importExportRules: [
        {
          text:
            'A scholarship change-history table (`002_T_奨学金変更履歴`) is never mentioned by name anywhere in R228\'s design workbook, yet its schema is column-for-column identical to the live scholarship table plus exactly two additions (update_date folded into the PK, and a delete_flag). Its row count exceeds the live table\'s, and activity timestamps track closely together. The working hypothesis — every insert/update/delete through R228\'s edit grid should write a corresponding snapshot into this history table — should be treated as a hard requirement unless the client says otherwise; omitting this write-behavior could silently break an audit trail Student Support staff or auditors currently depend on.',
          confidence: 'inferred',
          evidence: 'Schema shape + activity-timing correlation between the two tables',
        },
        {
          text:
            '"Import JASSO scholarship" is marked fully out of scope in the master list, but its staging table was created 2025-03-31 and last used roughly ten weeks before the report was written — this is a recurring government data feed, not a one-time historical load, and the legacy import process merges directly into the same table R228 maintains. A data-migration and ongoing-operations plan is very likely still required regardless of whether a React screen gets built for it.',
          confidence: 'confirmed',
          evidence: '511_WT_奨学金取込 staging table LAST_USED timestamp',
        },
      ],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '002_T_奨学金情報 (T_奨学金情報)', note: '48 columns, live scholarship record, PK includes student + scholarship-slot keys', confidence: 'confirmed' },
        { table: '002_T_奨学金変更履歴', note: '49 columns — undocumented but structurally near-certain audit-history table for the above', confidence: 'inferred' },
        { table: '511_WT_奨学金取込', note: 'JASSO staging table, actively used despite "out of scope" master-list tag', confidence: 'confirmed' },
        { table: '014_TBL_奨学金* (7 lookup tables)', note: 'Master data feeding the Update screen\'s dropdowns; master list cites only 2 of the 7, one inaccurately', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'Is a data-migration/ongoing-operations plan required for JASSO scholarship import even though the React screen itself is out of scope?', evidence: '511_WT_奨学金取込 LAST_USED activity' },
        { priority: 'important', text: 'Confirm the audit-history write-behavior hypothesis for 002_T_奨学金変更履歴 before omitting it from the migrated system.', evidence: 'Schema/activity correlation, not directly documented' },
        { priority: 'clarification', text: 'Correct R227\'s migration-status tag from "Screen input required" to a report/print-only classification.', evidence: 'R227 design doc has no persistence action' },
      ],
    },
  ],
};

export default scholarships;
