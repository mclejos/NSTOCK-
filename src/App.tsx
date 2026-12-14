import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { RoleGuard } from './components/RoleGuard';
import { ToastContainer } from './components/Toast';
import { PrototypeToolsPanel } from './components/PrototypeToolsPanel';
import { SessionMonitor } from './components/SessionWarningModal';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ForecastPage } from './pages/ForecastPage';
import { ReorderPage } from './pages/ReorderPage';
import { StockPage } from './pages/StockPage';
import { UploadPage } from './pages/UploadPage';
import { AlertsPage } from './pages/AlertsPage';
import { DailyReportPage } from './pages/DailyReportPage';
import { SettingsPage } from './pages/SettingsPage';
import { RetrainPage } from './pages/RetrainPage';
import { UsersPage } from './pages/UsersPage';
import { AuditLogPage } from './pages/AuditLogPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastContainer />
      <SessionMonitor />
      <PrototypeToolsPanel />

      <AppShell>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route
            path="/dashboard"
            element={
              <RoleGuard allowed={['admin', 'manager', 'staff']}>
                <DashboardPage />
              </RoleGuard>
            }
          />
          <Route
            path="/forecast"
            element={
              <RoleGuard allowed={['admin', 'manager']}>
                <ForecastPage />
              </RoleGuard>
            }
          />
          <Route
            path="/reorder"
            element={
              <RoleGuard allowed={['admin', 'manager']}>
                <ReorderPage />
              </RoleGuard>
            }
          />
          <Route
            path="/stock"
            element={
              <RoleGuard allowed={['admin', 'manager', 'staff']}>
                <StockPage />
              </RoleGuard>
            }
          />
          <Route
            path="/upload"
            element={
              <RoleGuard allowed={['admin', 'manager', 'staff']}>
                <UploadPage />
              </RoleGuard>
            }
          />
          <Route
            path="/alerts"
            element={
              <RoleGuard allowed={['admin', 'manager', 'staff']}>
                <AlertsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/report"
            element={
              <RoleGuard allowed={['admin', 'manager']}>
                <DailyReportPage />
              </RoleGuard>
            }
          />
          <Route
            path="/settings"
            element={
              <RoleGuard allowed={['admin', 'manager']}>
                <SettingsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/retrain"
            element={
              <RoleGuard allowed={['admin']}>
                <RetrainPage />
              </RoleGuard>
            }
          />
          <Route
            path="/users"
            element={
              <RoleGuard allowed={['admin']}>
                <UsersPage />
              </RoleGuard>
            }
          />
          <Route
            path="/audit"
            element={
              <RoleGuard allowed={['admin']}>
                <AuditLogPage />
              </RoleGuard>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
