import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from './store/authStore';

// Pages
import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import OTPVerification from './pages/auth/OTPVerification';

// Public Pages (No Auth Required)
import PublicComplaint from './pages/PublicComplaint';
import PublicTracker from './pages/PublicTracker';

// Land Registry Pages
import LandRegistry from './pages/land/LandRegistry';
import LandAuth from './pages/land/LandAuth';
import PropertyVerification from './pages/land/PropertyVerification';
import PropertyRegistration from './pages/land/PropertyRegistration';
import MyProperties from './pages/land/MyProperties';
import TransferInitiation from './pages/land/TransferInitiation';
import PropertyDetails from './pages/land/PropertyDetails';

// Role-based dashboards
import CitizenDashboard from './pages/dashboards/CitizenDashboard';
import AdminDashboard from './pages/dashboards/AdminDashboard';
import DepartmentOfficerDashboard from './pages/dashboards/DepartmentOfficerDashboard';
import FieldWorkerDashboard from './pages/dashboards/FieldWorkerDashboard';
import CallCenterDashboard from './pages/dashboards/CallCenterDashboard';
import LandRegistryDashboard from './pages/dashboards/LandRegistryDashboard';

// Components
import ChatBot from './components/ChatBot';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { t } = useTranslation();
  const { isAuthenticated, user, loading } = useAuthStore();

  // Show loading state while fetching user
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto"></div>
          <p className="mt-4 text-slate-300">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  // Debug log to see user role
  console.log('ProtectedRoute - User:', user, 'Allowed Roles:', allowedRoles);

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    console.log('Access denied for role:', user.role);
    return <Navigate to="/unauthorized" />;
  }

  return children;
};

function App() {
  const { fetchUser, isAuthenticated } = useAuthStore();
  const { i18n } = useTranslation();
  const [, setLanguageKey] = useState(i18n.language);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // Listen for language changes and trigger re-render
  useEffect(() => {
    const handleLanguageChange = (lng) => {
      setLanguageKey(lng);
      document.documentElement.lang = lng;
    };

    i18n.on('languageChanged', handleLanguageChange);
    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, [i18n]);

  return (
    <>
      <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-otp" element={<OTPVerification />} />
      
      {/* Public Complaint Routes (No Authentication Required) */}
      <Route path="/complaint" element={<PublicComplaint />} />
      <Route path="/track" element={<PublicTracker />} />
      <Route path="/track/:complaintId" element={<PublicTracker />} />

      {/* Land Registry Routes */}
      <Route path="/land" element={<LandRegistry />} />
      <Route path="/land/auth" element={<LandAuth />} />
      <Route path="/land/verify" element={<PropertyVerification />} />
      <Route path="/land/register" element={<PropertyRegistration />} />
      <Route path="/land/my-properties" element={<MyProperties />} />
      <Route path="/land/property/:id" element={<PropertyDetails />} />
      <Route path="/land/transfer/new" element={<TransferInitiation />} />

      {/* Protected Routes - Role Based Dashboards */}
      <Route
        path="/dashboard/citizen"
        element={
          <ProtectedRoute allowedRoles={['citizen']}>
            <CitizenDashboard />
          </ProtectedRoute>
        }
      />
      
      <Route
        path="/dashboard/admin"
        element={
          <ProtectedRoute allowedRoles={['ward_admin', 'city_admin', 'system_admin', 'super_admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/department"
        element={
          <ProtectedRoute allowedRoles={['department_officer', 'department_head']}>
            <DepartmentOfficerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/field-worker"
        element={
          <ProtectedRoute allowedRoles={['field_worker']}>
            <FieldWorkerDashboard />
          </ProtectedRoute>
        }
      />

      {/* Call Center Dashboard */}
      <Route
        path="/dashboard/call-center"
        element={
          <ProtectedRoute allowedRoles={['call_center_agent']}>
            <CallCenterDashboard />
          </ProtectedRoute>
        }
      />

      {/* Land Registry Dashboard */}
      <Route
        path="/dashboard/land-registry"
        element={
          <ProtectedRoute allowedRoles={['land_registry', 'surveyor', 'sub_registrar', 'tehsildar']}>
            <LandRegistryDashboard />
          </ProtectedRoute>
        }
      />

      {/* Auto-redirect to appropriate dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardRedirect />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="/unauthorized" element={<div className="min-h-screen flex items-center justify-center"><h1 className="text-2xl font-bold">Access Denied</h1></div>} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
    
    {/* Global ChatBot */}
    <ChatBot />
    </>
  );
}

// Component to redirect users to their role-specific dashboard
const DashboardRedirect = () => {
  const { user, loading } = useAuthStore();

  // Wait for user data to load
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto"></div>
          <p className="mt-4 text-slate-300">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user || !user.role) {
    console.log('DashboardRedirect - No user or role, redirecting to login');
    return <Navigate to="/login" />;
  }

  console.log('DashboardRedirect - User role:', user.role);

  const roleDashboards = {
    citizen: '/dashboard/citizen',
    call_center_agent: '/dashboard/call-center',
    field_worker: '/dashboard/field-worker',
    department_officer: '/dashboard/department',
    department_head: '/dashboard/department',
    ward_admin: '/dashboard/admin',
    city_admin: '/dashboard/admin',
    system_admin: '/dashboard/admin',
    super_admin: '/dashboard/admin',
    land_registry: '/dashboard/land-registry',
    surveyor: '/dashboard/land-registry',
    sub_registrar: '/dashboard/land-registry',
    tehsildar: '/dashboard/land-registry'
  };

  const dashboardPath = roleDashboards[user.role] || '/dashboard/citizen';
  console.log('DashboardRedirect - Redirecting to:', dashboardPath);
  return <Navigate to={dashboardPath} replace />;
};

export default App;
