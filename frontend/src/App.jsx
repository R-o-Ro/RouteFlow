import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardHome from './pages/dashboard/Home';
import Users from './pages/dashboard/Users';
import Deliveries from './pages/dashboard/Deliveries';
import RouteOptimizer from './pages/dashboard/RouteOptimizer';
import AgentPanel from './pages/AgentPanel';
import Simulation from './pages/dashboard/Simulation';
import Settings from './pages/dashboard/Settings';

const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" />;
  return children;
};

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={
        user ? <Navigate to={user.role === 'agent' ? '/agent' : '/dashboard'} /> : <Login />
      } />
      <Route path="/register" element={
        user ? <Navigate to={user.role === 'agent' ? '/agent' : '/dashboard'} /> : <Register />
      } />

      <Route path="/dashboard" element={
        <PrivateRoute roles={['admin', 'manager']}>
          <DashboardLayout />
        </PrivateRoute>
      }>
        <Route index element={<DashboardHome />} />
        <Route path="users" element={
          <PrivateRoute roles={['admin']}>
            <Users />
          </PrivateRoute>
        } />
        <Route path="deliveries" element={<Deliveries />} />
        <Route path="optimize" element={<RouteOptimizer />} />
        <Route path="simulation" element={<Simulation />} />
        <Route path="settings" element={
          <PrivateRoute roles={['admin']}>
            <Settings />
          </PrivateRoute>
        } />
      </Route>

      <Route path="/agent" element={
        <PrivateRoute roles={['agent', 'admin', 'manager']}>
          <AgentPanel />
        </PrivateRoute>
      } />

      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}