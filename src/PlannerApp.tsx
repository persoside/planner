import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from './layout/MainLayout';
import { TaskProvider } from './context/TaskContext';
import List from './pages/List';
import Dashboard from './pages/Dashboard';
import Cards from './pages/Cards';
import Pomodoro from './pages/Pomodoro';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import { getAuthToken } from './lib/auth';

const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const token = typeof window !== 'undefined' ? getAuthToken() : null;
  return token ? children : <Navigate to="/login" replace />;
};

const PlannerApp: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <TaskProvider>
                <MainLayout />
              </TaskProvider>
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="list" element={<List />} />
          <Route path="cards" element={<Cards />} />
          <Route path="pomodoro" element={<Pomodoro />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default PlannerApp;
