import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail';
import Dashboard from './pages/Dashboard';
import Lectures from './pages/Lectures';
import Attendance from './pages/Attendance';
import FaceRegister from './pages/FaceRegister';
import Voting from './pages/Voting';
import AdminPanel from './pages/AdminPanel';
import AdminLectures from './pages/AdminLectures';
import AdminProjects from './pages/AdminProjects';
import AdminReports from './pages/AdminReports';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth();

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!user) return <Navigate to="/login" />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" />;

  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (user) return <Navigate to="/dashboard" />;
  return children;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
    <Route path="/cadastro" element={<PublicRoute><Register /></PublicRoute>} />
    <Route path="/verificar-email/:token" element={<VerifyEmail />} />

    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
    <Route path="/palestras" element={<ProtectedRoute><Lectures /></ProtectedRoute>} />
    <Route path="/presenca" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
    <Route path="/registrar-rosto" element={<ProtectedRoute><FaceRegister /></ProtectedRoute>} />
    <Route path="/votacao" element={<ProtectedRoute><Voting /></ProtectedRoute>} />

    <Route path="/admin" element={<ProtectedRoute adminOnly><AdminPanel /></ProtectedRoute>} />
    <Route path="/admin/palestras" element={<ProtectedRoute adminOnly><AdminLectures /></ProtectedRoute>} />
    <Route path="/admin/projetos" element={<ProtectedRoute adminOnly><AdminProjects /></ProtectedRoute>} />
    <Route path="/admin/relatorios" element={<ProtectedRoute adminOnly><AdminReports /></ProtectedRoute>} />

    <Route path="/" element={<Navigate to="/dashboard" />} />
    <Route path="*" element={<Navigate to="/dashboard" />} />
  </Routes>
);

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <Navbar />
      <main style={{ paddingTop: 20, paddingBottom: 40, minHeight: 'calc(100vh - 64px)' }}>
        <AppRoutes />
      </main>
      <ToastContainer position="top-right" autoClose={4000} hideProgressBar={false} newestOnTop closeOnClick draggable />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
