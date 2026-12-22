import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  ShieldCheck,
  Trees,
  AlertTriangle,
  ArrowRight,
  Sprout,
  Camera,
  BarChart3,
  MapPin,
  WifiOff,
  CheckCircle2,
  Leaf,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { apiFetch } from '../../services/api';
import Badge from '../../components/common/Badge';

const LANDING_SITES = [
  {
    name: 'The Nest – Malabar Hill',
    city: 'Mumbai',
    focus: 'Coastal native woodland & understory care',
    image: '/images/woodland-canopy.jpg',
  },
  {
    name: 'The Nest – Mahalaxmi (CNLP)',
    city: 'Mumbai',
    focus: 'Native sapling nursery & urban corridor node',
    image: '/images/nursery-saplings.jpg',
  },
  {
    name: 'Ballard Estate',
    city: 'Mumbai',
    focus: 'Heritage precinct shaded avenue & planters',
    image: '/images/streetscape-trees.jpg',
  },
  {
    name: 'Sewri Fort Foothills',
    city: 'Mumbai',
    focus: 'Slope trenching, mulching & buffer plantation',
    image: '/images/field-care-mulch.jpg',
  },
  {
    name: 'The Nest – Viman Nagar (Udaan)',
    city: 'Pune',
    focus: 'Community biodiversity park & student walks',
    image: '/images/woodland-canopy.jpg',
  },
  {
    name: 'Bund Garden and Fitzgerald Bridge',
    city: 'Pune',
    focus: 'Riparian riverfront native restoration belt',
    image: '/images/riparian-corridor.jpg',
  },
];

export default function LoginPage() {
  const { login, user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [apiStatus, setApiStatus] = useState('connecting'); // connecting | ready | offline

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const fetchDemoAccounts = React.useCallback(async () => {
    try {
      const res = await apiFetch('/auth/demo-accounts');
      setDemoAccounts(res.accounts || []);
      setApiStatus('ready');
      return true;
    } catch {
      setApiStatus('offline');
      return false;
    }
  }, []);

  useEffect(() => {
    let active = true;
    let timer = null;

    const loadWithRetry = async () => {
      const ok = await fetchDemoAccounts();
      if (!ok && active) {
        timer = setTimeout(loadWithRetry, 2000);
      }
    };

    loadWithRetry();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [fetchDemoAccounts]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoFill = async (accountEmail) => {
    setError('');
    setEmail(accountEmail);
    setPassword('Demo@123');
    setSubmitting(true);
    try {
      await login(accountEmail, 'Demo@123');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Demo sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Top Brand Header (Aaharmitra-inspired clarity) */}
      <header className="bg-surface border-b border-line sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/icon.svg" alt="Nature:re Urban" className="w-10 h-10 rounded-lg shadow-sm" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold text-forest tracking-tight">Nature:re Urban</span>
                <span className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-forest-light text-forest border border-forest/20">
                  RPG Foundation Initiative
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-ink-muted truncate max-w-[200px] sm:max-w-none">
                Green Corridor Management, Field Monitoring &amp; Budget Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-line text-ink-muted hover:text-ink hover:bg-canvas transition-colors"
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('corridor-sites')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink hover:bg-canvas"
            >
              <Trees className="w-3.5 h-3.5 text-forest" />
              Six Sites
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('login-portal')}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-dark transition-colors whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              Portal Login
            </button>
          </div>
        </div>

        {/* Forest Green Navigation Strip */}
        <div className="bg-forest text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-11 flex items-center justify-between text-xs">
            <nav className="flex items-center gap-5 overflow-x-auto">
              <button type="button" onClick={() => scrollToSection('hero-section')} className="font-semibold text-white hover:text-emerald-200 whitespace-nowrap">
                Programme Home
              </button>
              <button type="button" onClick={() => scrollToSection('corridor-sites')} className="text-emerald-100 hover:text-white whitespace-nowrap">
                Green Corridors (6 Sites)
              </button>
              <button type="button" onClick={() => scrollToSection('platform-capabilities')} className="text-emerald-100 hover:text-white whitespace-nowrap">
                Field &amp; Offline Ops
              </button>
              <button type="button" onClick={() => scrollToSection('login-portal')} className="text-emerald-100 hover:text-white whitespace-nowrap">
                Role Sign In
              </button>
            </nav>
            <span className="hidden md:inline text-emerald-100 font-medium">
              One Platform. Complete Project Visibility.
            </span>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section id="hero-section" className="bg-surface border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest-light text-forest text-xs font-semibold border border-forest/20">
              <Leaf className="w-3.5 h-3.5" />
              RPG Foundation · Urban Ecological Restoration
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-ink leading-[1.15] tracking-tight">
              Connecting Urban Green Spaces Into{' '}
              <span className="text-forest">Living Corridors</span>
            </h1>

            <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-xl">
              Nature:re Urban unifies project milestones, FY 2026–27 budgets, offline field
              reporting, plant-loss tracking, and verified partner visibility across six sites in
              Mumbai and Pune.
            </p>

            {/* Three Pillars (mirrors Aaharmitra icon row) */}
            <div className="grid grid-cols-3 gap-4 pt-1">
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-full bg-forest-light text-forest flex items-center justify-center shrink-0">
                  <Sprout className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">Restore</p>
                  <p className="text-[11px] text-ink-muted">Native flora &amp; canopy care</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-full bg-forest-light text-forest flex items-center justify-center shrink-0">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">Verify</p>
                  <p className="text-[11px] text-ink-muted">Offline photos &amp; timestamps</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-full bg-forest-light text-forest flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">Govern</p>
                  <p className="text-[11px] text-ink-muted">Budgets &amp; partner access</p>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Internal Programme Portal — Authorised management, nature:re team, site staff, and
              funding partners sign in below. Displaying fictional sample data for local demo.
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('login-portal')}
                className="px-5 py-3 rounded-lg bg-forest hover:bg-forest-dark text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors"
              >
                <span>Sign In to Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('corridor-sites')}
                className="px-5 py-3 rounded-lg border border-forest/30 text-forest hover:bg-forest-light/60 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Trees className="w-4 h-4" />
                <span>Explore Six Sites</span>
              </button>
            </div>
          </div>

          {/* Right Botanical Visual Showcase + Floating Mission Card */}
          <div className="lg:col-span-6 space-y-3">
            <div className="relative rounded-2xl overflow-hidden border border-line shadow-md">
              <img
                src="/images/woodland-canopy.jpg"
                alt="Restored urban native woodland canopy"
                className="w-full h-72 sm:h-80 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 bg-surface/95 backdrop-blur-sm border border-line rounded-xl p-4 shadow-lg">
                <p className="text-xs font-bold text-forest uppercase tracking-wider">
                  RPG Foundation · Nature:re Urban
                </p>
                <p className="text-sm font-bold text-ink mt-1">
                  Healthy Cities. Thriving Native Biodiversity.
                </p>
                <p className="text-xs text-ink-muted mt-1 italic">
                  &ldquo;Every sapling, maintenance visit, and rupee tracked in one source of truth.&rdquo;
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {[
                { src: '/images/nursery-saplings.jpg', label: 'Native Nursery' },
                { src: '/images/field-care-mulch.jpg', label: 'Mulch & Drip' },
                { src: '/images/streetscape-trees.jpg', label: 'Avenue Canopy' },
                { src: '/images/riparian-corridor.jpg', label: 'Riparian Belt' },
              ].map((img) => (
                <div key={img.label} className="rounded-lg overflow-hidden border border-line bg-surface">
                  <img src={img.src} alt={img.label} className="w-full h-16 object-cover" />
                  <p className="text-[10px] font-semibold text-ink text-center py-1 truncate px-1">
                    {img.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Six Green Corridor Sites Visual Gallery */}
      <section id="corridor-sites" className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <Badge variant="forest">Mumbai &amp; Pune Programme Scope</Badge>
            <h2 className="text-xl font-bold text-ink mt-2">Six Urban Green Corridor Sites</h2>
          </div>
          <p className="text-xs text-ink-muted">
            Representative restoration photography — site coordinates remain configurable inside
            the portal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {LANDING_SITES.map((s) => (
            <div
              key={s.name}
              className="bg-surface border border-line rounded-xl overflow-hidden shadow-sm hover:border-forest/40 transition-colors"
            >
              <div className="relative h-40">
                <img src={s.image} alt={s.name} className="w-full h-full object-cover" />
                <div className="absolute top-3 left-3">
                  <Badge variant="forest">
                    <MapPin className="w-3 h-3" />
                    {s.city}
                  </Badge>
                </div>
              </div>
              <div className="p-4">
                <h3 className="text-sm font-bold text-ink">{s.name}</h3>
                <p className="text-xs text-ink-muted mt-1">{s.focus}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Platform Capabilities Strip */}
      <section id="platform-capabilities" className="bg-surface border-y border-line py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-4 rounded-xl bg-canvas border border-line flex items-start gap-3">
            <WifiOff className="w-5 h-5 text-forest shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-ink">Offline-First Field PWA</h3>
              <p className="text-xs text-ink-muted mt-1">
                Field staff record work completions, plant losses, maintenance, issues, and camera
                photos offline in IndexedDB with automatic conflict-safe sync.
              </p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-canvas border border-line flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-forest shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-ink">Backend Partner Isolation</h3>
              <p className="text-xs text-ink-muted mt-1">
                Many-to-many Partner–Site mappings enforced on every API query so each donor sees
                only their assigned funded sites and approved media.
              </p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-canvas border border-line flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-forest shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-ink">Excel Parity &amp; Audit Trail</h3>
              <p className="text-xs text-ink-muted mt-1">
                Preserves 16-column project sheets and 33-column FY 26–27 budget workbooks
                (including combined Apr+May) with full change history.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Login Portal Section */}
      <section
        id="login-portal"
        className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-5 bg-surface border border-line rounded-xl p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-ink">Sign In to Nature:re Urban</h2>
            <p className="text-xs text-ink-muted mt-1">
              Use your assigned credentials or select a demonstration role on the right.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-ink mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@naturere-demo.org"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-canvas border border-line rounded-lg focus:outline-none focus:border-forest"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-ink mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-canvas border border-line rounded-lg focus:outline-none focus:border-forest"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-forest hover:bg-forest-dark text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 p-3 rounded-lg bg-canvas border border-line text-xs text-ink-muted">
            Demo password for all fictional accounts: <code className="font-mono text-forest">Demo@123</code>
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface border border-line rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2.5 mb-2">
            <ShieldCheck className="w-5 h-5 text-forest" />
            <h3 className="text-base font-bold text-ink">One-Click Role Demonstration Accounts</h3>
          </div>
          <p className="text-xs text-ink-muted mb-4">
            Test role-specific dashboards, offline field workflows, and backend-enforced partner
            site boundaries across all four user roles.
          </p>

          {demoAccounts.length === 0 ? (
            <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
              <span>
                {apiStatus === 'connecting'
                  ? 'Connecting to local API server on port 5000...'
                  : 'Waiting for local API server on port 5000 (auto-retrying every 2s).'}
              </span>
              <button
                type="button"
                onClick={fetchDemoAccounts}
                className="px-3 py-1 rounded bg-amber-700 text-white font-semibold hover:bg-amber-800"
              >
                Retry Now
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoFill(acc.email)}
                  className="text-left p-3.5 rounded-lg border border-line hover:border-forest hover:bg-forest-light/40 transition-all group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="forest">{acc.roleLabel}</Badge>
                    <span className="text-[11px] font-medium text-ink-muted">
                      {acc.permittedSiteIds.length} site(s)
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-ink mt-2 group-hover:text-forest">
                    {acc.name}
                  </p>
                  <p className="text-xs text-ink-muted truncate">{acc.title}</p>
                  <p className="text-[11px] font-mono text-ink-muted mt-1.5 truncate">
                    {acc.email}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="bg-forest text-emerald-100 py-5 px-4 sm:px-6 text-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>RPG Foundation — Nature:re Urban Green Corridor Platform (Local Prototype)</span>
          <span>Fictional demonstration data only · No live systems modified</span>
        </div>
      </footer>
    </div>
  );
}
