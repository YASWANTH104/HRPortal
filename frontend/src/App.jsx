import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';
import { PageLoader } from './components/ui';

// Layouts
import DashboardLayout from './components/layout/DashboardLayout';

// Pages
import Login from './pages/auth/Login';
import Dashboard from './pages/dashboard/Dashboard';
import EmployeeList from './pages/employees/EmployeeList';
import EmployeeDetail from './pages/employees/EmployeeDetail';
import EmployeeForm from './pages/employees/EmployeeForm';
import AttendanceOverview from './pages/attendance/AttendanceOverview';
import LeaveOverview from './pages/leaves/LeaveOverview';
import Departments from './pages/departments/Departments';
import TicketList from './pages/helpdesk/TicketList';
import TicketDetail from './pages/helpdesk/TicketDetail';
import MyProfile from './pages/profile/MyProfile';
import CompanySettings from './pages/settings/CompanySettings';

// Protected Route Wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// Public Route Wrapper (Login protection)
function PublicRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return <PageLoader />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  const { initialize } = useAuthStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route 
          path="/login" 
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } 
        />

        {/* Protected Dashboard Routes */}
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          
          {/* Employee Routes */}
          <Route path="employees" element={<EmployeeList />} />
          <Route path="employees/new" element={<EmployeeForm mode="create" />} />
          <Route path="employees/:id" element={<EmployeeDetail />} />
          <Route path="employees/:id/edit" element={<EmployeeForm mode="edit" />} />
          
          {/* Attendance Routes */}
          <Route path="attendance" element={<AttendanceOverview />} />
          
          {/* Leave Routes */}
          <Route path="leaves" element={<LeaveOverview />} />
          
          {/* Departments Routes */}
          <Route path="departments" element={<Departments />} />
          
          {/* Helpdesk Routes */}
          <Route path="helpdesk" element={<TicketList />} />
          <Route path="helpdesk/:id" element={<TicketDetail />} />
          
          {/* Profile Route */}
          <Route path="profile" element={<MyProfile />} />
          
          {/* Settings Route */}
          <Route path="settings" element={<CompanySettings />} />
        </Route>

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
