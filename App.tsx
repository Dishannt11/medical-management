import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Reports from './pages/Reports';
import Login from './pages/Login';
import Admin from './pages/Admin';
import Welcome from './pages/Welcome';
import ForgotPassword from './pages/ForgotPassword';
import Insights from './pages/Insights';


const App: React.FC = () => {
  const { authState } = useAuth();

  if (!authState.isAuthenticated) {
    return (
      <Routes>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/auth" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="*" element={<Navigate to="/welcome" replace />} />
      </Routes>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100">
          <div className="container mx-auto px-6 py-8">
            <AppRoutes />
          </div>
        </div>
      </main>
    </div>
  );
};

const AppRoutes: React.FC = () => {
    const { authState } = useAuth();
    const userRole = authState.user?.role;
    
    return (
        <Routes>
            {/* Routes for both admin and worker */}
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/sales" element={<Sales />} />

            {/* Admin-only routes */}
            {userRole === 'admin' && (
                <>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/insights" element={<Insights />} />
                    <Route path="/admin" element={<Admin />} />
                </>
            )}

            {/* Default route redirect */}
            <Route
                path="/"
                element={
                    <Navigate 
                        to={userRole === 'admin' ? '/dashboard' : '/inventory'} 
                        replace 
                    />
                }
            />
            
            {/* Catch-all for any other authenticated route, redirects to a safe page based on role */}
            <Route 
                path="*" 
                element={
                    <Navigate 
                        to={userRole === 'admin' ? '/dashboard' : '/inventory'} 
                        replace 
                    />
                } 
            />
        </Routes>
    );
};


export default App;