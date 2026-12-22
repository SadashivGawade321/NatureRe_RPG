import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  UserPlus,
  KeyRound,
  Mail,
  Copy,
  Check,
  Edit3,
  Power,
  Sparkles,
  Plus,
  Trash2,
  Search,
  Trees,
  Handshake,
  Bell,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import Card from '../../components/common/Card';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';

function randomPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 8; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `NRU-${out}!`;
}

function buildEmailFromName(name) {
  const slug = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('.');
  if (!slug) return '';
  return `${slug}@naturere-urban.org`;
}

export default function TeamAccessPage() {
  const { user: currentUser } = useAuth();
  const canManage = currentUser?.role === ROLES.TEAM;

  const [users, setUsers] = useState([]);
  const [sites, setSites] = useState([]);
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [roleFilter, setRoleFilter] = useState('ALL');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Single Create / Edit Modal
  const [singleOpen, setSingleOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    name: '',
    title: '',
    email: '',
    password: '',
    role: ROLES.SITE_STAFF,
    assignedSiteIds: [],
    partnerId: '',
  });
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  // Batch Multi-Staff Modal
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchRows, setBatchRows] = useState([]);
  const [batchError, setBatchError] = useState('');

  // Generated Credentials & Email Modal
  const [credentialsList, setCredentialsList] = useState([]);
  const [copiedId, setCopiedId] = useState('');
  const [notifiedId, setNotifiedId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/users');
      setUsers(res.users || []);
      setSites(res.sites || []);
      setPartners(res.partners || []);
    } catch (err) {
      setError(err.message || 'Unable to load Team & Staff accounts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateSingle = () => {
    setEditingUser(null);
    setModalError('');
    setForm({
      name: '',
      title: 'Ground Field Staff',
      email: '',
      password: randomPassword(),
      role: ROLES.SITE_STAFF,
      assignedSiteIds: sites[0] ? [sites[0].id] : [],
      partnerId: partners[0]?.id || '',
    });
    setSingleOpen(true);
  };

  const openEditUser = (u) => {
    setEditingUser(u);
    setModalError('');
    setForm({
      name: u.name,
      title: u.title || '',
      email: u.email,
      password: '',
      role: u.role,
      assignedSiteIds: u.assignedSiteIds || [],
      partnerId: u.partnerId || partners[0]?.id || '',
    });
    setSingleOpen(true);
  };

  const toggleSiteInForm = (siteId) => {
    setForm((prev) => {
      const exists = prev.assignedSiteIds.includes(siteId);
      return {
        ...prev,
        assignedSiteIds: exists
          ? prev.assignedSiteIds.filter((id) => id !== siteId)
          : [...prev.assignedSiteIds, siteId],
      };
    });
  };

  const handleSaveSingle = async (e) => {
    e.preventDefault();
    setSaving(true);
    setModalError('');
    try {
      if (editingUser) {
        await apiFetch(`/users/${editingUser.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: form.name,
            title: form.title,
            role: form.role,
            assignedSiteIds: form.assignedSiteIds,
            partnerId: form.partnerId,
          }),
        });
        setSingleOpen(false);
        await loadData();
      } else {
        const res = await apiFetch('/users', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setSingleOpen(false);
        setCredentialsList([res.credential]);
        await loadData();
      }
    } catch (err) {
      setModalError(err.message || 'Unable to save user account.');
    } finally {
      setSaving(false);
    }
  };

  // Multi-staff batch helpers
  const openBatchModal = () => {
    setBatchError('');
    setBatchRows([
      {
        name: '',
        title: 'Ground Field Staff',
        siteId: sites[0]?.id || 'site-1',
        email: '',
        password: randomPassword(),
      },
      {
        name: '',
        title: 'Ground Field Staff',
        siteId: sites[1]?.id || sites[0]?.id || 'site-2',
        email: '',
        password: randomPassword(),
      },
    ]);
    setBatchOpen(true);
  };

  const updateBatchRow = (idx, patch) => {
    setBatchRows((rows) =>
      rows.map((r, i) => {
        if (i !== idx) return r;
        const next = { ...r, ...patch };
        if (patch.name !== undefined && (!r.email || r.email === buildEmailFromName(r.name))) {
          next.email = buildEmailFromName(patch.name);
        }
        return next;
      })
    );
  };

  const handleBatchSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setBatchError('');
    try {
      const entries = batchRows
        .filter((r) => r.name.trim())
        .map((r) => ({
          name: r.name.trim(),
          title: r.title.trim() || 'Ground Field Staff',
          role: ROLES.SITE_STAFF,
          assignedSiteIds: [r.siteId],
          email: r.email.trim() || buildEmailFromName(r.name),
          password: r.password.trim() || randomPassword(),
        }));

      if (entries.length === 0) {
        setBatchError('Enter at least one staff member name.');
        setSaving(false);
        return;
      }

      const res = await apiFetch('/users/bulk', {
        method: 'POST',
        body: JSON.stringify({ entries }),
      });

      if (res.errors?.length > 0 && res.createdCount === 0) {
        setBatchError(res.errors.map((er) => `Row ${er.row}: ${er.error}`).join(' | '));
        setSaving(false);
        return;
      }

      setBatchOpen(false);
      setCredentialsList((res.created || []).map((c) => c.credential));
      if (res.errors?.length > 0) {
        setError(`Some batch rows had issues: ${res.errors.map((er) => er.error).join('; ')}`);
      }
      await loadData();
    } catch (err) {
      setBatchError(err.message || 'Batch creation failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (u) => {
    try {
      const res = await apiFetch(`/users/${u.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setCredentialsList([res.credential]);
    } catch (err) {
      setError(err.message || 'Failed to reset password.');
    }
  };

  const handleToggleActive = async (u) => {
    try {
      await apiFetch(`/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !u.active }),
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    }
  };

  const copyCredentialEmail = async (cred) => {
    const portalUrl = window.location.origin;
    const text = `${cred.emailDraft.body}\n\nPortal URL: ${portalUrl}/login`;
    await navigator.clipboard.writeText(text);
    setCopiedId(cred.id);
    setTimeout(() => setCopiedId(''), 2000);
  };

  const buildMailtoHref = (cred) => {
    const portalUrl = window.location.origin;
    const fullBody = `${cred.emailDraft.body}\n\nPortal URL: ${portalUrl}/login`;
    return `mailto:${encodeURIComponent(cred.email)}?subject=${encodeURIComponent(
      cred.emailDraft.subject
    )}&body=${encodeURIComponent(fullBody)}`;
  };

  const sendInAppEmailNotice = async (cred) => {
    const siteList = cred.assignedSites.map((s) => s.name).join(', ') || 'assigned sites';
    await apiFetch('/notifications', {
      method: 'POST',
      body: JSON.stringify({
        targetMode: 'SPECIFIC_USERS',
        targetUserIds: [cred.id],
        title: `Account & Email ID Confirmed (${cred.email})`,
        message: `Welcome ${cred.name}. Your Nature:re Urban login Email ID is ${cred.email} for ${siteList}.`,
        linkPath: '/field-operations',
      }),
    });
    setNotifiedId(cred.id);
    setTimeout(() => setNotifiedId(''), 2500);
  };

  if (loading) return <LoadingState label="Loading Team & Staff directory..." />;

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (siteFilter !== 'ALL' && !u.assignedSiteIds.includes(siteFilter)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.partnerName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const staffCount = users.filter((u) => u.role === ROLES.SITE_STAFF).length;
  const partnerLoginCount = users.filter((u) => u.role === ROLES.PARTNER).length;
  const activeCount = users.filter((u) => u.active).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink">Team &amp; Staff Access Management</h1>
          <p className="text-xs text-ink-muted mt-1">
            Assign ground staff to specific sites, configure partner logins, generate Email IDs &amp;
            passwords, and send onboarding credentials.
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openBatchModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-forest text-forest text-xs font-semibold hover:bg-forest-light"
            >
              <Users className="w-3.5 h-3.5" />
              Add Multiple Ground Staff
            </button>
            <button
              type="button"
              onClick={openCreateSingle}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-dark"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Staff / User Account
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Accounts" value={users.length} icon={Users} />
        <StatCard label="Ground Site Staff" value={staffCount} icon={Trees} tone="leaf" />
        <StatCard label="Partner Logins" value={partnerLoginCount} icon={Handshake} />
        <StatCard label="Active Accounts" value={activeCount} icon={Power} tone="leaf" />
      </div>

      {/* Filters */}
      <Card>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search staff name, email, or partner..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-canvas border border-line rounded-lg focus:outline-none focus:border-forest"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
          >
            <option value="ALL">All Roles</option>
            <option value={ROLES.SITE_STAFF}>Site Staff</option>
            <option value={ROLES.PARTNER}>Partners &amp; Donors</option>
            <option value={ROLES.TEAM}>nature:re Team</option>
            <option value={ROLES.TOP_MANAGEMENT}>Top Management</option>
          </select>

          <select
            value={siteFilter}
            onChange={(e) => setSiteFilter(e.target.value)}
            className="text-xs bg-canvas border border-line rounded-lg px-2.5 py-1.5"
          >
            <option value="ALL">All Sites</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Accounts Table */}
      <Card
        title={`Staff, Partner & Management Accounts (${filteredUsers.length})`}
        subtitle="Each account signs in with its own Email ID & Password and sees only its permitted role & sites"
        noPadding
      >
        {filteredUsers.length === 0 ? (
          <EmptyState title="No matching accounts" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-canvas border-b border-line text-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Name &amp; Title</th>
                  <th className="px-4 py-3">Login Email ID</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Assigned Sites / Partner</th>
                  <th className="px-4 py-3">Status</th>
                  {canManage && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-canvas/50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-ink">{u.name}</p>
                      <p className="text-[11px] text-ink-muted">{u.title}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-ink">{u.email}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          u.role === ROLES.TEAM
                            ? 'forest'
                            : u.role === ROLES.SITE_STAFF
                            ? 'success'
                            : u.role === ROLES.PARTNER
                            ? 'info'
                            : 'neutral'
                        }
                      >
                        {u.roleLabel}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {u.role === ROLES.PARTNER && u.partnerName && (
                        <p className="text-[11px] font-semibold text-forest mb-1">
                          Partner: {u.partnerName}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {u.assignedSites.length === sites.length ? (
                          <Badge variant="neutral">All 6 Sites</Badge>
                        ) : u.assignedSites.length === 0 ? (
                          <span className="text-ink-muted">No sites assigned</span>
                        ) : (
                          u.assignedSites.map((s) => (
                            <Badge key={s.id} variant="neutral">
                              {s.code}
                            </Badge>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.active ? 'success' : 'error'}>
                        {u.active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditUser(u)}
                            className="p-1.5 rounded border border-line hover:border-forest text-ink-muted hover:text-forest"
                            title="Edit role & assigned sites"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResetPassword(u)}
                            className="p-1.5 rounded border border-line hover:border-forest text-ink-muted hover:text-forest"
                            title="Generate new password & email draft"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          {u.id !== currentUser?.id && (
                            <button
                              type="button"
                              onClick={() => handleToggleActive(u)}
                              className="p-1.5 rounded border border-line hover:border-amber-600 text-ink-muted hover:text-amber-700"
                              title={u.active ? 'Deactivate account' : 'Activate account'}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Single Create / Edit Account Modal */}
      <Modal
        open={singleOpen}
        onClose={() => setSingleOpen(false)}
        title={editingUser ? `Edit Access: ${editingUser.name}` : 'Create Staff / User Account'}
        subtitle={
          editingUser
            ? 'Update assigned sites, role, or partner mapping'
            : 'Assign role, specific sites, email ID, and temporary password'
        }
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveSingle} className="space-y-4 text-xs">
          {modalError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800">
              {modalError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((f) => ({
                    ...f,
                    name: val,
                    email:
                      !editingUser && (!f.email || f.email === buildEmailFromName(f.name))
                        ? buildEmailFromName(val)
                        : f.email,
                  }));
                }}
                placeholder="e.g. Kiran Sawant"
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Designation / Title</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Site Supervisor"
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Role *</label>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              >
                <option value={ROLES.SITE_STAFF}>Site Staff (Ground Field Operations)</option>
                <option value={ROLES.PARTNER}>Partners &amp; Donors (Funded Sites View Only)</option>
                <option value={ROLES.TEAM}>nature:re Team (Operations Manager)</option>
                <option value={ROLES.TOP_MANAGEMENT}>Top Management (All Sites View Only)</option>
              </select>
            </div>

            {!editingUser && (
              <div>
                <label className="block font-semibold mb-1">Login Email ID *</label>
                <div className="flex gap-1.5">
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="kiran.sawant@naturere-urban.org"
                    className="flex-1 px-3 py-2 bg-canvas border border-line rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({ ...f, email: buildEmailFromName(f.name) || f.email }))
                    }
                    className="px-2.5 py-2 rounded-lg border border-line bg-surface hover:border-forest"
                    title="Auto-generate email from name"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-forest" />
                  </button>
                </div>
              </div>
            )}

            {!editingUser && (
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Temporary Password *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    className="flex-1 px-3 py-2 bg-canvas border border-line rounded-lg font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, password: randomPassword() }))}
                    className="px-3 py-2 rounded-lg border border-line bg-surface hover:border-forest font-semibold inline-flex items-center gap-1"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-forest" /> Generate
                  </button>
                </div>
              </div>
            )}
          </div>

          {form.role === ROLES.SITE_STAFF && (
            <div className="p-3.5 rounded-xl bg-canvas border border-line space-y-2">
              <p className="font-bold text-ink">Assign Green Corridor Site(s) *</p>
              <p className="text-[11px] text-ink-muted">
                This staff member will only access and submit ground reports for the selected site(s).
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {sites.map((s) => (
                  <label
                    key={s.id}
                    className="flex items-center gap-2 p-2 rounded-lg bg-surface border border-line cursor-pointer hover:border-forest"
                  >
                    <input
                      type="checkbox"
                      checked={form.assignedSiteIds.includes(s.id)}
                      onChange={() => toggleSiteInForm(s.id)}
                      className="accent-forest"
                    />
                    <span className="font-medium text-ink">{s.name}</span>
                    <span className="text-[10px] text-ink-muted ml-auto">{s.city}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {form.role === ROLES.PARTNER && (
            <div className="p-3.5 rounded-xl bg-canvas border border-line space-y-2">
              <label className="block font-bold text-ink">Partner Organisation *</label>
              <p className="text-[11px] text-ink-muted">
                Partner login automatically inherits the funded sites mapped to this partner in the
                Partners module.
              </p>
              <select
                value={form.partnerId}
                onChange={(e) => setForm((f) => ({ ...f, partnerId: e.target.value }))}
                className="w-full px-3 py-2 bg-surface border border-line rounded-lg"
              >
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.type})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSingleOpen(false)}
              className="px-4 py-2 border border-line rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-forest text-white rounded-lg font-semibold hover:bg-forest-dark disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Create & Generate Credentials'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Batch Multiple Ground Staff Modal */}
      <Modal
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        title="Add Multiple Ground Staff Members"
        subtitle="Create accounts across different sites at once and generate Email IDs & Passwords for each"
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleBatchSubmit} className="space-y-4 text-xs">
          {batchError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800">
              {batchError}
            </div>
          )}

          <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
            {batchRows.map((row, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-canvas border border-line grid grid-cols-1 sm:grid-cols-12 gap-2 items-end"
              >
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold mb-1">Staff Name *</label>
                  <input
                    type="text"
                    required
                    value={row.name}
                    onChange={(e) => updateBatchRow(idx, { name: e.target.value })}
                    placeholder="Full name"
                    className="w-full px-2.5 py-1.5 bg-surface border border-line rounded-lg"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold mb-1">Assigned Site *</label>
                  <select
                    value={row.siteId}
                    onChange={(e) => updateBatchRow(idx, { siteId: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-surface border border-line rounded-lg"
                  >
                    {sites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold mb-1">Generated Email ID</label>
                  <input
                    type="email"
                    required
                    value={row.email}
                    onChange={(e) => updateBatchRow(idx, { email: e.target.value })}
                    placeholder="name@naturere-urban.org"
                    className="w-full px-2.5 py-1.5 bg-surface border border-line rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold mb-1">Password</label>
                  <input
                    type="text"
                    required
                    value={row.password}
                    onChange={(e) => updateBatchRow(idx, { password: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-surface border border-line rounded-lg font-mono"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    disabled={batchRows.length <= 1}
                    onClick={() => setBatchRows((rows) => rows.filter((_, i) => i !== idx))}
                    className="p-2 rounded-lg border border-line text-red-700 hover:bg-red-50 disabled:opacity-40"
                    title="Remove row"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={() =>
                setBatchRows((rows) => [
                  ...rows,
                  {
                    name: '',
                    title: 'Ground Field Staff',
                    siteId: sites[rows.length % sites.length]?.id || 'site-1',
                    email: '',
                    password: randomPassword(),
                  },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-forest text-forest font-semibold hover:bg-forest-light"
            >
              <Plus className="w-3.5 h-3.5" /> Add Another Staff Row
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setBatchOpen(false)}
                className="px-4 py-2 border border-line rounded-lg font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-forest text-white rounded-lg font-semibold hover:bg-forest-dark disabled:opacity-60"
              >
                {saving ? 'Creating...' : `Create ${batchRows.length} Staff Account(s)`}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Generated Credentials & Send via Email Modal */}
      <Modal
        open={credentialsList.length > 0}
        onClose={() => setCredentialsList([])}
        title="Ready-to-Send Staff Login Credentials"
        subtitle="Copy the onboarding message or open your email app to send Email ID & Password directly"
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4 text-xs">
          {credentialsList.map((cred) => (
            <div key={cred.id} className="p-4 rounded-xl bg-canvas border border-line space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-ink">{cred.name}</p>
                  <p className="text-[11px] text-ink-muted">
                    {cred.roleLabel} ·{' '}
                    {cred.assignedSites.map((s) => s.name).join(', ') || 'All Sites'}
                  </p>
                </div>
                <Badge variant="success">Account Ready</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-lg bg-surface border border-line">
                <div>
                  <p className="text-[10px] uppercase text-ink-muted">Login Email ID</p>
                  <p className="font-mono font-bold text-ink mt-0.5">{cred.email}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-ink-muted">Temporary Password</p>
                  <p className="font-mono font-bold text-forest mt-0.5">{cred.password}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => copyCredentialEmail(cred)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface font-semibold hover:border-forest"
                >
                  {copiedId === cred.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied Email Text
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-forest" /> Copy Email &amp; Credentials
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => sendInAppEmailNotice(cred)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-forest text-forest bg-surface font-semibold hover:bg-forest-light"
                >
                  {notifiedId === cred.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> In-App Notice Sent
                    </>
                  ) : (
                    <>
                      <Bell className="w-3.5 h-3.5" /> Send In-App Notice
                    </>
                  )}
                </button>
                <a
                  href={buildMailtoHref(cred)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-forest text-white font-semibold hover:bg-forest-dark"
                >
                  <Mail className="w-3.5 h-3.5" /> Send via Email App
                </a>
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
