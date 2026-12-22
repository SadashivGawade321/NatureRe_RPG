import express from 'express';
import crypto from 'crypto';
import { PERMISSIONS } from '../config/roles.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { recordActivity } from '../services/auditService.js';
import { getStore, persistStore } from '../services/dataStore.js';

const router = express.Router();

router.get('/', authenticate, requirePermission(PERMISSIONS.VIEW_PARTNER_ADMIN), (_req, res) => {
  const store = getStore();
  const partners = store.partners.map((p) => {
    const mappings = store.partnerSiteMappings
      .filter((m) => m.partnerId === p.id && m.active)
      .map((m) => {
        const site = store.sites.find((s) => s.id === m.siteId);
        return {
          mappingId: m.id,
          siteId: m.siteId,
          siteName: site?.name || m.siteId,
          city: site?.city || '',
          fundingScope: m.fundingScope,
        };
      });
    return {
      ...p,
      assignedSites: mappings,
    };
  });

  res.json({
    partners,
    sites: store.sites.map((s) => ({ id: s.id, name: s.name, city: s.city })),
  });
});

router.post('/', authenticate, requirePermission(PERMISSIONS.MANAGE_PARTNERS), (req, res) => {
  const { name, type = 'Corporate CSR Partner', contactPerson = '' } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Partner name is required.' });
  }
  const store = getStore();
  const partner = {
    id: `ptr-${crypto.randomUUID().slice(0, 6)}`,
    name: name.trim(),
    type: type.trim(),
    contactPerson: contactPerson.trim(),
    active: true,
  };
  store.partners.push(partner);
  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'Partner',
    recordId: partner.id,
    action: 'CREATE_PARTNER',
    newValue: partner,
  });

  return res.status(201).json({ partner });
});

router.patch('/:id', authenticate, requirePermission(PERMISSIONS.MANAGE_PARTNERS), (req, res) => {
  const store = getStore();
  const partner = store.partners.find((p) => p.id === req.params.id);
  if (!partner) return res.status(404).json({ error: 'Partner not found.' });

  const previousValue = { ...partner };
  const { name, type, contactPerson, active } = req.body || {};
  if (typeof name === 'string' && name.trim()) partner.name = name.trim();
  if (typeof type === 'string' && type.trim()) partner.type = type.trim();
  if (typeof contactPerson === 'string') partner.contactPerson = contactPerson.trim();
  if (typeof active === 'boolean') partner.active = active;

  persistStore();

  recordActivity({
    user: req.user,
    recordType: 'Partner',
    recordId: partner.id,
    action: 'UPDATE_PARTNER',
    previousValue,
    newValue: partner,
  });

  return res.json({ partner });
});

router.post(
  '/mappings',
  authenticate,
  requirePermission(PERMISSIONS.MANAGE_PARTNERS),
  (req, res) => {
    const { partnerId, siteId, fundingScope } = req.body || {};
    const store = getStore();

    const partner = store.partners.find((p) => p.id === partnerId);
    const site = store.sites.find((s) => s.id === siteId);
    if (!partner || !site) {
      return res.status(400).json({ error: 'Valid partnerId and siteId are required.' });
    }

    const existing = store.partnerSiteMappings.find(
      (m) => m.partnerId === partnerId && m.siteId === siteId && m.active
    );
    if (existing) {
      return res.status(409).json({ error: 'This partner is already assigned to this site.' });
    }

    const mapping = {
      id: `psm-${crypto.randomUUID().slice(0, 6)}`,
      partnerId,
      siteId,
      fundingScope: fundingScope || 'General Support (Demo)',
      active: true,
    };

    store.partnerSiteMappings.push(mapping);
    persistStore();

    recordActivity({
      user: req.user,
      recordType: 'PartnerSiteMapping',
      recordId: mapping.id,
      action: 'ASSIGN_PARTNER_SITE',
      newValue: { partnerId, siteId, fundingScope: mapping.fundingScope },
      siteId,
    });

    return res.status(201).json({ mapping });
  }
);

router.delete(
  '/mappings/:mappingId',
  authenticate,
  requirePermission(PERMISSIONS.MANAGE_PARTNERS),
  (req, res) => {
    const store = getStore();
    const mapping = store.partnerSiteMappings.find((m) => m.id === req.params.mappingId);
    if (!mapping) {
      return res.status(404).json({ error: 'Partner-site mapping not found.' });
    }

    mapping.active = false;
    persistStore();

    recordActivity({
      user: req.user,
      recordType: 'PartnerSiteMapping',
      recordId: mapping.id,
      action: 'REMOVE_PARTNER_SITE',
      previousValue: { partnerId: mapping.partnerId, siteId: mapping.siteId, active: true },
      newValue: { active: false },
      siteId: mapping.siteId,
    });

    return res.json({ ok: true });
  }
);

export default router;
