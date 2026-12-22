import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink, Plus, Send, Sparkles, Users } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import { formatDateTime } from '../../utils/formatters';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';

export default function NotificationsPage() {
  const { user } = useAuth();
  const isTeam = user?.role === ROLES.TEAM;
  const navigate = useNavigate();
  const { reloadNotifications } = useOutletContext() || {};

  const [items, setItems] = useState([]);
  const [sentItems, setSentItems] = useState([]);
  const [staffUsers, setStaffUsers] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inbox'); // inbox | sent

  // Create Notification Modal (nature:re Team)
  const [composeOpen, setComposeOpen] = useState(false);
  const [form, setForm] = useState({
    targetMode: 'SPECIFIC_USERS',
    targetUserIds: [],
    targetRoles: [ROLES.SITE_STAFF],
    siteId: 'ALL',
    title: '',
    message: '',
    linkPath: '/field-operations',
  });
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/notifications');
      setItems(res.notifications || []);
      setSentItems(res.sentNotifications || []);

      if (isTeam) {
        const usersRes = await apiFetch('/users');
        setStaffUsers((usersRes.users || []).filter((u) => u.active));
        setSites(usersRes.sites || []);
      }
    } finally {
      setLoading(false);
    }
  }, [isTeam]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (n) => {
    await apiFetch(`/notifications/${n.id}/read`, { method: 'PATCH' });
    await load();
    if (reloadNotifications) reloadNotifications();
    if (n.linkPath) navigate(n.linkPath);
  };

  const markAll = async () => {
    await apiFetch('/notifications/mark-all-read', { method: 'POST' });
    await load();
    if (reloadNotifications) reloadNotifications();
  };

  const openCompose = () => {
    setFormError('');
    const groundStaff = staffUsers.filter((u) => u.role === ROLES.SITE_STAFF);
    setForm({
      targetMode: 'SPECIFIC_USERS',
      targetUserIds: groundStaff[0] ? [groundStaff[0].id] : [],
      targetRoles: [ROLES.SITE_STAFF],
      siteId: 'ALL',
      title: '',
      message: '',
      linkPath: '/field-operations',
    });
    setComposeOpen(true);
  };

  const toggleTargetUser = (uid) => {
    setForm((f) => ({
      ...f,
      targetUserIds: f.targetUserIds.includes(uid)
        ? f.targetUserIds.filter((id) => id !== uid)
        : [...f.targetUserIds, uid],
    }));
  };

  const toggleTargetRole = (role) => {
    setForm((f) => ({
      ...f,
      targetRoles: f.targetRoles.includes(role)
        ? f.targetRoles.filter((r) => r !== role)
        : [...f.targetRoles, role],
    }));
  };

  const applyEmailNoticeTemplate = () => {
    const selected = staffUsers.filter((u) => form.targetUserIds.includes(u.id));
    if (selected.length === 1) {
      const s = selected[0];
      const siteNames = s.assignedSites?.map((st) => st.name).join(', ') || 'your assigned site';
      setForm((f) => ({
        ...f,
        title: `Portal Email & Site Access Notice — ${s.name}`,
        message: `Hello ${s.name}, please use your assigned login Email ID (${s.email}) to submit field work, plant-loss, and photo updates for ${siteNames}. Check Settings if you need support.`,
        linkPath: '/field-operations',
      }));
      return;
    }
    setForm((f) => ({
      ...f,
      title: 'Ground Staff Login Email ID & Reporting Reminder',
      message:
        'Please sign in with your assigned Nature:re Urban email ID and submit daily work, maintenance, plant-loss, and photograph updates for your assigned site(s).',
      linkPath: '/field-operations',
    }));
  };

  const handleCreateNotification = async (e) => {
    e.preventDefault();
    setSending(true);
    setFormError('');
    try {
      await apiFetch('/notifications', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setComposeOpen(false);
      setSuccessBanner('Notification sent to the selected recipient(s) and recorded in Activity History.');
      await load();
      if (reloadNotifications) reloadNotifications();
    } catch (err) {
      setFormError(err.message || 'Failed to send notification.');
    } finally {
      setSending(false);
    }
  };

  if (loading) return <LoadingState label="Loading notifications..." />;

  const unread = items.filter((i) => !i.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">Notifications Centre</h1>
          <p className="text-xs text-ink-muted mt-1">
            Role-filtered operational alerts and direct Team-to-Staff notifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unread > 0 && (
            <button
              type="button"
              onClick={markAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-forest hover:bg-canvas"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark All Read ({unread})
            </button>
          )}
          {isTeam && (
            <button
              type="button"
              onClick={openCompose}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-dark"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Notification
            </button>
          )}
        </div>
      </div>

      {successBanner && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {successBanner}
        </div>
      )}

      {isTeam && (
        <div className="flex items-center gap-2 border-b border-line pb-1">
          <button
            type="button"
            onClick={() => setActiveTab('inbox')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 ${
              activeTab === 'inbox' ? 'border-forest text-forest' : 'border-transparent text-ink-muted'
            }`}
          >
            My Inbox ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sent')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 ${
              activeTab === 'sent' ? 'border-forest text-forest' : 'border-transparent text-ink-muted'
            }`}
          >
            Sent by Team ({sentItems.length})
          </button>
        </div>
      )}

      {activeTab === 'inbox' && (
        <Card>
          {items.length === 0 ? (
            <EmptyState icon={Bell} title="No notifications" description="You have no role notifications." />
          ) : (
            <div className="space-y-3">
              {items.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    n.read ? 'bg-canvas/40 border-line' : 'bg-surface border-forest/30'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-ink">{n.title}</p>
                      <Badge variant={n.read ? 'neutral' : 'warning'}>
                        {n.read ? 'Read' : 'Unread'}
                      </Badge>
                      {n.createdByName && (
                        <Badge variant="forest">From: {n.createdByName}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted mt-1 leading-relaxed">{n.message}</p>
                    <p className="text-[11px] text-ink-muted mt-1">{formatDateTime(n.createdAtIso)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => markRead(n)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline shrink-0"
                  >
                    Open Record <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'sent' && isTeam && (
        <Card title="Notifications Sent to Staff &amp; Roles" subtitle="Outbox log of team announcements and staff email-ID reminders">
          {sentItems.length === 0 ? (
            <EmptyState
              icon={Send}
              title="No notifications sent yet"
              description="Click 'Create Notification' to message specific ground staff members or roles."
            />
          ) : (
            <div className="space-y-3">
              {sentItems.map((n) => (
                <div key={n.id} className="p-4 rounded-xl border border-line bg-canvas/40 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-sm font-bold text-ink">{n.title}</p>
                    <span className="text-[11px] text-ink-muted">{formatDateTime(n.createdAtIso)}</span>
                  </div>
                  <p className="text-xs text-ink-muted">{n.message}</p>
                  <p className="text-[11px] font-semibold text-forest">
                    Recipients: {n.recipientSummary || (n.targetRoles || []).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Create Notification Modal */}
      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Create Notification for Staff / Team"
        subtitle="Send an in-app notification to specific Ground Staff (including Email ID notices) or by Role/Site"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateNotification} className="space-y-4 text-xs">
          {formError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800">
              {formError}
            </div>
          )}

          {/* Recipient Mode */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  targetMode: 'ALL',
                  targetRoles: [ROLES.SITE_STAFF, ROLES.TEAM, ROLES.TOP_MANAGEMENT, ROLES.PARTNER],
                  siteId: 'ALL',
                }))
              }
              className={`px-3 py-1.5 rounded-lg font-semibold border inline-flex items-center gap-1.5 ${
                form.targetMode === 'ALL'
                  ? 'bg-forest text-white border-forest'
                  : 'bg-canvas text-ink border-line hover:border-forest'
              }`}
            >
              <Bell className="w-3.5 h-3.5" /> All (Everyone)
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, targetMode: 'SPECIFIC_USERS' }))}
              className={`px-3 py-1.5 rounded-lg font-semibold border inline-flex items-center gap-1.5 ${
                form.targetMode === 'SPECIFIC_USERS'
                  ? 'bg-forest text-white border-forest'
                  : 'bg-canvas text-ink border-line hover:border-forest'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Specific Ground Staff / Users
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, targetMode: 'ROLE' }))}
              className={`px-3 py-1.5 rounded-lg font-semibold border ${
                form.targetMode === 'ROLE'
                  ? 'bg-forest text-white border-forest'
                  : 'bg-canvas text-ink border-line hover:border-forest'
              }`}
            >
              By Role &amp; Site
            </button>
          </div>

          {form.targetMode === 'ALL' ? (
            <div className="p-3.5 rounded-xl bg-forest-light border border-forest/20 text-forest space-y-1">
              <p className="font-bold">Broadcast to All Roles &amp; All Sites</p>
              <p className="text-[11px] leading-relaxed">
                This notification will be sent to all active Ground Staff, all nature:re Team
                members, all Top Management users, and all Partners &amp; Donors ({staffUsers.length}{' '}
                active accounts total).
              </p>
            </div>
          ) : form.targetMode === 'SPECIFIC_USERS' ? (
            <div className="p-3 rounded-xl bg-canvas border border-line space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-ink">Select Recipient(s) *</span>
                <span className="text-[11px] text-ink-muted">
                  {form.targetUserIds.length} selected
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                {staffUsers.map((u) => (
                  <label
                    key={u.id}
                    className="flex items-start gap-2 p-2 rounded-lg bg-surface border border-line cursor-pointer hover:border-forest"
                  >
                    <input
                      type="checkbox"
                      checked={form.targetUserIds.includes(u.id)}
                      onChange={() => toggleTargetUser(u.id)}
                      className="mt-0.5 accent-forest"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-ink truncate">{u.name}</p>
                      <p className="text-[11px] font-mono text-forest truncate">{u.email}</p>
                      <p className="text-[10px] text-ink-muted truncate">
                        {u.roleLabel} · {u.assignedSites?.map((s) => s.code).join(', ')}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-canvas border border-line space-y-3">
              <div>
                <p className="font-bold text-ink mb-1.5">Target Roles *</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: ROLES.SITE_STAFF, label: 'Site Staff' },
                    { id: ROLES.PARTNER, label: 'Partners & Donors' },
                    { id: ROLES.TOP_MANAGEMENT, label: 'Top Management' },
                    { id: ROLES.TEAM, label: 'nature:re Team' },
                  ].map((r) => (
                    <label
                      key={r.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface border border-line cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={form.targetRoles.includes(r.id)}
                        onChange={() => toggleTargetRole(r.id)}
                        className="accent-forest"
                      />
                      <span>{r.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-bold text-ink mb-1">Filter by Site (optional)</label>
                <select
                  value={form.siteId}
                  onChange={(e) => setForm((f) => ({ ...f, siteId: e.target.value }))}
                  className="w-full px-3 py-2 bg-surface border border-line rounded-lg"
                >
                  <option value="ALL">All Sites</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Quick Email ID Template Button */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={applyEmailNoticeTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest-light text-forest font-semibold hover:bg-forest hover:text-white transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Prefill Email ID &amp; Portal Notice
            </button>
          </div>

          <div>
            <label className="block font-semibold mb-1">Notification Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Ground Staff Portal Email & Reporting Update"
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Message *</label>
            <textarea
              rows={3}
              required
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              placeholder="Write instructions, email ID notice, or site update..."
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Action Link Destination</label>
            <select
              value={form.linkPath}
              onChange={(e) => setForm((f) => ({ ...f, linkPath: e.target.value }))}
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            >
              <option value="/field-operations">Field Operations</option>
              <option value="/sites">Sites Directory</option>
              <option value="/projects">Project Tracking</option>
              <option value="/settings">Profile &amp; Settings</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setComposeOpen(false)}
              className="px-4 py-2 border border-line rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2 rounded-lg bg-forest text-white font-semibold hover:bg-forest-dark inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              {sending ? 'Sending...' : 'Send Notification'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
