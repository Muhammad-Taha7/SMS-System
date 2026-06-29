import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './Admin/Auth/Auth.jsx';
import Dashboard from './Admin/Dashboard/Dashboard.jsx';
import NotFound from '../src/Error/404.jsx'; // <--- Import the new 404 component

export const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/check', { credentials: 'include' });
        const data = await response.json();
        if (response.ok && data.success) {
          setUser(data.user);
        }
      } catch (error) {
        console.error('Failed to check auth', error);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (error) {
      console.error('Logout failed', error);
    }
    setUser(null);
  };

  // Loading Screen
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
        <Routes>
          {/* Auth Route: If already logged in, redirect away from Login to Dashboard */}
          <Route 
            path="/login" 
            element={!user ? <Login onLoginSuccess={handleLoginSuccess} /> : <Navigate to="/dashboard" replace />} 
          />

          {/* Protected Route: If not logged in, redirect Dashboard requests to Login */}
          <Route 
            path="/dashboard" 
            element={user ? <Dashboard user={user} onLogout={handleLogout} /> : <Navigate to="/login" replace />} 
          />

          {/* Root Route: Automatically routes users based on auth state */}
          <Route 
            path="/" 
            element={<Navigate to={user ? "/dashboard" : "/login"} replace />} 
          />

          {/* 404 Catch-All Route: Matches any URL that doesn't exist above */}
          <Route path="*" element={<NotFound user={user} />} />
        </Routes>
      </div>
    </Router>
  );
};