import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import TrafficPolice from './pages/TrafficPolice';
import Citizen from './pages/Citizen';
import Flipkart from './pages/Flipkart';
import Emergency from './pages/Emergency';
import { isAuthenticated } from './utils/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

function ProtectedRoute({ children }: ProtectedRouteProps) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route 
          path="/traffic-police" 
          element={
            <ProtectedRoute>
              <TrafficPolice />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/citizen" 
          element={
            <ProtectedRoute>
              <Citizen />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/flipkart" 
          element={
            <ProtectedRoute>
              <Flipkart />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/emergency" 
          element={
            <ProtectedRoute>
              <Emergency />
            </ProtectedRoute>
          } 
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
