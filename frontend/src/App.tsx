import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, homeFor, useAuth } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { AdminLayout } from './pages/AdminLayout';
import { AdminProductsPage } from './pages/AdminProductsPage';
import { AdminSalesPage } from './pages/AdminSalesPage';
import { LoginPage } from './pages/LoginPage';
import { PosPage } from './pages/PosPage';

function HomeRedirect() {
  const { session } = useAuth();
  return <Navigate to={session ? homeFor(session.user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/pos"
          element={
            <ProtectedRoute roles={['OPERARIO', 'ADMINISTRADOR']}>
              <PosPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['ADMINISTRADOR']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="productos" replace />} />
          <Route path="productos" element={<AdminProductsPage />} />
          <Route path="ventas" element={<AdminSalesPage />} />
        </Route>
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </AuthProvider>
  );
}
