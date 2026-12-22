import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClipboardCheck,
  Sprout,
  Wrench,
  AlertTriangle,
  Camera,
  Wifi,
  WifiOff,
  RefreshCw,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useNetwork } from '../../context/NetworkContext';
import { ROLES } from '../../utils/rbac';
import { formatDateTime, getStatusVariant } from '../../utils/formatters';
import {
  listSyncQueue,
  removeOfflineRecord,
  syncPendingQueue,
  upsertOfflineRecord,
} from '../../services/offlineDb';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';

const CONFIGURABLE_LOSS_CATEGORIES = [
  'Water Stress (Demo default)',
  'Pest / Disease (Demo default)',
  'Grazing / Vandalism (Demo default)',
  'Weather / Waterlogging (Demo default)',
];

const CONFIGURABLE_MAINT_CATEGORIES = [
  'Irrigation & Watering (Demo default)',
  'Weeding & Mulching (Demo default)',
  'Fencing & Staking (Demo default)',
  'Compost / Soil Care (Demo default)',
];

const CONFIGURABLE_ISSUE_CATEGORIES = [
  'Fencing & Security (Demo default)',
  'Water Supply Disruption (Demo default)',
  'Encroachment / Dumping (Demo default)',
  'Safety Hazard (Demo default)',
];

export default function FieldOperationsPage() {
  const { user } = useAuth();
  const { isOnline, pendingSyncCount, refreshQueueCount } = useNetwork();
  const isTeam = user?.role === ROLES.TEAM;
  const canSubmit = user?.role === ROLES.TEAM || user?.role === ROLES.SITE_STAFF;

  const [reports, setReports] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [sites, setSites] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [queueItems, setQueueItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('submissions'); // submissions | pending | photos | review
  const [syncMessage, setSyncMessage] = useState('');

  // Form Modal
  const [formType, setFormType] = useState(null); // WORK_COMPLETION | PLANT_LOSS | MAINTENANCE | SITE_ISSUE
  const [editingQueueId, setEditingQueueId] = useState(null);
  const [formState, setFormState] = useState({});
  const [capturedPhotos, setCapturedPhotos] = useState([]);
  const [gpsStatus, setGpsStatus] = useState('Not requested');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Camera Preview
  const videoRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);

  // Review Modal (for nature:re Team)
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const q = await listSyncQueue();
      setQueueItems(q);
      await refreshQueueCount();

      if (navigator.onLine) {
        const [repRes, phoRes, siteRes, projRes, taskRes] = await Promise.all([
          apiFetch('/field/reports'),
          apiFetch('/field/photos'),
          apiFetch('/sites'),
          apiFetch('/pm/projects'),
          apiFetch('/pm/tasks'),
        ]);
        setReports(repRes.reports || []);
        setPhotos(phoRes.photos || []);
        setSites(siteRes.sites || []);
        setProjects(projRes.projects || []);
        setTasks(taskRes.tasks || []);
      }
    } catch {
      // Remain usable offline with IndexedDB queue
    } finally {
      setLoading(false);
    }
  }, [refreshQueueCount]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSyncNow = useCallback(async () => {
    if (!navigator.onLine) {
      setSyncMessage('Offline — pending entries remain safely stored in IndexedDB.');
      return;
    }
    setSyncMessage('Synchronising pending field records...');
    const res = await syncPendingQueue(apiFetch);
    await refreshQueueCount();
    await loadAll();
    setSyncMessage(
      `Sync complete: ${res.synced} uploaded, ${res.failed} failed${
        res.conflicts.length ? `, ${res.conflicts.length} conflict(s)` : ''
      }.`
    );
  }, [loadAll, refreshQueueCount]);

  useEffect(() => {
    if (isOnline && pendingSyncCount > 0) {
      handleSyncNow();
    }
  }, [isOnline, pendingSyncCount, handleSyncNow]);

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((tr) => tr.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const openForm = (type, existingQueueItem = null) => {
    setFormError('');
    stopCamera();

    if (existingQueueItem) {
      const p = existingQueueItem.payload;
      setEditingQueueId(existingQueueItem.id);
      setFormType(p.type);
      setFormState({
        siteId: p.siteId,
        projectId: p.projectId || '',
        taskId: p.taskId || '',
        title: p.title || '',
        description: p.description || '',
        category: p.category || '',
        severity: p.severity || 'Medium',
        quantity: p.quantity ?? '',
        workHours: p.workHours ?? '',
        speciesName: p.speciesName || '',
        locationWithinSite: p.locationWithinSite || '',
        followUpAction: p.followUpAction || '',
        assignedTeam: p.assignedTeam || '',
        observedAt: (p.observedAt || new Date().toISOString()).slice(0, 16),
      });
      setCapturedPhotos(p.photos || []);
      return;
    }

    setEditingQueueId(null);
    setFormType(type);
    setCapturedPhotos([]);
    setGpsStatus('Will capture on photo if permitted');
    setFormState({
      siteId: sites[0]?.id || user?.permittedSiteIds?.[0] || 'site-1',
      projectId: projects[0]?.id || '',
      taskId: '',
      title: '',
      description: '',
      category:
        type === 'PLANT_LOSS'
          ? CONFIGURABLE_LOSS_CATEGORIES[0]
          : type === 'MAINTENANCE'
          ? CONFIGURABLE_MAINT_CATEGORIES[0]
          : type === 'SITE_ISSUE'
          ? CONFIGURABLE_ISSUE_CATEGORIES[0]
          : 'Site Work',
      severity: 'Medium',
      quantity: '',
      workHours: '',
      speciesName: '',
      locationWithinSite: '',
      followUpAction: '',
      assignedTeam: '',
      observedAt: new Date().toISOString().slice(0, 16),
    });
  };

  const requestGpsCoords = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        setGpsStatus('GPS unsupported by browser (submitting without coordinates)');
        resolve({ latitude: null, longitude: null });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsStatus(
            `GPS captured (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
          );
          resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        },
        () => {
          setGpsStatus('GPS unavailable / permission denied (saved honestly as unavailable)');
          resolve({ latitude: null, longitude: null });
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    });

  const startLiveCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setFormError('Camera stream unavailable in browser; use "Select / Capture Photo File" below.');
    }
  };

  const snapLivePhoto = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    stopCamera();

    const coords = await requestGpsCoords();
    setCapturedPhotos((prev) => [
      ...prev,
      {
        capturedAt: new Date().toISOString(),
        latitude: coords.latitude,
        longitude: coords.longitude,
        dataUrl,
        caption: formState.title || `${formType} field photo`,
      },
    ]);
  };

  const handlePhotoFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const coords = await requestGpsCoords();
      setCapturedPhotos((prev) => [
        ...prev,
        {
          capturedAt: new Date().toISOString(),
          latitude: coords.latitude,
          longitude: coords.longitude,
          dataUrl: reader.result,
          caption: formState.title || file.name,
        },
      ]);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitForm = async (e, saveAsDraft = false) => {
    e.preventDefault();
    setFormError('');

    if (!formState.title || !formState.siteId) {
      setFormError('Site and Title / Activity summary are required.');
      return;
    }
    if (formType === 'PLANT_LOSS' && (!formState.quantity || Number(formState.quantity) <= 0)) {
      setFormError('Please specify a positive number of affected plants.');
      return;
    }

    setSubmitting(true);
    const clientRecordId = editingQueueId || `offline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const payload = {
      clientRecordId,
      type: formType,
      siteId: formState.siteId,
      projectId: formState.projectId || null,
      taskId: formState.taskId || null,
      title: formState.title,
      description: formState.description,
      category: formState.category,
      severity: formState.severity,
      quantity: formState.quantity === '' ? null : Number(formState.quantity),
      workHours: formState.workHours === '' ? null : Number(formState.workHours),
      speciesName: formState.speciesName,
      locationWithinSite: formState.locationWithinSite,
      followUpAction: formState.followUpAction,
      assignedTeam: formState.assignedTeam,
      observedAt: formState.observedAt ? new Date(formState.observedAt).toISOString() : new Date().toISOString(),
      photos: capturedPhotos,
    };

    try {
      if (saveAsDraft || !navigator.onLine) {
        await upsertOfflineRecord({
          id: clientRecordId,
          syncStatus: saveAsDraft ? 'Saved Locally' : 'Pending Sync',
          createdAt: new Date().toISOString(),
          payload,
          retryCount: 0,
        });
        setSyncMessage(
          saveAsDraft
            ? 'Draft saved locally in IndexedDB.'
            : 'Offline detected — saved locally to IndexedDB sync queue.'
        );
        setFormType(null);
        stopCamera();
        await loadAll();
        return;
      }

      // Online: attempt direct submit; if network fails, queue in IndexedDB automatically
      try {
        const res = await apiFetch('/field/reports', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (editingQueueId) {
          await upsertOfflineRecord({
            id: clientRecordId,
            syncStatus: 'Synced',
            createdAt: new Date().toISOString(),
            payload,
            acknowledgement: res.acknowledgement,
          });
        }
        setSyncMessage('Submitted and acknowledged by server.');
        setFormType(null);
        stopCamera();
        await loadAll();
      } catch (networkErr) {
        await upsertOfflineRecord({
          id: clientRecordId,
          syncStatus: 'Pending Sync',
          createdAt: new Date().toISOString(),
          payload,
          lastError: networkErr.message,
        });
        setSyncMessage('Server unreachable — saved to IndexedDB queue for automatic retry.');
        setFormType(null);
        stopCamera();
        await loadAll();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewDecision = async (decision) => {
    if (!reviewTarget) return;
    await apiFetch(`/field/reports/${reviewTarget.id}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, reviewNotes }),
    });
    setReviewTarget(null);
    setReviewNotes('');
    await loadAll();
  };

  if (loading && reports.length === 0 && queueItems.length === 0) {
    return <LoadingState label="Loading field operations & offline queue..." />;
  }

  const reviewQueue = reports.filter((r) => ['Submitted', 'Under Review'].includes(r.status));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink">Field Operations &amp; Offline Sync</h1>
          <p className="text-xs text-ink-muted mt-1">
            Mobile-first ground reporting, timestamped/GPS photograph capture, IndexedDB offline
            queue, and team review workflow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isOnline ? 'success' : 'warning'}>
            {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {isOnline ? 'Online' : 'Offline Mode'} · {pendingSyncCount} Pending
          </Badge>
          <button
            type="button"
            onClick={handleSyncNow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-dark"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Queue ({pendingSyncCount})
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className="p-3 rounded-lg bg-forest-light border border-forest/20 text-xs font-medium text-forest">
          {syncMessage}
        </div>
      )}

      {/* Mobile-First Large Action Buttons */}
      {canSubmit && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => openForm('WORK_COMPLETION')}
            className="p-4 rounded-xl bg-forest text-white text-left flex items-center gap-3 shadow-sm hover:bg-forest-dark transition-colors"
          >
            <ClipboardCheck className="w-6 h-6 shrink-0" />
            <div>
              <p className="text-sm font-bold">Submit Work Update</p>
              <p className="text-[11px] text-emerald-100">Completed tasks &amp; hours</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => openForm('PLANT_LOSS')}
            className="p-4 rounded-xl bg-amber-600 text-white text-left flex items-center gap-3 shadow-sm hover:bg-amber-700 transition-colors"
          >
            <Sprout className="w-6 h-6 shrink-0" />
            <div>
              <p className="text-sm font-bold">Report Plant Loss</p>
              <p className="text-[11px] text-amber-100">Species, count &amp; cause</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => openForm('MAINTENANCE')}
            className="p-4 rounded-xl bg-sky-700 text-white text-left flex items-center gap-3 shadow-sm hover:bg-sky-800 transition-colors"
          >
            <Wrench className="w-6 h-6 shrink-0" />
            <div>
              <p className="text-sm font-bold">Report Maintenance</p>
              <p className="text-[11px] text-sky-100">Watering, weeding &amp; care</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => openForm('SITE_ISSUE')}
            className="p-4 rounded-xl bg-red-700 text-white text-left flex items-center gap-3 shadow-sm hover:bg-red-800 transition-colors"
          >
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <div>
              <p className="text-sm font-bold">Report Site Issue</p>
              <p className="text-[11px] text-red-100">Urgent hazards &amp; photos</p>
            </div>
          </button>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-line overflow-x-auto pb-1">
        {[
          { id: 'submissions', label: `All Submissions (${reports.length})` },
          { id: 'pending', label: `Offline & Sync Queue (${queueItems.length})` },
          { id: 'photos', label: `Photo Metadata Gallery (${photos.length})` },
          ...(isTeam ? [{ id: 'review', label: `Review Queue (${reviewQueue.length})` }] : []),
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap border-b-2 ${
              activeTab === tab.id ? 'border-forest text-forest' : 'border-transparent text-ink-muted'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Submissions */}
      {activeTab === 'submissions' && (
        <Card title="Submission History" subtitle="Work updates, plant losses, maintenance, and site issues">
          {reports.length === 0 ? (
            <EmptyState title="No submissions recorded yet" />
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div key={r.id} className="p-4 rounded-xl border border-line flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-ink">{r.title}</span>
                      <Badge variant="forest">{r.type.replace('_', ' ')}</Badge>
                      <Badge variant="neutral">{r.siteName}</Badge>
                      {r.quantity !== null && r.quantity !== undefined && (
                        <Badge variant="warning">Qty: {r.quantity}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted mt-1">{r.description}</p>
                    <p className="text-[11px] text-ink-muted mt-1">
                      By {r.submittedByName} · {formatDateTime(r.observedAt)} · {r.photos?.length || 0} photo(s)
                    </p>
                    {r.reviewNotes && (
                      <p className="text-xs text-forest mt-1">
                        <strong>Reviewer Note:</strong> {r.reviewNotes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={getStatusVariant(r.status)}>{r.status}</Badge>
                    {isTeam && ['Submitted', 'Under Review'].includes(r.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewTarget(r);
                          setReviewNotes('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-forest text-white text-xs font-semibold"
                      >
                        Review
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* TAB 2: IndexedDB Offline Queue */}
      {activeTab === 'pending' && (
        <Card
          title="IndexedDB Local &amp; Pending Sync Queue"
          subtitle="Saved locally on this device; supports offline editing, duplicate-safe IDs & upload acknowledgements"
        >
          {queueItems.length === 0 ? (
            <EmptyState
              title="No local queue entries"
              description="Submit a report while offline or click 'Save Draft Locally' to inspect IndexedDB persistence."
            />
          ) : (
            <div className="space-y-3">
              {queueItems.map((item) => (
                <div key={item.id} className="p-4 rounded-xl border border-line bg-canvas/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-ink">{item.payload.title}</p>
                      <Badge variant={getStatusVariant(item.syncStatus)}>{item.syncStatus}</Badge>
                    </div>
                    <p className="text-xs text-ink-muted mt-1">
                      ID: <code className="font-mono">{item.id}</code> · {item.payload.photos?.length || 0} photo(s)
                    </p>
                    {item.lastError && <p className="text-xs text-red-700 mt-1">{item.lastError}</p>}
                    {item.acknowledgement && (
                      <p className="text-xs text-emerald-700 mt-1">
                        Acknowledged at {formatDateTime(item.acknowledgement.syncedAt)} (Server ID: {item.acknowledgement.serverId})
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {item.syncStatus !== 'Synced' && (
                      <button
                        type="button"
                        onClick={() => openForm(item.payload.type, item)}
                        className="p-2 rounded-lg border border-line bg-surface hover:border-forest text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit Offline
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await removeOfflineRecord(item.id);
                        await loadAll();
                      }}
                      className="p-2 rounded-lg border border-line bg-surface text-red-700 hover:bg-red-50"
                      title="Remove from local queue"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* TAB 3: Photograph Gallery */}
      {activeTab === 'photos' && (
        <Card title="Site Photograph Gallery" subtitle="Displays capture date, time, and honest GPS availability">
          {photos.length === 0 ? (
            <EmptyState icon={Camera} title="No photographs available" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {photos.map((pho) => (
                <div key={pho.id} className="rounded-xl border border-line bg-surface overflow-hidden">
                  {(pho.storageRef?.startsWith('/images/') || pho.storageRef?.startsWith('data:image/')) && (
                    <img src={pho.storageRef} alt={pho.caption} className="w-full h-44 object-cover border-b border-line" />
                  )}
                  <div className="p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="forest">{pho.siteName}</Badge>
                      <Badge variant={pho.approved ? 'success' : 'warning'}>
                        {pho.approved ? 'Approved' : 'Pending Review'}
                      </Badge>
                    </div>
                    <p className="font-bold text-ink">{pho.caption}</p>
                    <p className="text-ink-muted flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatDateTime(pho.capturedAt)}
                    </p>
                    <p className="text-ink-muted flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {pho.locationStatus === 'GPS_CAPTURED'
                        ? `${pho.latitude?.toFixed(5)}, ${pho.longitude?.toFixed(5)}`
                        : 'Location not verified (GPS unavailable)'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* TAB 4: Team Review Queue */}
      {activeTab === 'review' && isTeam && (
        <Card title="nature:re Team Review Queue" subtitle="Approve, reject, or request corrections on incoming field entries">
          {reviewQueue.length === 0 ? (
            <EmptyState title="Review queue clear" description="All field reports have been reviewed." />
          ) : (
            <div className="space-y-3">
              {reviewQueue.map((r) => (
                <div key={r.id} className="p-4 rounded-xl border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-ink">{r.title}</p>
                    <p className="text-xs text-ink-muted">
                      {r.siteName} · {r.type.replace('_', ' ')} · By {r.submittedByName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewTarget(r);
                      setReviewNotes('');
                    }}
                    className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold self-start"
                  >
                    Open Review Decision
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Field Entry Form Modal */}
      <Modal
        open={Boolean(formType)}
        onClose={() => {
          stopCamera();
          setFormType(null);
        }}
        title={
          formType === 'WORK_COMPLETION'
            ? 'Submit Work Completion Update'
            : formType === 'PLANT_LOSS'
            ? 'Report Plant Loss'
            : formType === 'MAINTENANCE'
            ? 'Report Maintenance Activity'
            : 'Report Site Issue'
        }
        subtitle="Works online and offline — categories shown are configurable demo defaults"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={(e) => handleSubmitForm(e, false)} className="space-y-3 text-xs">
          {formError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800">{formError}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Site *</label>
              <select
                required
                value={formState.siteId || ''}
                onChange={(e) => setFormState((f) => ({ ...f, siteId: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">Title / Activity Summary *</label>
              <input
                type="text"
                required
                value={formState.title || ''}
                onChange={(e) => setFormState((f) => ({ ...f, title: e.target.value }))}
                placeholder="Brief clear heading..."
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>

            {formType === 'WORK_COMPLETION' && (
              <div>
                <label className="block font-semibold mb-1">Related Task (optional)</label>
                <select
                  value={formState.taskId || ''}
                  onChange={(e) => setFormState((f) => ({ ...f, taskId: e.target.value }))}
                  className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
                >
                  <option value="">None / General Work</option>
                  {tasks
                    .filter((t) => t.siteId === formState.siteId)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.taskName}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {formType !== 'WORK_COMPLETION' && (
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <select
                  value={formState.category || ''}
                  onChange={(e) => setFormState((f) => ({ ...f, category: e.target.value }))}
                  className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
                >
                  {(formType === 'PLANT_LOSS'
                    ? CONFIGURABLE_LOSS_CATEGORIES
                    : formType === 'MAINTENANCE'
                    ? CONFIGURABLE_MAINT_CATEGORIES
                    : CONFIGURABLE_ISSUE_CATEGORIES
                  ).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block font-semibold mb-1">Date &amp; Time</label>
              <input
                type="datetime-local"
                value={formState.observedAt || ''}
                onChange={(e) => setFormState((f) => ({ ...f, observedAt: e.target.value }))}
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>

            {formType === 'PLANT_LOSS' && (
              <>
                <div>
                  <label className="block font-semibold mb-1">Affected Plants Count *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formState.quantity || ''}
                    onChange={(e) => setFormState((f) => ({ ...f, quantity: e.target.value }))}
                    className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Plant / Species Name (if known)</label>
                  <input
                    type="text"
                    value={formState.speciesName || ''}
                    onChange={(e) => setFormState((f) => ({ ...f, speciesName: e.target.value }))}
                    className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
                  />
                </div>
              </>
            )}

            {(formType === 'WORK_COMPLETION' || formType === 'MAINTENANCE') && (
              <>
                <div>
                  <label className="block font-semibold mb-1">Quantity Completed</label>
                  <input
                    type="number"
                    min="0"
                    value={formState.quantity || ''}
                    onChange={(e) => setFormState((f) => ({ ...f, quantity: e.target.value }))}
                    className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Work Hours</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={formState.workHours || ''}
                    onChange={(e) => setFormState((f) => ({ ...f, workHours: e.target.value }))}
                    className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
                  />
                </div>
              </>
            )}

            {formType !== 'WORK_COMPLETION' && (
              <div>
                <label className="block font-semibold mb-1">Severity / Urgency</label>
                <select
                  value={formState.severity || 'Medium'}
                  onChange={(e) => setFormState((f) => ({ ...f, severity: e.target.value }))}
                  className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
            )}

            <div>
              <label className="block font-semibold mb-1">Location Within Site</label>
              <input
                type="text"
                value={formState.locationWithinSite || ''}
                onChange={(e) => setFormState((f) => ({ ...f, locationWithinSite: e.target.value }))}
                placeholder="e.g. Zone 2 East Walk"
                className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Details &amp; Follow-Up Action</label>
            <textarea
              rows={2}
              value={formState.description || ''}
              onChange={(e) => setFormState((f) => ({ ...f, description: e.target.value }))}
              placeholder="Observations, actions taken, or materials required..."
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>

          {/* Photograph Capture & GPS Section */}
          <div className="p-3 rounded-xl bg-canvas border border-line space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-ink flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-forest" /> Photograph &amp; Metadata Capture
              </span>
              <span className="text-[11px] text-ink-muted">{gpsStatus}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={startLiveCamera}
                className="px-3 py-1.5 rounded-lg bg-forest text-white font-semibold"
              >
                Open Camera
              </button>
              <label className="px-3 py-1.5 rounded-lg border border-line bg-surface font-semibold cursor-pointer hover:border-forest">
                Select / Capture Photo File
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoFile}
                  className="hidden"
                />
              </label>
            </div>

            {cameraActive && (
              <div className="space-y-2">
                <video ref={videoRef} autoPlay playsInline className="w-full max-h-48 rounded-lg bg-black" />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={snapLivePhoto}
                    className="px-3 py-1.5 rounded-lg bg-leaf text-white font-semibold"
                  >
                    Capture Snapshot + Timestamp/GPS
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-1.5 rounded-lg border border-line bg-surface"
                  >
                    Cancel Camera
                  </button>
                </div>
              </div>
            )}

            {capturedPhotos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {capturedPhotos.map((p, idx) => (
                  <div key={idx} className="rounded-lg border border-line bg-surface p-1.5">
                    <img src={p.dataUrl} alt={p.caption} className="w-full h-20 object-cover rounded" />
                    <p className="text-[10px] text-ink-muted mt-1 truncate">
                      {p.latitude !== null ? `GPS: ${p.latitude.toFixed(3)}, ${p.longitude.toFixed(3)}` : 'GPS unavailable'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={(e) => handleSubmitForm(e, true)}
              disabled={submitting}
              className="px-4 py-2 rounded-lg border border-forest text-forest font-semibold hover:bg-forest-light"
            >
              Save Draft Locally (Offline)
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-forest text-white font-semibold hover:bg-forest-dark disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isOnline ? 'Submit Report' : 'Queue Offline Submission'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Team Review Decision Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Review Field Entry: ${reviewTarget?.title || ''}`}
        subtitle="Approving makes photos visible to authorised Partners; Request Correction notifies Site Staff"
      >
        <div className="space-y-4 text-xs">
          <p className="text-ink-muted">{reviewTarget?.description}</p>
          <div>
            <label className="block font-semibold mb-1">Review Notes</label>
            <textarea
              rows={3}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              className="w-full px-3 py-2 bg-canvas border border-line rounded-lg"
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => handleReviewDecision('Rejected')}
              className="px-3 py-2 rounded-lg bg-red-700 text-white font-semibold inline-flex items-center gap-1"
            >
              <XCircle className="w-3.5 h-3.5" /> Reject
            </button>
            <button
              type="button"
              onClick={() => handleReviewDecision('Correction Required')}
              className="px-3 py-2 rounded-lg bg-amber-600 text-white font-semibold"
            >
              Request Correction
            </button>
            <button
              type="button"
              onClick={() => handleReviewDecision('Approved')}
              className="px-3 py-2 rounded-lg bg-forest text-white font-semibold inline-flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
