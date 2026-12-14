import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AdminRoute, GuestRoute, ProtectedRoute } from './routes/guards';
import PublicLayout from './layouts/PublicLayout';
import AppLayout from './layouts/AppLayout';
import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/profile/ProfilePage';
import EditProfilePage from './pages/profile/EditProfilePage';
import DiscoverPage from './pages/discover/DiscoverPage';
import MemberProfilePage from './pages/discover/MemberProfilePage';
import ExchangesPage from './pages/exchanges/ExchangesPage';
import SettingsPage from './pages/SettingsPage';
import HelpRequestsPage from './pages/help/HelpRequestsPage';
import CreateHelpRequestPage from './pages/help/CreateHelpRequestPage';
import HelpRequestDetailPage from './pages/help/HelpRequestDetailPage';
import WalletPage from './pages/WalletPage';
import ChallengesPage from './pages/challenges/ChallengesPage';
import CreateChallengePage from './pages/challenges/CreateChallengePage';
import ChallengeDetailPage from './pages/challenges/ChallengeDetailPage';
import TeamPage from './pages/challenges/TeamPage';
import RecommendationsPage from './pages/RecommendationsPage';
import CommunityPage from './pages/community/CommunityPage';
import NotificationsPage from './pages/NotificationsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminModerationPage from './pages/admin/AdminModerationPage';
import AdminTransactionsPage from './pages/admin/AdminTransactionsPage';
import NotFoundPage from './pages/NotFoundPage';

// Every page of the app and who can see it.
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public pages */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
          </Route>

          {/* Logged-in pages */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/profile/edit" element={<EditProfilePage />} />
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/users/:id" element={<MemberProfilePage />} />
              <Route path="/exchanges" element={<ExchangesPage />} />
              <Route path="/help" element={<HelpRequestsPage />} />
              <Route path="/help/new" element={<CreateHelpRequestPage />} />
              <Route path="/help/:id" element={<HelpRequestDetailPage />} />
              <Route path="/wallet" element={<WalletPage />} />
              <Route path="/challenges" element={<ChallengesPage />} />
              <Route path="/challenges/new" element={<CreateChallengePage />} />
              <Route path="/challenges/:id" element={<ChallengeDetailPage />} />
              <Route path="/challenges/:id/team" element={<TeamPage />} />
              <Route path="/recommendations" element={<RecommendationsPage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />

              {/* Admin pages (the API checks the admin role too) */}
              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin/moderation" element={<AdminModerationPage />} />
                <Route path="/admin/transactions" element={<AdminTransactionsPage />} />
              </Route>
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
