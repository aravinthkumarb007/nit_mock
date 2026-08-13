// Registry mapping moduleNav.js keys -> their business-rules data file.
// Modules not yet populated resolve to `null` and the detail page shows a
// "not yet documented" state rather than crashing or showing fabricated
// content — this keeps partially-completed rollout honest in the UI itself.
import studentInfo from './studentInfo';
import learningSupport from './learningSupport';
import healthManagement from './healthManagement';
import scholarships from './scholarships';
import clubs from './clubs';
import correspondence from './correspondence';
import alumni from './alumni';

export const businessRulesByModule = {
  'student-info': studentInfo,
  'learning-support': learningSupport,
  'health-management': healthManagement,
  scholarships,
  clubs,
  correspondence,
  alumni,
};

export function getModuleRules(moduleKey) {
  return businessRulesByModule[moduleKey] || null;
}
