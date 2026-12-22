import React, { useEffect, useState } from 'react';
import { ShieldCheck, Sliders, AlertCircle, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ROLES } from '../../utils/rbac';
import { apiFetch } from '../../services/api';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';

const METHODS = [
  {
    id: 'explicit_percent_avg',
    label: 'Explicit Source % Complete Average (Default)',
    desc: 'Uses only entered % Complete values; never invents percentages when Excel cells are blank.',
  },
  {
    id: 'completed_task_ratio',
    label: 'Completed Tasks / Total Tasks (Provisional)',
    desc: 'Computes percentage from count of Completed tasks divided by total tasks.',
  },
  {
    id: 'hybrid_status_fallback',
    label: 'Hybrid Status Fallback (Provisional)',
    desc: 'Uses explicit % Complete where available, falling back to Completed=100%, In Progress=50%.',
  },
];

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    apiFetch('/system/settings')
      .then((res) => setSettings(res.settings))
      .catch(() => null);
  }, []);

  const handleMethodChange = async (methodId) => {
    setSaving(true);
    setFeedback('');
    try {
      const res = await apiFetch('/system/settings', {
        method: 'PATCH',
        body: JSON.stringify({ progressMethod: methodId }),
      });
      setSettings(res.settings);
      setFeedback('Progress methodology updated and logged in Activity History.');
    } catch (err) {
      setFeedback(err.message || 'Failed to update setting.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-ink">Profile &amp; System Settings</h1>
        <p className="text-xs text-ink-muted mt-1">
          Account permissions, configurable progress methodology, and open organisational rules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="User Profile &amp; Permissions">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Name</dt>
              <dd className="font-semibold text-ink">{user?.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Email</dt>
              <dd className="font-mono text-xs text-ink">{user?.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Role</dt>
              <dd>
                <Badge variant="forest">
                  <ShieldCheck className="w-3 h-3" />
                  {user?.roleLabel}
                </Badge>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Permitted Sites</dt>
              <dd className="font-semibold text-ink">{user?.permittedSiteIds?.length || 0}</dd>
            </div>
          </dl>
        </Card>

        <Card title="Appearance (Light &amp; Dark Mode)" subtitle="Saved automatically to this browser">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`p-4 rounded-xl border text-left transition-all flex items-center gap-3 ${
                theme === 'light'
                  ? 'border-forest bg-forest-light/60'
                  : 'border-line bg-canvas/40 hover:border-forest/50'
              }`}
            >
              <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Sun className="w-4.5 h-4.5" />
              </div>
              <div>
                <p className="text-sm font-bold text-ink">Light Mode</p>
                <p className="text-xs text-ink-muted">Clean daylight green theme</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`p-4 rounded-xl border text-left transition-all flex items-center gap-3 ${
                theme === 'dark'
                  ? 'border-forest bg-forest-light/60'
                  : 'border-line bg-canvas/40 hover:border-forest/50'
              }`}
            >
              <div className="w-9 h-9 rounded-lg bg-forest text-white flex items-center justify-center shrink-0">
                <Moon className="w-4.5 h-4.5" />
              </div>
              <div>
                <p className="text-sm font-bold text-ink">Dark Mode</p>
                <p className="text-xs text-ink-muted">Low-glare forest slate theme</p>
              </div>
            </button>
          </div>
        </Card>

        <Card title="Project Progress Methodology" subtitle="Configurable until organisation confirms official formula">
          {feedback && (
            <p className="mb-3 text-xs font-medium text-forest bg-forest-light p-2.5 rounded-lg">
              {feedback}
            </p>
          )}
          <div className="space-y-2.5">
            {METHODS.map((m) => {
              const active = settings?.progressMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={saving || user?.role !== ROLES.TEAM}
                  onClick={() => handleMethodChange(m.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    active ? 'border-forest bg-forest-light/50' : 'border-line bg-canvas/40'
                  } ${user?.role !== ROLES.TEAM ? 'opacity-80 cursor-default' : 'hover:border-forest'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-forest" />
                      {m.label}
                    </span>
                    {active && <Badge variant="forest">Active</Badge>}
                  </div>
                  <p className="text-[11px] text-ink-muted mt-1">{m.desc}</p>
                </button>
              );
            })}
            {user?.role !== ROLES.TEAM && (
              <p className="text-[11px] text-ink-muted flex items-center gap-1 pt-1">
                <AlertCircle className="w-3.5 h-3.5" /> Only nature:re Team users can change system calculation settings.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
