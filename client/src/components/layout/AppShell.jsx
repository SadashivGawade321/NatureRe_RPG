import React, { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCheck,
  ExternalLink,
  LayoutDashboard,
  Trees,
  FolderKanban,
  ClipboardCheck,
  Bell,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import { formatDateTime } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import Drawer from '../common/Drawer';
import Badge from '../common/Badge';
import EmptyState from '../common/EmptyState';

export default function AppShell() {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const loadNotifications = useCallback(async () => {
    try {
      const data = await apiFetch('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Keep prior notifications if offline
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (notif) => {
    try {
      await apiFetch(`/notifications/${notif.id}/read`, { method: 'PATCH' });
      await loadNotifications();
    } catch {
      // ignore
    }
    if (notif.linkPath) {
      setNotifOpen(false);
      navigate(notif.linkPath);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiFetch('/notifications/mark-all-read', { method: 'POST' });
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          onOpenMobileMenu={() => setMobileOpen(true)}
          unreadCount={unreadCount}
          onOpenNotifications={() => {
            setNotifOpen(true);
            loadNotifications();
          }}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {/* Clear sample-data prototype notice */}
        <div className="bg-forest-light border-b border-line px-3 sm:px-4 lg:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-forest">
          <span className="flex items-center gap-1.5 font-medium">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Nature:re Urban Prototype — Fictional sample data only. No live systems connected.</span>
          </span>
          <span className="text-[11px] text-ink-muted hidden sm:inline">FY 2026–27 (Apr–Mar)</span>
        </div>

        <main className="flex-1 p-3 sm:p-4 lg:p-6 pb-20 lg:pb-6 overflow-y-auto overflow-x-hidden">
          <Outlet context={{ searchQuery, reloadNotifications: loadNotifications }} />
        </main>

        {/* Responsive Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-surface/95 backdrop-blur border-t border-line grid grid-cols-4 text-[11px]"
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 font-medium ${
                isActive ? 'text-forest font-semibold' : 'text-ink-muted'
              }`
            }
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Overview</span>
          </NavLink>
          <NavLink
            to="/sites"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 font-medium ${
                isActive ? 'text-forest font-semibold' : 'text-ink-muted'
              }`
            }
          >
            <Trees className="w-4 h-4" />
            <span>Sites</span>
          </NavLink>
          {user?.role === ROLES.SITE_STAFF ? (
            <NavLink
              to="/field-operations"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 font-medium ${
                  isActive ? 'text-forest font-semibold' : 'text-ink-muted'
                }`
              }
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Field Ops</span>
            </NavLink>
          ) : (
            <NavLink
              to="/projects"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 font-medium ${
                  isActive ? 'text-forest font-semibold' : 'text-ink-muted'
                }`
              }
            >
              <FolderKanban className="w-4 h-4" />
              <span>Projects</span>
            </NavLink>
          )}
          <NavLink
            to="/notifications"
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-0.5 font-medium ${
                isActive ? 'text-forest font-semibold' : 'text-ink-muted'
              }`
            }
          >
            <Bell className="w-4 h-4" />
            <span>Alerts</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-6 w-2 h-2 rounded-full bg-red-600" />
            )}
          </NavLink>
        </nav>
      </div>

      <Drawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notifications"
        subtitle="Role-aware alerts across your permitted sites"
      >
        <div className="flex items-center justify-between mb-4">
          <Badge variant={unreadCount > 0 ? 'warning' : 'neutral'}>
            {unreadCount} unread
          </Badge>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-forest hover:underline"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all as read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            title="All caught up"
            description="No notifications are currently assigned to your role and sites."
          />
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-lg border ${
                  n.read ? 'bg-canvas/50 border-line' : 'bg-surface border-forest/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">{n.title}</p>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-leaf mt-1.5 shrink-0" />}
                </div>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">{n.message}</p>
                <div className="flex items-center justify-between mt-2.5">
                  <span className="text-[11px] text-ink-muted">{formatDateTime(n.createdAtIso)}</span>
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:underline"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Drawer>
    </div>
  );
}
