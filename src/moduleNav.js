// Single source of truth for the app's module/menu structure — used by both
// the sidebar navigation (AppLayout.jsx) and the Business Rules module list
// (pages/BusinessRules/BusinessRules.jsx) so the two stay in sync by
// construction rather than by convention. Module keys match the
// businessRules/<key>.js data-file names 1:1.
//
// labelKey / labelJp: every module AND every individual screen now carries
// an i18n dictionary key (labelKey, resolved via t() in AppLayout.jsx) and a
// literal Japanese label (labelJp). Previously only the 7 top-level modules
// had labelJp and it was never actually read anywhere in the app — this
// wires it up and extends the same pattern to every screen entry so the
// whole sidebar (menus AND submenus) actually translates when the language
// switcher is used, not just the module headings.

export const moduleNav = [
  {
    key: 'student-info',
    label: 'Student Information',
    labelKey: 'nav_student_info',
    labelJp: '学生情報',
    path: '/students/search',
    screens: [
      { label: 'Search / Student Card', labelKey: 'nav_student_search', labelJp: '検索・学生カード', path: '/students/search' },
      { label: 'Download (Excel Export)', labelKey: 'nav_student_download', labelJp: 'ダウンロード（Excel出力）', path: '/students/download' },
      { label: 'Label / Tack Seal Printing', labelKey: 'nav_student_labels', labelJp: '宛名ラベル・タックシール印刷', path: '/students/labels' },
      { label: 'Photo Inquiry', labelKey: 'nav_student_photos', labelJp: '写真照会', path: '/students/photos' },
      { label: 'Enrollment Summary', labelKey: 'nav_student_summary', labelJp: '在籍者集計', path: '/students/summary' },
      { label: 'Summary by Prefecture', labelKey: 'nav_student_prefecture', labelJp: '都道府県別集計', path: '/students/prefecture' },
      { label: 'International Students', labelKey: 'nav_student_international', labelJp: '留学生情報', path: '/students/international' },
      // R201 (【合格者登録】合格者検索・一覧): previously a single-screen
      // sidebar entry pointing at one monolithic /candidates route. Rebuilt
      // as 6 real routes (Note: same split pattern used for Scholarships'
      // moduleNav entry) — only the Search entry point is a sidebar
      // destination; New Registration, Survey, List Print, Tack Seal, and
      // Photo Inquiry are all reached via the Search screen's own buttons,
      // carrying search criteria (or, for New Registration, deliberately
      // none) exactly like R201's drill-through table specifies — not
      // standalone destinations a user browses to directly.
      { label: 'Candidates', labelKey: 'nav_candidates', labelJp: '合格者', path: '/candidates/search' },
    ],
  },
  {
    key: 'learning-support',
    label: 'Learning Support',
    labelKey: 'nav_learning_support',
    labelJp: '学修支援',
    path: '/learning-support',
    // R24/R25 (Consultation Card + Search) and R26/R27/R28 (Reception Slip
    // List/Register/Summary) are two structurally separate flows (see
    // businessRules/learningSupport.js) — 2 sidebar destinations, matching
    // that split. The Consultation Card (R24) and Reception Slip
    // Register/Edit (R27) and Summary (R28) are reached only via their
    // respective search screens' own drill-throughs, not browsed to
        // directly, so only the 2 search/list entry points are sidebar items.
    screens: [
      { label: 'Consultation Search', labelKey: 'nav_learning_support_center', labelJp: '学修支援対応票検索', path: '/learning-support' },
      { label: 'Search/List', labelKey: 'nav_search_list', labelJp: '検索・一覧', path: '/learning-support/search-list' },
      { label: 'Reception Slip List', labelKey: 'nav_reception_slip_list', labelJp: '学修支援受付票一覧', path: '/learning-support/reception' },
    ],
  },
  {
    key: 'health-management',
    label: 'Health Management',
    labelKey: 'nav_health_management',
    labelJp: '保健管理',
    path: '/health',
    screens: [
      { label: 'Health Ledger', labelKey: 'nav_health_ledger', labelJp: '保健台帳', path: '/health/ledger' },
      { label: 'Health History', labelKey: 'nav_health_history', labelJp: '健康診断歴', path: '/health/history' },
      { label: 'Health Checkup Operations', labelKey: 'nav_health_checkup_ops', labelJp: '健康診断運用', path: '/health/checkup-ops' },
      { label: 'Clinic Visits', labelKey: 'nav_health_visits', labelJp: '保健室来室記録', path: '/health/visits' },
      { label: 'Clinic Diaries', labelKey: 'nav_health_diaries', labelJp: '保健室日誌', path: '/health/diaries' },
      { label: 'Clinic Injuries', labelKey: 'nav_health_injuries', labelJp: '傷病記録', path: '/health/injuries' },
    ],
  },
  {
    // R228: previously a single-screen module entry pointing at one
    // /scholarships route (a monolithic view-switcher). Now that the page
    // is genuinely 3 separate routes (Note.md §1's route table), split into
    // 2 sidebar entries — Search (the entry point; its own Screen 2 leads
    // to Labels via 4 buttons) and the editable Update table. Labels
    // (/scholarships/labels/:mode) is intentionally NOT a sidebar entry —
    // like Module 1's Tack Seal printing, it's a print-output screen always
    // reached via a button carrying search criteria, not a standalone
    // destination a user browses to directly.
    key: 'scholarships',
    label: 'Scholarships',
    labelKey: 'nav_scholarships',
    labelJp: '奨学金',
    path: '/scholarships/search',
    screens: [
      { label: 'Scholarships Search (奨学金検索)', labelKey: 'nav_scholarships_search', labelJp: '奨学金検索・一覧', path: '/scholarships/search' },
      { label: 'Scholarships Update (奨学金一覧・更新)', labelKey: 'nav_scholarships_update', labelJp: '奨学金一覧・更新', path: '/scholarships/update' },
    ],
  },
  {
    key: 'clubs',
    label: 'Clubs',
    labelKey: 'nav_clubs',
    labelJp: '学内クラブ活動',
    path: '/clubs/master',
    screens: [
      { label: 'Club Master', labelKey: 'nav_clubs_master', labelJp: 'クラブマスタ保守', path: '/clubs/master' },
      { label: 'Club Formation', labelKey: 'nav_clubs_formation', labelJp: '団体結成届', path: '/clubs/formation' },
      { label: 'Club Members', labelKey: 'nav_clubs_members', labelJp: 'クラブ会員登録・更新', path: '/clubs/members' },
      { label: 'Club Roster', labelKey: 'nav_clubs_roster', labelJp: 'クラブ構成会員名簿', path: '/clubs/roster' },
      // R225/R226 — new this pass; previously entirely unbuilt with no
      // route or screen anywhere in the app.
      { label: 'Member Count by Grade', labelKey: 'nav_clubs_member_count', labelJp: '構成会員数', path: '/clubs/member-count' },
      { label: 'Headcount by Organization', labelKey: 'nav_clubs_org_headcount', labelJp: '加盟団体別人数', path: '/clubs/org-headcount' },
    ],
  },
  {
    // R231/R232/R233: previously a single-screen module entry pointing at
    // one monolithic /correspondence route (which didn't even resolve to a
    // real file in this tree — see businessRules/correspondence.js's
    // openQuestions). Rebuilt as 3 real routes (search/list, new
    // registration, update) per the same split pattern used for
    // Candidates/Scholarships — only the Search entry point is a sidebar
    // destination; New Registration and Update are reached via Search's own
    // Add button and row clicks, carrying the originating category/record,
    // exactly like R231's drill-through table (D01/D03/D04) specifies.
    key: 'correspondence',
    label: 'Correspondence / Dispatch',
    labelKey: 'nav_correspondence',
    labelJp: '日工大通信発送先管理',
    path: '/correspondence/search',
    screens: [{ label: 'Correspondence / Dispatch', labelKey: 'nav_correspondence_screen', labelJp: '日工大通信発送先管理', path: '/correspondence/search' }],
  },
  {
    key: 'alumni',
    label: 'Alumni / Graduate-Faculty',
    labelKey: 'nav_alumni',
    labelJp: '卒業生教員管理',
    path: '/alumni',
    screens: [{ label: 'Alumni / Graduate-Faculty', labelKey: 'nav_alumni_screen', labelJp: '卒業生教員管理', path: '/alumni' }],
  },
];
