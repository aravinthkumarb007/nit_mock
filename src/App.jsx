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
import LearningSupport from './pages/LearningSupport';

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

import CorrespondenceSearch from './pages/Correspondence/CorrespondenceSearch';
import CorrespondenceForm from './pages/Correspondence/CorrespondenceForm';
import Alumni from './pages/Alumni';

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

          {/* Module 2: Learning Support */}
          <Route path="/learning-support" element={<LearningSupport />} />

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

          {/* Module 5: Clubs */}
          <Route path="/clubs" element={<Navigate to="/clubs/master" replace />} />
          <Route path="/clubs/master" element={<ClubsMaster />} />
          <Route path="/clubs/formation" element={<ClubsFormation />} />
          <Route path="/clubs/members" element={<ClubsMembers />} />
          <Route path="/clubs/roster" element={<ClubsRoster />} />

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

          {/* Module 7: Alumni / Graduate-Faculty */}
          <Route path="/alumni" element={<Alumni />} />

          {/* Business Rules — module list -> module detail */}
          <Route path="/business-rules" element={<BusinessRulesModuleList />} />
          <Route path="/business-rules/:moduleKey" element={<BusinessRulesModuleDetail />} />

          <Route path="*" element={<Navigate to="/students/search" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
