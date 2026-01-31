import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/sonner';

// Admin Pages
import AdminLayout from '@/admin/Layout';
import AdminLogin from '@/admin/Login';
import AdminDashboard from '@/admin/Dashboard';
import AdminOrders from '@/admin/Orders';
import AdminProducts from '@/admin/Products';
import AdminUsers from '@/admin/Users';
import AdminMessages from '@/admin/Messages';
import AdminAnnouncements from '@/admin/Announcements';
import AdminAnalytics from '@/admin/Analytics';
import AdminAboutEditor from '@/admin/AboutEditor';
import AdminMoneyTracking from '@/admin/MoneyTracking';
import AdminSettings from '@/admin/Settings';
import AdminAuditLogs from '@/admin/AuditLogs';

// Protected Route Components
function AdminProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isAdmin } = useAuth();
  
  if (isLoading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (!isAuthenticated || !isAdmin) return <Navigate to="/login" replace />;
  
  return <>{children}</>;
}

function AdminPublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isAdmin } = useAuth();
  
  if (isLoading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (isAuthenticated && isAdmin) return <Navigate to="/dashboard" replace />;
  
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Admin Public Routes */}
      <Route path="/login" element={
        <AdminPublicRoute>
          <AdminLogin />
        </AdminPublicRoute>
      } />
      
      {/* Admin Protected Routes */}
      <Route path="/" element={
        <AdminProtectedRoute>
          <AdminLayout />
        </AdminProtectedRoute>
      }>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="messages" element={<AdminMessages />} />
        <Route path="announcements" element={<AdminAnnouncements />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="about-editor" element={<AdminAboutEditor />} />
        <Route path="money-tracking" element={<AdminMoneyTracking />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="audit-logs" element={<AdminAuditLogs />} />
      </Route>
      
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster position="top-right" richColors />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
