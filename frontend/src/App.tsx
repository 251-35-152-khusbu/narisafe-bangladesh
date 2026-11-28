import { Route, Routes } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { PrivacyPage } from './pages/PrivacyPage';
import { AboutPage } from './pages/AboutPage';
import { SafetyMapPage } from './pages/SafetyMapPage';
import { StatisticsPage } from './pages/StatisticsPage';
import { NewsMonitoringPage } from './pages/NewsMonitoringPage';
import { ReportIncidentPage } from './pages/ReportIncidentPage';
import { NetworkCoveragePage } from './pages/NetworkCoveragePage';
import { SafetyTrendsPage } from './pages/SafetyTrendsPage';
import { RouteComparisonPage } from './pages/RouteComparisonPage';
import { EmergencyPage } from './pages/EmergencyPage';
import { AuthPage } from './pages/AuthPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { SafetyCompanionPage } from './pages/SafetyCompanionPage';

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/map" element={<SafetyMapPage />} />
        <Route path="/statistics" element={<StatisticsPage />} />
        <Route path="/news" element={<NewsMonitoringPage />} />
        <Route path="/report" element={<ReportIncidentPage />} />
        <Route path="/network" element={<NetworkCoveragePage />} />
        <Route path="/trends" element={<SafetyTrendsPage />} />
        <Route path="/routes" element={<RouteComparisonPage />} />
        <Route path="/emergency" element={<EmergencyPage />} />
        <Route path="/companion" element={<SafetyCompanionPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}
