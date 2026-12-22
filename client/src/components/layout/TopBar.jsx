import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  Wifi,
  WifiOff,
  ChevronRight,
  LogOut,
  User as UserIcon,
  ShieldCheck,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNetwork } from '../../context/NetworkContext';
import { useTheme } from '../../context/ThemeContext';
import Badge from '../common/Badge';

const ROUTE_TITLES = {
  '/': 'Overview',
  '/projects': 'Project Tracking',
  '/budgets': 'Budget Management',
  '/sites': 'Sites Directory',
  '/field-operations': 'Field Operations',
  '/partners': 'Partner & Donor Access',
  '/team-access': 'Team & Staff Access',
  '/reports': 'Reports & Analytics',
  '/notifications': 'Notifications',
  '/activity': 'Activity History',
  '/settings': 'Settings',
};

export default function TopBar({
  onOpenMobileMenu,
  unreadCount,
  onOpenNotifications,
  searchQuery,
  onSearchChange,
}) {
  const { user, logout } = useAuth();
  const { isOnline, pendingSyncCount } = useNetwork();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const pathSegments = location.pathname.split('/').filter(Boolean);
  const currentTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/sites/') ? 'Site Details' : 'Workspace');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/sites?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="h-16 bg-surface border-b border-line px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-3 shrink-0 sticky top-0 z-20">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg border border-line text-ink hover:bg-canvas"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
          <Link to="/" className="text-ink-muted hover:text-forest font-medium hidden sm:inline">
            Nature:re Urban
          </Link>
          <ChevronRight className="w-4 h-4 text-ink-muted hidden sm:inline shrink-0" />
          {pathSegments[0] === 'sites' && pathSegments[1] ? (
            <>
              <Link to="/sites" className="text-ink-muted hover:text-forest font-medium">
                Sites
              </Link>
              <ChevronRight className="w-4 h-4 text-ink-muted shrink-0" />
              <span className="font-semibold text-ink truncate">Site Profile</span>
            </>
          ) : (
            <span className="font-semibold text-ink truncate">{currentTitle}</span>
          )}
        </nav>
      </div>

      {/* Search & Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2.5">
        <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search sites or cities..."
            className="w-52 lg:w-64 pl-9 pr-3 py-1.5 text-sm bg-canvas border border-line rounded-lg focus:outline-none focus:border-forest"
          />
        </form>

        {/* Network / Offline Sync Status */}
        <div
          className="hidden sm:flex items-center gap-1.5"
          title={
            isOnline
              ? 'Connected to local API server'
              : 'Offline mode active — local IndexedDB storage available'
          }
        >
          <Badge variant={isOnline ? 'success' : 'warning'}>
            {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
            {pendingSyncCount > 0 && <span>({pendingSyncCount} queued)</span>}
          </Badge>
        </div>

        {/* Light / Dark Mode Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-lg border border-line text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications */}
        <button
          type="button"
          onClick={onOpenNotifications}
          className="relative p-2 rounded-lg border border-line text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
          aria-label="Open notifications"
        >
          <Bell className="w-4.5 h-4.5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Profile Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-lg border border-line hover:bg-canvas transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-forest text-white text-xs font-bold flex items-center justify-center">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-ink leading-tight max-w-[130px] truncate">
                {user?.name}
              </p>
              <p className="text-[11px] text-ink-muted leading-tight">{user?.roleLabel}</p>
            </div>
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 mt-2 w-64 bg-surface border border-line rounded-xl shadow-lg z-40 py-2">
                <div className="px-4 py-2.5 border-b border-line">
                  <p className="text-sm font-semibold text-ink">{user?.name}</p>
                  <p className="text-xs text-ink-muted truncate">{user?.email}</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-forest" />
                    <span className="text-xs font-medium text-forest">{user?.roleLabel}</span>
                  </div>
                </div>
                <Link
                  to="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-sm text-ink hover:bg-canvas"
                >
                  <UserIcon className="w-4 h-4 text-ink-muted" />
                  <span>Profile &amp; Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-700 hover:bg-red-50"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
