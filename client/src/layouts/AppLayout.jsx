import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Coins,
  Compass,
  HandHelping,
  LayoutDashboard,
  LogOut,
  Menu,
  MessagesSquare,
  Repeat,
  Search,
  Settings,
  Shield,
  Target,
  User,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import NotificationBell from '../components/NotificationBell';
import { useAuth } from '../context/AuthContext';

// Pages appear here as each module is built. Only working pages are listed.
const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/recommendations', label: 'SmartMatch', icon: Compass },
  { to: '/discover', label: 'Discover', icon: Search },
  { to: '/exchanges', label: 'Exchanges', icon: Repeat },
  { to: '/help', label: 'HelpLoop', icon: HandHelping },
  { to: '/challenges', label: 'Challenges', icon: Target },
  { to: '/community', label: 'Community', icon: MessagesSquare },
  { to: '/wallet', label: 'Wallet', icon: Coins },
  { to: '/profile', label: 'My profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

// Sidebar + top bar, for logged-in pages.
export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const navLink = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
      isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen lg:flex">
      {/* Sidebar: always visible on large screens, a slide-down menu on small ones */}
      <aside
        className={`${menuOpen ? 'block' : 'hidden'} border-b border-slate-200 bg-white lg:block lg:min-h-screen lg:w-60 lg:border-r lg:border-b-0`}
      >
        <div className="hidden px-5 py-4 lg:block">
          <Logo to="/dashboard" />
        </div>
        <nav className="space-y-1 p-3" aria-label="Main">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={navLink} onClick={() => setMenuOpen(false)}>
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
          {user.role === 'admin' && (
            <NavLink to="/admin" className={navLink} onClick={() => setMenuOpen(false)}>
              <Shield className="h-4 w-4" aria-hidden="true" />
              Admin
            </NavLink>
          )}
        </nav>
      </aside>

      <div className="flex-1">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Logo to="/dashboard" />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <NotificationBell />
            <span className="hidden text-sm text-slate-600 sm:block">{user.name}</span>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700"
              aria-hidden="true"
            >
              {user.name.charAt(0).toUpperCase()}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
