import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './AppLayout';

import StudentSearch from './pages/StudentInfo/StudentSearch';
import StudentDetail from './pages/StudentInfo/StudentDetail';
import StudentDownload from './pages/StudentInfo/StudentDownload';
import StudentLabels from './pages/StudentInfo/StudentLabels';
import StudentPhotos from './pages/StudentInfo/StudentPhotos';
import StudentSummary from './pages/StudentInfo/StudentSummary';
import StudentPrefecture from './pages/StudentInfo/StudentPrefecture';
import StudentInternational from './pages/StudentInfo/StudentInternational';
import CandidatesSearch from './pages/Candidates/CandidatesSearch';
import CandidatesSurvey from './pages/Candidates/CandidatesSurvey';
import CandidatesListPrint from './pages/Candidates/CandidatesListPrint';
import CandidatesLabels from './pages/Candidates/CandidatesLabels';
import CandidatesPhotos from './pages/Candidates/CandidatesPhotos';
import CandidatesNew from './pages/Candidates/CandidatesNew';
import Scholarships from './pages/Scholarships'
import ConsultationSearch from './pages/AcademicSupport/ConsultationSearch';
import ConsultationCard from './pages/AcademicSupport/ConsultationCard';
import SearchList from './pages/AcademicSupport/SearchList';
import ReceptionSlipList from './pages/AcademicSupport/ReceptionSlipList';
import ReceptionSlipForm from './pages/AcademicSupport/ReceptionSlipForm';
import ReceptionSlipSummary from './pages/AcademicSupport/ReceptionSlipSummary';

import HealthLedger from './pages/HealthManagement/HealthLedger';
import HealthHistory from './pages/HealthManagement/HealthHistory';
import HealthCheckupOps from './pages/HealthManagement/HealthCheckupOps';
import ClinicVisits from './pages/HealthManagement/ClinicVisits';
import ClinicDiaries from './pages/HealthManagement/ClinicDiaries';
import ClinicInjuries from './pages/HealthManagement/ClinicInjuries';

import ScholarshipsSearch from './pages/Scholarships/ScholarshipsSearch';
import ScholarshipsLabels from './pages/Scholarships/ScholarshipsLabels';
import ScholarshipsUpdate from './pages/Scholarships/ScholarshipsUpdate';

import ClubsMaster from './pages/Clubs/ClubsMaster';
import ClubsFormation from './pages/Clubs/ClubsFormation';
import ClubsMembers from './pages/Clubs/ClubsMembers';
import ClubsRoster from './pages/Clubs/ClubsRoster';
import ClubsMemberCount from './pages/Clubs/ClubsMemberCount';
import ClubsOrgHeadcount from './pages/Clubs/ClubsOrgHeadcount';

import CorrespondenceSearch from './pages/Correspondence/CorrespondenceSearch';
import CorrespondenceForm from './pages/Correspondence/CorrespondenceForm';
import AlumniSearch from './pages/Alumni/AlumniSearch';
import AlumniSchoolMaster from './pages/Alumni/AlumniSchoolMaster';

import BusinessRulesModuleList from './pages/BusinessRules/BusinessRulesModuleList';
import BusinessRulesModuleDetail from './pages/BusinessRules/BusinessRulesModuleDetail';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/students/search" replace />} />

          {/* Module 1: Student Information */}
          <Route path="/students" element={<Navigate to="/students/search" replace />} />
          <Route path="/students/search" element={<StudentSearch />} />
          <Route path="/students/details/:id" element={<StudentDetail />} />
          <Route path="/students/download" element={<StudentDownload />} />
          <Route path="/students/labels" element={<StudentLabels />} />
          <Route path="/students/photos" element={<StudentPhotos />} />
          <Route path="/students/summary" element={<StudentSummary />} />
          <Route path="/students/prefecture" element={<StudentPrefecture />} />
          <Route path="/students/international" element={<StudentInternational />} />
          {/* Candidates (R201, 【合格者登録】合格者検索・一覧) — rebuilt as 6 real
              routes matching the design doc's search + 8-button drill-through
              structure (Note: B01/D02 passes no parameters, so it's the only
              one of the 6 opened with a blank URL rather than the current
              search criteria). /candidates redirects to /candidates/search,
              the entry point. PREVIOUSLY: a single monolithic route backed
              by a CSV-import + batch-promotion utility that had no basis in
              R201's own design — removed; see businessRules/candidates.js. */}
          <Route path="/candidates" element={<Navigate to="/candidates/search" replace />} />
          <Route path="/candidates/search" element={<CandidatesSearch />} />
          <Route path="/candidates/survey/:mode" element={<CandidatesSurvey />} />
          <Route path="/candidates/list-print" element={<CandidatesListPrint />} />
          <Route path="/candidates/labels" element={<CandidatesLabels />} />
          <Route path="/candidates/photos" element={<CandidatesPhotos />} />
          <Route path="/candidates/new" element={<CandidatesNew />} />

          {/* Module 2: Learning Support / Academic Support Center
              (R24 Consultation Card, R25 Search, R26 Reception Slip List,
              R27 Reception Slip Register/Edit, R28 Reception Slip Summary).
              REBUILT (this pass): previously a single monolithic
              LearningSupport.jsx implementing only R24-style free-text
              counseling notes with the entire R26/R27/R28 reception-slip
              flow (用件/項目/対応者/SA対応者/ファイル作成要否/time-range
              tracking, full create/edit/delete) completely unbuilt — see
              businessRules/learningSupport.js. Split into 5 real routes
              matching each distinct Cognos report, mirroring the
              Candidates/Scholarships/Correspondence split pattern used
              elsewhere in this app. /learning-support is the R25 search
              entry point (sidebar destination); the Consultation Card is
              reached only via a search-result click (drillthrough D1, not
              browsed to directly), matching R25's own design. */}
          <Route path="/learning-support" element={<ConsultationSearch />} />
          <Route path="/learning-support/search-list" element={<SearchList />} />
          <Route path="/learning-support/card/:studentId" element={<ConsultationCard />} />
          <Route path="/learning-support/reception" element={<ReceptionSlipList />} />
          <Route path="/learning-support/reception/:id" element={<ReceptionSlipForm />} />
          <Route path="/learning-support/summary" element={<ReceptionSlipSummary />} />

          {/* Module 3: Health Management */}
          <Route path="/health" element={<Navigate to="/health/ledger" replace />} />
          <Route path="/health/ledger" element={<HealthLedger />} />
          <Route path="/health/history" element={<HealthHistory />} />
          <Route path="/health/checkup-ops" element={<HealthCheckupOps />} />
          <Route path="/health/visits" element={<ClinicVisits />} />
          <Route path="/health/diaries" element={<ClinicDiaries />} />
          <Route path="/health/injuries" element={<ClinicInjuries />} />

          {/* Module 4: Scholarships (R228) — 3 real routes per the design
              doc's route table (Note.md §1), search criteria carried in the
              URL query string so any of the three can be opened directly by
              link. /scholarships redirects to /scholarships/search, the
              screen 1 entry point. */}
          <Route path="/scholarships" element={<Navigate to="/scholarships/search" replace />} />
          <Route path="/scholarships/search" element={<Scholarships />} />
          <Route path="/scholarships/labels/:mode" element={<ScholarshipsLabels />} />
          <Route path="/scholarships/update" element={<ScholarshipsUpdate />} />

          {/* Module 5: Clubs (R221 Master Maintenance, R222 Member
              Registration/Update, R223 Member Roster, R224 Formation
              Notice, R225 Member Count by Grade, R226 Headcount by
              Affiliated Organization). REBUILT (this pass): full reading of
              all 6 Excel design workbooks + 2 Node interface docs confirmed
              R221-R224 were already well-implemented by a prior pass (which
              cited a different, now-superseded summary document rather than
              this actual Excel corpus) — see businessRules/clubs.js for the
              fixes made THIS pass: a duplicate-membership + student-
              classification-CD check on R222, the "9999 = clear this field"
              convention on R221, a mislabeled 加盟団体/学外加盟団体 field-pair
              data-model bug, and — the most significant gap — R225 and R226
              were entirely unbuilt (no route, no screen, no mockData
              support existed anywhere for either). Both added as new
              routes below. */}
          <Route path="/clubs" element={<Navigate to="/clubs/master" replace />} />
          <Route path="/clubs/master" element={<ClubsMaster />} />
          <Route path="/clubs/formation" element={<ClubsFormation />} />
          <Route path="/clubs/members" element={<ClubsMembers />} />
          <Route path="/clubs/roster" element={<ClubsRoster />} />
          <Route path="/clubs/member-count" element={<ClubsMemberCount />} />
          <Route path="/clubs/org-headcount" element={<ClubsOrgHeadcount />} />

          {/* Module 6: Correspondence / Dispatch (R231 search/list, R232
              update, R233 new registration) — rebuilt as 3 real routes per
              the same split pattern used for Candidates/Scholarships.
              /correspondence redirects to /correspondence/search, the
              actual entry point; New Registration and Update are reached
              only via Search's own "Add" button and row clicks, never
              browsed to directly, matching R231's own drill-through design
              (D01/D03/D04) — not standalone destinations. */}
          <Route path="/correspondence" element={<Navigate to="/correspondence/search" replace />} />
          <Route path="/correspondence/search" element={<CorrespondenceSearch />} />
          <Route path="/correspondence/new" element={<CorrespondenceForm />} />
          <Route path="/correspondence/edit/:id" element={<CorrespondenceForm />} />

          {/* Module 7: Alumni / Graduate-Faculty (R235 search/list, R236
              school-master update, R237 school-master new registration).
              REBUILT (this pass): the previous Alumni.jsx stored
              alumni-teacher rows in a wholly separate `alumni` array with
              its own save/delete functions and its own (different) job-
              title master than Correspondence used for the identical field.
              Full reading of R235/R236/R237 plus Correspondence's own
              R231/R232/R233 confirmed alumni-teacher "records" are ordinary
              001_T_日工大通信発送先 rows (発送分類CD IN (2,22)) — the SAME
              table Module 6 manages, not a parallel one; see
              businessRules/alumni.js for the full evidence trail (independently
              produced sources on both sides agree). Rebuilt as 2 real
              routes: /alumni (R235 search, sidebar entry, reads/writes the
              shared dispatches array via mockDb.getAlumniTeachers()) and
              /alumni/schools/:cd (R236/R237 school-master register/update,
              drillthrough-only from either module — the sole write path for
              the school master shared with Correspondence's own
              school-search widget). New alumni-teacher registration routes
              through Correspondence's own CorrespondenceForm (R233), exactly
              as R235's own drill-through (D05/D09) specifies — not a
              separate Alumni form. */}
          <Route path="/alumni" element={<AlumniSearch />} />
          <Route path="/alumni/schools/:cd" element={<AlumniSchoolMaster />} />

          {/* Business Rules — module list -> module detail */}
          <Route path="/business-rules" element={<BusinessRulesModuleList />} />
          <Route path="/business-rules/:moduleKey" element={<BusinessRulesModuleDetail />} />

          <Route path="*" element={<Navigate to="/students/search" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
