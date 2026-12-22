import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  Wallet,
  Trees,
  ClipboardCheck,
  Handshake,
  Users,
  BarChart3,
  Bell,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NAV_ITEMS, canSeeNavItem } from '../../utils/rbac';

const ICONS = {
  overview: LayoutDashboard,
  projects: FolderKanban,
  budgets: Wallet,
  sites: Trees,
  'field-operations': ClipboardCheck,
  partners: Handshake,
  'team-access': Users,
  reports: BarChart3,
  notifications: Bell,
  activity: History,
  settings: Settings,
};

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const { user } = useAuth();
  const visibleItems = NAV_ITEMS.filter((item) => canSeeNavItem(user?.role, item));

  const renderLinks = (isCollapsed) => (
    <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto" aria-label="Primary navigation">
      {visibleItems.map((item) => {
        const Icon = ICONS[item.key] || LayoutDashboard;
        return (
          <NavLink
            key={item.key}
            to={item.path}
            end={item.path === '/'}
            onClick={onCloseMobile}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-forest text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink hover:bg-canvas'
              } ${isCollapsed ? 'justify-center' : ''}`
            }
          >
            <Icon className="w-4.5 h-4.5 shrink-0" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-surface border-r border-line transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-line bg-forest text-white">
          <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'justify-center w-full' : ''}`}>
            <img src="/icon.svg" alt="Nature:re Urban" className="w-8 h-8 rounded-md shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-tight truncate">Nature:re Urban</p>
                <p className="text-[11px] text-emerald-100/80 truncate">Green Corridor Ops</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1 rounded-md text-emerald-100 hover:text-white hover:bg-white/10"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center py-2 border-b border-line">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-canvas"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {renderLinks(collapsed)}

        {!collapsed && (
          <div className="p-3 m-3 rounded-lg bg-canvas border border-line">
            <p className="text-[11px] font-semibold text-forest uppercase tracking-wider">
              RPG Foundation
            </p>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">
              One Platform. Complete Project Visibility.
            </p>
          </div>
        )}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-ink/40" onClick={onCloseMobile} />
          <aside className="relative w-72 max-w-[85vw] bg-surface h-full flex flex-col border-r border-line z-10">
            <div className="h-16 px-4 flex items-center justify-between bg-forest text-white">
              <div className="flex items-center gap-2.5">
                <img src="/icon.svg" alt="Nature:re Urban" className="w-8 h-8 rounded-md" />
                <div>
                  <p className="text-sm font-bold">Nature:re Urban</p>
                  <p className="text-[11px] text-emerald-100/80">Green Corridor Ops</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-md text-white/80 hover:text-white hover:bg-white/10"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderLinks(false)}
          </aside>
        </div>
      )}
    </>
  );
}
