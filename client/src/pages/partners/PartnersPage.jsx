import React, { useCallback, useEffect, useState } from 'react';
import { Handshake, Plus, Trash2, ShieldCheck, Edit3, Power } from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/rbac';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import LoadingState from '../../components/common/LoadingState';

export default function PartnersPage() {
  const { user } = useAuth();
  const [partners, setPartners] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPartner, setSelectedPartner] = useState('');
  const [selectedSite, setSelectedSite] = useState('');
  const [fundingScope, setFundingScope] = useState('');
  const [saving, setSaving] = useState(false);

  // Create/Edit Partner Modal
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState(null);
  const [partnerForm, setPartnerForm] = useState({ name: '', type: 'Corporate CSR Partner', contactPerson: '' });

  const canManage = user?.role === ROLES.TEAM;

  const loadPartners = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/partners');
      setPartners(res.partners || []);
      setSites(res.sites || []);
      if (!selectedPartner && res.partners?.length) setSelectedPartner(res.partners[0].id);
      if (!selectedSite && res.sites?.length) setSelectedSite(res.sites[0].id);
    } catch (err) {
      setError(err.message || 'Unable to load partner mappings.');
    } finally {
      setLoading(false);
    }
  }, [selectedPartner, selectedSite]);

  useEffect(() => {
    loadPartners();
  }, [loadPartners]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiFetch('/partners/mappings', {
        method: 'POST',
        body: JSON.stringify({
          partnerId: selectedPartner,
          siteId: selectedSite,
          fundingScope: fundingScope || 'Funded Site Support (Demo)',
        }),
      });
      setFundingScope('');
      await loadPartners();
    } catch (err) {
      setError(err.message || 'Failed to assign partner.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (mappingId) => {
    setError('');
    try {
      await apiFetch(`/partners/mappings/${mappingId}`, { method: 'DELETE' });
      await loadPartners();
    } catch (err) {
      setError(err.message || 'Failed to remove mapping.');
    }
  };

  const openCreatePartner = () => {
    setEditingPartner(null);
    setPartnerForm({ name: '', type: 'Corporate CSR Partner', contactPerson: '' });
    setPartnerModalOpen(true);
  };

  const openEditPartner = (p) => {
    setEditingPartner(p);
    setPartnerForm({ name: p.name, type: p.type, contactPerson: p.contactPerson || '' });
    setPartnerModalOpen(true);
  };

  const handleSavePartner = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingPartner) {
        await apiFetch(`/partners/${editingPartner.id}`, {
          method: 'PATCH',
          body: JSON.stringify(partnerForm),
        });
      } else {
        await apiFetch('/partners', {
          method: 'POST',
          body: JSON.stringify(partnerForm),
        });
      }
      setPartnerModalOpen(false);
      await loadPartners();
    } catch (err) {
      setError(err.message || 'Failed to save partner.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (partner) => {
    await apiFetch(`/partners/${partner.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active: !partner.active }),
    });
    await loadPartners();
  };

  if (loading) return <LoadingState label="Loading partner-site access mappings..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ink">Partner &amp; Donor Access Management</h1>
          <p className="text-xs text-ink-muted mt-1">
            Many-to-many partner-site mappings enforced at the backend API layer.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreatePartner}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-dark"
          >
            <Plus className="w-3.5 h-3.5" /> New Partner
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      {canManage && (
        <Card title="Assign Partner to Site" subtitle="Changes take effect immediately on partner login/API checks">
          <form onSubmit={handleAssign} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Partner</label>
              <select
                value={selectedPartner}
                onChange={(e) => setSelectedPartner(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-lg"
              >
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Site</label>
              <select
                value={selectedSite}
                onChange={(e) => setSelectedSite(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-lg"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Funding Scope</label>
              <input
                type="text"
                value={fundingScope}
                onChange={(e) => setFundingScope(e.target.value)}
                placeholder="e.g. Canopy Restoration"
                className="w-full px-3 py-2 text-xs bg-canvas border border-line rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-forest-dark disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              {saving ? 'Assigning...' : 'Add Mapping'}
            </button>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {partners.map((partner) => (
          <Card key={partner.id}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-forest-light text-forest flex items-center justify-center">
                  <Handshake className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-ink">{partner.name}</h2>
                  <p className="text-xs text-ink-muted">{partner.type}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge variant={partner.active ? 'success' : 'neutral'}>
                  {partner.active ? 'Active' : 'Inactive'}
                </Badge>
                {canManage && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditPartner(partner)}
                      className="p-1 text-ink-muted hover:text-forest"
                      title="Edit partner"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(partner)}
                      className="p-1 text-ink-muted hover:text-amber-700"
                      title={partner.active ? 'Deactivate partner' : 'Activate partner'}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-line space-y-2">
              <p className="text-xs font-semibold text-ink flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-forest" />
                Assigned Sites ({partner.assignedSites.length})
              </p>
              {partner.assignedSites.length === 0 ? (
                <p className="text-xs text-ink-muted">No sites mapped.</p>
              ) : (
                partner.assignedSites.map((m) => (
                  <div
                    key={m.mappingId}
                    className="p-2.5 rounded-lg bg-canvas border border-line flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">{m.siteName}</p>
                      <p className="text-[11px] text-ink-muted truncate">{m.fundingScope}</p>
                    </div>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => handleRemove(m.mappingId)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                        title="Remove site assignment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={partnerModalOpen}
        onClose={() => setPartnerModalOpen(false)}
        title={editingPartner ? 'Edit Partner' : 'Create Partner'}
      >
        <form onSubmit={handleSavePartner} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Organisation Name *</label>
            <input
              type="text"
              required
              value={partnerForm.name}
              onChange={(e) => setPartnerForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Partner Type</label>
            <input
              type="text"
              value={partnerForm.type}
              onChange={(e) => setPartnerForm((f) => ({ ...f, type: e.target.value }))}
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Contact Person (Fictional Demo)</label>
            <input
              type="text"
              value={partnerForm.contactPerson}
              onChange={(e) => setPartnerForm((f) => ({ ...f, contactPerson: e.target.value }))}
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPartnerModalOpen(false)}
              className="px-4 py-2 border border-line rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-forest text-white rounded-lg font-semibold">
              {saving ? 'Saving...' : 'Save Partner'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
