import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import useAuthStore from './store/authStore';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Dashboard
import DashboardLayout from './components/layout/DashboardLayout';
import DashboardHome from './pages/dashboard/DashboardHome';
import LibraryPage from './pages/dashboard/LibraryPage';
import FlashcardsPage from './pages/dashboard/FlashcardsPage';
import MarketplacePage from './pages/dashboard/MarketplacePage';
import CommunitiesPage from './pages/dashboard/CommunitiesPage';
import LiveSessionsPage from './pages/dashboard/LiveSessionsPage';
import SettingsPage from './pages/dashboard/SettingsPage';

// Guards
import ProtectedRoute from './components/ProtectedRoute';

const App = () => {
  const { token, fetchProfile } = useAuthStore();

  useEffect(() => {
    if (token) {
      fetchProfile();
    }
  }, [token, fetchProfile]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected Dashboard Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardHome />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="flashcards" element={<FlashcardsPage />} />
          <Route path="marketplace" element={<MarketplacePage />} />
          <Route path="communities" element={<CommunitiesPage />} />
          <Route path="live" element={<LiveSessionsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
