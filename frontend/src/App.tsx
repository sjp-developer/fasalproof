import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { SyncConflictModal } from './components/SyncConflictModal';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { NewReportPage } from './pages/NewReportPage';
import { VoiceConversationPage } from './pages/VoiceConversationPage';
import { EvidencePage } from './pages/EvidencePage';
import { EvidenceCheckPage } from './pages/EvidenceCheckPage';
import { ReportReviewPage } from './pages/ReportReviewPage';
import { SubmissionGuidancePage } from './pages/SubmissionGuidancePage';
import { TimelinePage } from './pages/TimelinePage';
import { MyReportsPage } from './pages/MyReportsPage';
import { ReportDetailPage } from './pages/ReportDetailPage';
import { HelpPage } from './pages/HelpPage';
import { SettingsPage } from './pages/SettingsPage';

const RequireAuth: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { user, authLoading } = useApp();
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8F3] text-sm font-semibold text-[#174D35]">
        Loading FasalProof...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

export const AppRoutes: React.FC = () => (
  <>
    <SyncConflictModal />
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/onboarding"
        element={
          <RequireAuth>
            <OnboardingPage />
          </RequireAuth>
        }
      />
      <Route
        path="/dashboard"
        element={
          <RequireAuth>
            <DashboardPage />
          </RequireAuth>
        }
      />
      <Route
        path="/new-report"
        element={
          <RequireAuth>
            <NewReportPage />
          </RequireAuth>
        }
      />
      <Route
        path="/conversation"
        element={
          <RequireAuth>
            <VoiceConversationPage />
          </RequireAuth>
        }
      />
      <Route
        path="/evidence"
        element={
          <RequireAuth>
            <EvidencePage />
          </RequireAuth>
        }
      />
      <Route
        path="/evidence-check"
        element={
          <RequireAuth>
            <EvidenceCheckPage />
          </RequireAuth>
        }
      />
      <Route
        path="/report-review"
        element={
          <RequireAuth>
            <ReportReviewPage />
          </RequireAuth>
        }
      />
      <Route
        path="/submission-guidance"
        element={
          <RequireAuth>
            <SubmissionGuidancePage />
          </RequireAuth>
        }
      />
      <Route
        path="/timeline/:reportId"
        element={
          <RequireAuth>
            <TimelinePage />
          </RequireAuth>
        }
      />
      <Route
        path="/reports"
        element={
          <RequireAuth>
            <MyReportsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/reports/:reportId"
        element={
          <RequireAuth>
            <ReportDetailPage />
          </RequireAuth>
        }
      />
      <Route path="/help" element={<HelpPage />} />
      <Route
        path="/settings"
        element={
          <RequireAuth>
            <SettingsPage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </>
);

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
