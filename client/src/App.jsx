import React, { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NetworkProvider } from './context/NetworkContext';
import { ThemeProvider } from './context/ThemeContext';
import { ROLES } from './utils/rbac';
import LoadingState from './components/common/LoadingState';
import NatureIntroLoader from './components/common/NatureIntroLoader';
import FloatingGuideWidget from './components/common/FloatingGuideWidget';
import AppShell from './components/layout/AppShell';
import LoginPage from './pages/auth/LoginPage';
import ProjectGuidePage from './pages/guide/ProjectGuidePage';
import OverviewPage from './pages/dashboard/OverviewPage';
import SitesDirectoryPage from './pages/sites/SitesDirectoryPage';
import SiteDetailPage from './pages/sites/SiteDetailPage';
import ProjectTrackingPage from './pages/projects/ProjectTrackingPage';
import BudgetManagementPage from './pages/budgets/BudgetManagementPage';
import FieldOperationsPage from './pages/field-operations/FieldOperationsPage';
import PartnersPage from './pages/partners/PartnersPage';
import TeamAccessPage from './pages/team/TeamAccessPage';
import ReportsAnalyticsPage from './pages/reports/ReportsAnalyticsPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import ActivityHistoryPage from './pages/activity/ActivityHistoryPage';
import SettingsPage from './pages/settings/SettingsPage';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Restoring session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  const [showIntroLoader, setShowIntroLoader] = useState(true);
  const handleIntroFinish = useCallback(() => setShowIntroLoader(false), []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <NetworkProvider>
          {showIntroLoader && <NatureIntroLoader onFinish={handleIntroFinish} />}
          <BrowserRouter>
            <FloatingGuideWidget />
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/project-guide" element={<ProjectGuidePage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route index element={<OverviewPage />} />
              <Route path="sites" element={<SitesDirectoryPage />} />
              <Route path="sites/:siteId" element={<SiteDetailPage />} />
              <Route path="projects" element={<ProjectTrackingPage />} />
              <Route
                path="budgets"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.PARTNER]}>
                    <BudgetManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="field-operations"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.SITE_STAFF]}>
                    <FieldOperationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="partners"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.TOP_MANAGEMENT, ROLES.TEAM]}>
                    <PartnersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="team-access"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.TOP_MANAGEMENT, ROLES.TEAM]}>
                    <TeamAccessPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="reports"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.TOP_MANAGEMENT, ROLES.TEAM, ROLES.PARTNER]}>
                    <ReportsAnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route
                path="activity"
                element={
                  <ProtectedRoute allowedRoles={[ROLES.TOP_MANAGEMENT, ROLES.TEAM]}>
                    <ActivityHistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </BrowserRouter>
        </NetworkProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
