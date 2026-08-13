// Business rules for Module 5: Clubs (学内クラブ活動).
// Source: NITAS_Module5_Clubs.docx (R221, R222, R223, R224 design workbooks)
// and nitas-app/src/pages/Clubs/*.jsx.

const clubs = {
  key: 'clubs',
  label: 'Clubs',
  labelJp: '学内クラブ活動',
  sourceReport: 'NITAS_Module5_Clubs.docx',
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
      ],
      fieldRules: [
        {
          field: 'Member-count columns on the club master record (10 columns: by grade, by grade+gender, new-student count, total)',
          rule:
            'R221\'s own design document states explicitly, in a save-confirmation annotation, that these fields are "not updated here" — the maintenance screen displays them read-only and excludes them from its own save logic. The true write path is most likely R222 (Member Registration), via an increment/decrement state-transition table discovered while researching that sibling screen — though this connection is never stated directly in either document. The React mock for THIS screen (ClubsMaster.jsx) directly contradicts the documented rule by recalculating and saving these headcounts on every master-record save, while ClubsMembers.jsx implements none of the actual increment/decrement logic. This must be resolved as one coordinated fix across both screens, not two separate ones.',
          confidence: 'confirmed',
          evidence: 'R221 save-confirmation annotation: "not updated here"; ClubsMaster.jsx recalculates headcounts on save',
        },
      ],
      dropdownRules: [],
      importExportRules: [],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '002_学内ｸﾗﾌﾞMST', note: '51 columns, PK = club_code_year only, ~2,100 rows; holds the 10 member-count columns', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'What process actually writes the club master\'s 10 member-count columns, if not R221 itself?', evidence: 'R221 excludes them from its own save logic with no documented alternative writer' },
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
            'R223 (Member List) is tagged "Screen input required" in the master list despite reading as a pure report name — and this tag is confirmed ACCURATE here (unlike Module 4\'s R227, where an identical-sounding tag turned out to be a mislabeling error). R223\'s own design defines two explicit, screenshot-confirmed drill-throughs: clicking a member\'s student ID opens R222\'s update screen for that row, and a page-level Add button opens R222\'s registration screen for a new member. The React mock (ClubsRoster.jsx) implements NEITHER — student IDs render as plain text with no click handler, and there is no Add button anywhere in the component.',
          confidence: 'confirmed',
          evidence: 'R223 drill-through definitions + screenshot vs. ClubsRoster.jsx',
        },
        {
          text:
            'Club membership records are year-scoped by design (the membership table\'s key includes the academic year). No automatic "roll forward" mechanism exists anywhere in the documentation to copy a continuing member\'s row into the next year — registration is always a manual, one-student-at-a-time action. The design\'s own change history notes a real prior incident of staff accidentally re-registering an already-current member, consistent with there being no automated safeguard.',
          confidence: 'confirmed',
          evidence: 'Year-scoped composite keys; change-history incident note',
        },
      ],
      fieldRules: [
        {
          field: 'Grade, gender, and academic category on the membership row',
          rule:
            'Explicitly documented as copied ONCE from the student master at registration time and never re-synced afterward — a deliberate historical snapshot so a past year\'s roster still shows what grade a student held during that specific club-year. These fields are locked read-only on the update screen. If staff ever renew a membership by editing an existing row instead of creating a new year-keyed one, this snapshot goes stale with no built-in detection.',
          confidence: 'inferred',
          evidence: 'R222 field-lock behavior + registration workflow design',
        },
      ],
      dropdownRules: [],
      importExportRules: [],
      validationRules: [],
      errorConfirmationRules: [],
      relatedData: [
        { table: '002_学内ｸﾗﾌﾞ活動', note: '13 columns, PK = club_code_year + student_category_cd + student_no, ~44,400 rows', confidence: 'confirmed' },
        { table: '010_TBL_クラブ種別', note: '2 columns, 5 rows — club-type lookup', confidence: 'confirmed' },
      ],
      openQuestions: [
        { priority: 'critical', text: 'Implement the missing drill-through-to-edit and Add-new-member functionality on the Member List screen — currently entirely absent despite being the documented primary entry point into member management.', evidence: 'R223 drill-through definitions vs. ClubsRoster.jsx' },
        { priority: 'clarification', text: 'Has staff ever renewed a membership by editing an existing row rather than creating a new year-keyed one, causing the grade/gender/category snapshot to go stale?', evidence: 'No automated detection exists; question for current system users' },
      ],
    },
  ],
};

export default clubs;
