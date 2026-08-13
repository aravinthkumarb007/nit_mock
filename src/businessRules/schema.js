// Shared shape reference for every businessRules/<module-key>.js file (JS has
// no enforced types at runtime, so this file is documentation + a factory
// helper, not a compiled schema). Every rule entry mirrors the confidence
// tagging used throughout the Word "Project Understanding Reports" this data
// is sourced from, so the Business Rules page can show the same
// confirmed/inferred/assumption/unknown distinction the client already
// reviewed in those documents — nothing here should read as more certain
// than the underlying source material supports.
//
// confidence: 'confirmed' | 'inferred' | 'assumption' | 'unknown'
//
// moduleData = {
//   key: 'student-info',              // matches moduleNav.js key
//   label: 'Student Information',
//   labelJp: '学生情報',
//   sourceReport: 'NITAS_Module1_StudentInformation.docx',
//   screens: [
//     {
//       key: 'search-list',
//       label: 'Search / List (Student Card)',
//       cognosDoc: 'R207 / R208',
//       screenBehavior: [ { text, confidence, evidence } ],
//       fieldRules: [ { field, rule, confidence, evidence } ],
//       dropdownRules: [ { field, source, rule, confidence, evidence } ],
//       importExportRules: [ { text, confidence, evidence } ],
//       validationRules: [ { field, rule, confidence, evidence } ],
//       errorConfirmationRules: [ { trigger, message, confidence, evidence } ],
//       relatedData: [ { table, note, confidence } ],
//       openQuestions: [ { priority: 'critical'|'important'|'clarification', text, evidence } ],
//     },
//   ],
// }

export const CONFIDENCE_META = {
  confirmed: { label: 'Confirmed', icon: '✅', color: 'success' },
  inferred: { label: 'Strongly inferred', icon: '🟢', color: 'processing' },
  assumption: { label: 'Assumption', icon: '🟡', color: 'warning' },
  unknown: { label: 'Unknown — client clarification required', icon: '🔴', color: 'error' },
};

export const PRIORITY_META = {
  critical: { label: 'Critical', icon: '🔴', color: 'error' },
  important: { label: 'Important', icon: '🟠', color: 'warning' },
  clarification: { label: 'Clarification', icon: '🟡', color: 'default' },
};
