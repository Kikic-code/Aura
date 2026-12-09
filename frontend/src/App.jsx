import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Landing from './pages/Landing';
import Pricing from './pages/Pricing';
import Legal from './pages/Legal';
import NotFound from './pages/NotFound';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Sentiment from './pages/Sentiment';
import Aspects from './pages/Aspects';
import Alerts from './pages/Alerts';
import Compare from './pages/Compare';
import Onboarding from './pages/Onboarding';
import BusinessInfo from './pages/BusinessInfo';
import ProtectedRoute from './components/ProtectedRoute';
import { CookingSplash } from './components/CookingSplash';
import './styles/theme.css';

function AppRoutes() {
  const location = useLocation();
  const isFirstMount = useRef(true);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    setShowSplash(true);
    const duration = isFirstMount.current ? 1150 : 600;
    isFirstMount.current = false;

    const timer = setTimeout(() => {
      setShowSplash(false);
    }, duration);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <>
      <CookingSplash visible={showSplash} />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/login" element={<Login initialMode="login" />} />
        <Route path="/register" element={<Login initialMode="register" />} />
        <Route path="/terms" element={<Legal type="terms" />} />
        <Route path="/privacy" element={<Legal type="privacy" />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sentiment"
          element={
            <ProtectedRoute>
              <Sentiment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/aspects"
          element={
            <ProtectedRoute>
              <Aspects />
            </ProtectedRoute>
          }
        />
        <Route
          path="/alerts"
          element={
            <ProtectedRoute>
              <Alerts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/compare"
          element={
            <ProtectedRoute>
              <Compare />
            </ProtectedRoute>
          }
        />
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <Onboarding />
            </ProtectedRoute>
          }
        />
        <Route
          path="/business-info"
          element={
            <ProtectedRoute>
              <BusinessInfo />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
