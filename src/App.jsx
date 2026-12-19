import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DashboardPage from './pages/DashboardPage';
import AssessmentPage from './pages/AssessmentPage';
import ComparisonPage from './pages/ComparisonPage';
import AdminOverview from './pages/admin/AdminOverview';
import AdminChecks from './pages/admin/AdminChecks';
import AdminFeedback from './pages/admin/AdminFeedback';
import AdminUsers from './pages/admin/AdminUsers';
import AdminAudit from './pages/admin/AdminAudit';
import useAuthStore from './store/useAuthStore';
import api from './lib/api';
import { homePathFor } from './lib/roles';

function ProtectedRoute() {
  const { token } = useAuthStore();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

// Admin pages: signed in and holding the admin role. Everyone else goes to their own home.
function AdminRoute() {
  const { token, user } = useAuthStore();

  if (!token) return <Navigate to="/login" replace />;
  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />;

  return <Outlet />;
}

function PublicRoute() {
  const { token, user } = useAuthStore();

  if (token) {
    return <Navigate to={homePathFor(user)} replace />;
  }

  return <Outlet />;
}

// Picks up role changes made by an admin since this browser signed in.
function useRoleSync() {
  const { token, updateUser } = useAuthStore();
  useEffect(() => {
    if (!token) return;
    api.get('/auth/me')
      .then(({ data }) => data?.user && updateUser(data.user))
      .catch(() => {});
  }, [token, updateUser]);
}

function App() {
  useRoleSync();

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route element={<PublicRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/assess" element={<AssessmentPage />} />
        <Route path="/scan" element={<Navigate to="/assess" replace />} />
        <Route path="/compare" element={<ComparisonPage />} />
      </Route>

      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminOverview />} />
        <Route path="/admin/checks" element={<AdminChecks />} />
        <Route path="/admin/feedback" element={<AdminFeedback />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/audit" element={<AdminAudit />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
