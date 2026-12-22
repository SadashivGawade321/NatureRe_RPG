import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Trees,
  Server,
  ShieldCheck,
  FolderKanban,
  Wallet,
  ClipboardCheck,
  Camera,
  WifiOff,
  Handshake,
  Users,
  BarChart3,
  Bell,
  History,
  Sparkles,
  FileSpreadsheet,
  CheckCircle2,
  Sun,
  Moon,
  Layers,
  BookOpen,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';

const SIX_SITES = [
  { city: 'Mumbai', name: 'The Nest – Malabar Hill', code: 'MUM-MH' },
  { city: 'Mumbai', name: 'The Nest – Mahalaxmi (CNLP)', code: 'MUM-MX' },
  { city: 'Mumbai', name: 'Ballard Estate', code: 'MUM-BE' },
  { city: 'Mumbai', name: 'Sewri Fort Foothills', code: 'MUM-SF' },
  { city: 'Pune', name: 'The Nest – Viman Nagar (Udaan)', code: 'PUN-VN' },
  { city: 'Pune', name: 'Bund Garden and Fitzgerald Bridge', code: 'PUN-BG' },
];

const ROLES_GUIDE = [
  {
    role: '1. Top Management',
    email: 'director@naturere-demo.org',
    password: 'Demo@123',
    access: 'View Only across all 6 sites',
    variant: 'neutral',
    points: [
      'Sees executive KPIs (Total Sites, Active Projects, Tasks, Overdue, Awaiting Review, Annual Budget, Spent, Utilisation %).',
      'Explores 6 dynamic charts and filters by City, Site, Project, Financial Year, Funding Route, and Date Range.',
      'Reviews site dossiers, financial alerts, plant-loss alerts, and immutable Activity History.',
      'Blocked by backend (HTTP 403) from editing operational tasks, budgets, or staff settings.',
    ],
  },
  {
    role: '2. nature:re Team (Operations Lead)',
    email: 'team@naturere-demo.org',
    password: 'Demo@123',
    access: 'Full operational management across all 6 sites',
    variant: 'forest',
    points: [
      'Creates & edits Projects, Milestones, and 16-column Tasks; approves or requests corrections on tasks.',
      'Uploads any existing Excel workbook (.xlsx/.xls/.csv) directly to a chosen Site or Project with smart column mapping.',
      'Reviews incoming Field Operations submissions (Approve, Reject, or Request Correction) and approves site photos.',
      'Manages 33-column FY 26–27 Budgets, Partner-Site Mappings, and creates multiple Ground Staff / Partner logins in Team & Staff.',
    ],
  },
  {
    role: '3. Site Staff (Ground Field Operations)',
    email: 'staff.malabar@naturere-demo.org',
    password: 'Demo@123',
    access: 'Assigned site(s) only + Offline PWA',
    variant: 'success',
    points: [
      'Mobile-first workspace showing only their assigned Green Corridor site(s) and assigned tasks.',
      'Submits Work Completion, Plant Loss, Maintenance, and Site Issue reports with live Camera / Photo selection, timestamp, and optional GPS.',
      'Works offline using IndexedDB queues (Saved Locally, Pending Sync, Synced, Failed) with automatic retry & duplicate prevention.',
      'Blocked by backend (HTTP 403) from accessing unassigned sites, management budgets, partner admin, or audit logs.',
    ],
  },
  {
    role: '4. Partners & Donors',
    email: 'partner.a@donor-demo.org  |  partner.b@donor-demo.org',
    password: 'Demo@123',
    access: 'View Only — Backend-Isolated Funded Sites',
    variant: 'info',
    points: [
      'Many-to-many Partner–Site mapping enforced on every backend API request (Partner A sees Sites 1 & 2; Partner B sees Site 1 only).',
      'If Partner B tries to open Site 2 via URL or API, the server blocks it with HTTP 403 Forbidden.',
      'Sees only team-approved Field Reports and team-approved Photographs alongside permitted site progress and budgets.',
      'Can export permitted site reports to CSV without seeing other partners’ sites.',
    ],
  },
];

const MODULE_DETAILS = [
  {
    icon: BarChart3,
    title: 'Management Overview & Analytics',
    how: 'Aggregates live metrics dynamically from stored tasks, field reports, and budget lines—zero hardcoded KPI numbers. Supports City, Site, Project, FY, Funding Route, and Date Range filters, plus configurable progress methodology in Settings.',
  },
  {
    icon: FolderKanban,
    title: 'Project Tracking (16-Column Parity)',
    how: 'Preserves all 16 source columns (Task List Name, Milestone, Task Name, Parent Task Name, Task, Start/Due Dates, Priority, Status, Owner, Reviewer, Work Hours, % Complete, Tags, Predecessor, Project). Provides Table, Kanban, Milestones, and Calendar views, DFS circular parent/predecessor validation, overdue detection, and Reviewer sign-off.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Smart Excel Upload & Site/Project Merge',
    how: 'Built with SheetJS (xlsx). Reads both official templates (16-col Project & 33-col Budget, ignoring ReadMe and TOTAL rows) AND any custom Excel file via automatic header alias matching, Target Site / Target Project selection, and Append-only or Update-matches merging.',
  },
  {
    icon: Trees,
    title: 'Six-Site Directory & 10-Tab Dossier',
    how: 'Central directory for all 6 Mumbai & Pune sites with botanical imagery and configurable site stage/coordinates. Opening a site displays 10 dedicated tabs: Overview, Projects, Tasks, Budget, Field Reports, Plant Losses, Maintenance, Site Issues, Photographs, and Activity History.',
  },
  {
    icon: ClipboardCheck,
    title: 'Field Operations, Camera & Offline Sync',
    how: 'Mobile-first forms for Work Updates, Plant Losses, Maintenance, and Site Issues. Captures photos with automatic timestamp and optional GPS (honestly marking GPS unavailable if denied). Saves offline in IndexedDB with unique clientRecordId idempotency, retry, and 409 conflict detection.',
  },
  {
    icon: Wallet,
    title: 'Budget Management (33-Column FY 26–27)',
    how: 'Models the April–March financial year, preserving the combined Apr+May period and separating Direct execution (full monthly Plan vs Actual calendar) from Through Partnership lines (no monthly calendar forced). Auto-calculates On Calendar, Not on Calendar, Spent So Far, Remaining, and Utilisation %.',
  },
  {
    icon: Handshake,
    title: 'Partner & Donor Access Isolation',
    how: 'Administrators create/edit partners and map multiple sites per partner (or multiple partners per site). Every backend site, task, report, photo, and budget query filters against active PartnerSiteMappings.',
  },
  {
    icon: Users,
    title: 'Team & Staff Access Provisioning',
    how: 'nature:re Team can create single or multiple Ground Staff accounts across different sites in one batch, auto-generate Email IDs & temporary passwords (hashed with bcryptjs), reset passwords, toggle active status, and send credentials via pre-filled email drafts.',
  },
  {
    icon: Sparkles,
    title: '12 Reports, CSV Export & AI Insights',
    how: 'Generates 12 role-filtered reports with CSV download and Print view. Includes automated data-quality & budget-variance diagnostics, recurring-issue detection, and reviewable site summary drafts (transparently labelled as rule-based local drafts unless an external LLM key is configured).',
  },
  {
    icon: Bell,
    title: 'Notifications & Immutable Audit History',
    how: 'Role-aware alerts for overdue tasks, pending reviews, plant losses, correction requests, and budget overruns. Every create, update, delete, review, import, login, and permission change records who made it and when in Activity History.',
  },
];

export default function ProjectGuidePage() {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const [showSummary, setShowSummary] = useState(false);

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line text-xs font-semibold text-ink hover:border-forest hover:bg-canvas shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-forest" />
              Back
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <img src="/icon.svg" alt="Nature:re Urban" className="w-8 h-8 rounded-lg shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink truncate">
                  Nature:re Urban — Project Working Guide
                </p>
                <p className="text-[11px] text-ink-muted truncate">
                  RPG Foundation · Temporary Demo Architecture &amp; Walkthrough
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-line text-ink-muted hover:text-ink hover:bg-canvas"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="px-3.5 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-dark"
            >
              Open Portal
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Hero Callout */}
        <section className="rounded-2xl bg-forest text-white p-6 sm:p-8 shadow-md relative overflow-hidden">
          <div className="relative z-10 max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-emerald-100 text-xs font-semibold">
              <BookOpen className="w-3.5 h-3.5" />
              Temporary Demo Guide — How Everything Works
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Nature:re Urban — One Platform. Complete Project Visibility.
            </h1>
            <p className="text-sm text-emerald-100 leading-relaxed">
              This is a demonstration platform built for RPG Foundation’s urban green corridor
              programme. Read below to understand the project’s purpose, server requirements,
              role-based logins, offline capabilities, Excel integration, and how every module works
              together.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {[
                { label: '1. Project Motive', id: 'sec-motive' },
                { label: '2. Server & Tech Stack', id: 'sec-server' },
                { label: '3. Logins & Roles', id: 'sec-logins' },
                { label: '4. All Functions', id: 'sec-modules' },
                { label: '5. Executive Summary', id: 'sec-summary' },
              ].map((nav) => (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => scrollTo(nav.id)}
                  className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold transition-colors"
                >
                  {nav.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Section 1: Project Motive & Six Sites */}
        <section id="sec-motive" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card
            title="1. Project Motive & Core Problem Solved"
            subtitle="Why Nature:re Urban replaces disconnected spreadsheets"
            className="lg:col-span-7"
          >
            <div className="space-y-3 text-sm text-ink-muted leading-relaxed">
              <p>
                <strong className="text-ink">The Challenge Today:</strong> Urban green corridor tasks
                and FY 2026–27 budgets live in separate Excel workbooks. Ground-level work—such as
                maintenance, sapling mortality (plant losses), site hazards, and timestamped site
                photographs—is not systematically captured, while manual spreadsheets introduce data
                gaps and conflicting totals across stakeholders.
              </p>
              <p>
                <strong className="text-ink">The Solution:</strong> One centralized, offline-ready
                platform where ground staff report from the field, the <strong>nature:re Team</strong>{' '}
                validates and manages schedules/budgets/imports, <strong>Top Management</strong>{' '}
                monitors real-time progress across all six sites, and <strong>Partners &amp; Donors</strong>{' '}
                view only the specific sites they fund.
              </p>
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>Prototype Data Rule:</strong> All names, budgets, task dates, and credentials
                in this demo are fictional sample data. Real staff details, confidential figures, and
                actual site GPS coordinates are never fabricated.
              </div>
            </div>
          </Card>

          <Card
            title="Six Green Corridor Sites Covered"
            subtitle="Mumbai (4 sites) & Pune (2 sites)"
            className="lg:col-span-5"
          >
            <div className="space-y-2">
              {SIX_SITES.map((s) => (
                <div
                  key={s.code}
                  className="p-2.5 rounded-lg bg-canvas border border-line flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-ink">{s.name}</p>
                    <p className="text-[11px] text-ink-muted">{s.city}</p>
                  </div>
                  <Badge variant="forest">{s.code}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </section>

        {/* Section 2: Server & Technical Requirements */}
        <section id="sec-server">
          <Card
            title="2. Server Requirements, Architecture & Data Layer"
            subtitle="How the frontend, backend API, offline storage, and database work together"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-canvas border border-line space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-forest">
                  <Server className="w-4 h-4" /> Backend Runtime &amp; API
                </div>
                <p className="text-ink-muted leading-relaxed">
                  <strong>Node.js (v24+) &amp; Express.js</strong> running on port{' '}
                  <code>5000</code>. Serves REST endpoints (<code>/api/*</code>), enforces JWT
                  authentication, role permissions, partner-site isolation, and also serves the
                  built frontend SPA.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-canvas border border-line space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-forest">
                  <Layers className="w-4 h-4" /> Frontend PWA Stack
                </div>
                <p className="text-ink-muted leading-relaxed">
                  <strong>React 18, Vite, Tailwind CSS, Recharts, Lucide Icons, SheetJS (xlsx)</strong>.
                  Includes Light/Dark theme persistence, responsive mobile bottom navigation, and
                  Service Worker (<code>sw.js</code>) shell caching.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-canvas border border-line space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-forest">
                  <WifiOff className="w-4 h-4" /> Offline Storage (IndexedDB)
                </div>
                <p className="text-ink-muted leading-relaxed">
                  Browser <strong>IndexedDB</strong> (<code>naturere-urban-offline</code>) stores
                  cached site snapshots, offline field reports, and photos with{' '}
                  <code>clientRecordId</code> idempotency, retry, and <code>409</code> conflict checks.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-canvas border border-line space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-forest">
                  <ShieldCheck className="w-4 h-4" /> Database &amp; Security
                </div>
                <p className="text-ink-muted leading-relaxed">
                  Local JSON persistence (<code>server/data/store.json</code>) for instant zero-setup
                  demo, paired with Mongoose schemas (<code>server/models/schemas.js</code>) ready
                  for MongoDB (<code>MONGODB_URI</code>). Passwords hashed via <code>bcryptjs</code>.
                </p>
              </div>
            </div>
          </Card>
        </section>

        {/* Section 3: How Each Login & Role Works */}
        <section id="sec-logins" className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-ink">
              3. How Each Login &amp; User Role Works
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Every API request checks the signed JWT token and validates permissions on the backend
              before returning any site, task, photo, or budget record.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROLES_GUIDE.map((item) => (
              <Card key={item.role}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-ink">{item.role}</h3>
                  <Badge variant={item.variant}>{item.access}</Badge>
                </div>
                <div className="p-2.5 rounded-lg bg-canvas border border-line text-[11px] font-mono mb-3">
                  <div>Email: {item.email}</div>
                  <div>Password: {item.password}</div>
                </div>
                <ul className="space-y-1.5 text-xs text-ink-muted list-disc pl-4">
                  {item.points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </section>

        {/* Section 4: How Each Function & Module Works */}
        <section id="sec-modules" className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-ink">
              4. Complete Module Functionality &amp; Working Flow
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Detailed explanation of what every button, form, import, and dashboard module does.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MODULE_DETAILS.map((mod) => {
              const Icon = mod.icon;
              return (
                <Card key={mod.title}>
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-forest-light text-forest flex items-center justify-center shrink-0">
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-ink">{mod.title}</h3>
                      <p className="text-xs text-ink-muted mt-1 leading-relaxed">{mod.how}</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Section 5: Summary Button & Executive Summary Reveal */}
        <section id="sec-summary" className="pt-2 pb-8">
          <Card className="border-forest/30">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-ink">
                  5. Project Executive Summary
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Click the Summary button to view the core meaning, structural importance, and
                  end-to-end functionality of Nature:re Urban in one view.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSummary((s) => !s)}
                className="px-5 py-2.5 rounded-lg bg-forest hover:bg-forest-dark text-white text-xs font-bold inline-flex items-center gap-2 shrink-0 transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                {showSummary ? 'Hide Project Summary' : 'View Project Summary'}
              </button>
            </div>

            {showSummary && (
              <div className="mt-5 pt-5 border-t border-line space-y-5 text-xs">
                <div className="p-4 rounded-xl bg-forest-light border border-forest/20">
                  <p className="font-bold text-forest uppercase tracking-wider text-[11px]">
                    What This Project Means
                  </p>
                  <p className="text-sm font-semibold text-ink mt-1 leading-relaxed">
                    Nature:re Urban transforms fragmented ecological restoration spreadsheets into a
                    single, role-secured, offline-capable operational platform—giving field teams a
                    reliable mobile tool, operations teams full Excel/budget control, partners
                    verified transparency on their funded sites, and leadership complete visibility
                    across all six Mumbai &amp; Pune green corridors.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-canvas border border-line space-y-2">
                    <p className="font-bold text-ink flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-leaf" /> Core Structural Pillars
                    </p>
                    <ul className="space-y-1 text-ink-muted list-disc pl-4">
                      <li>Single source of truth across 6 Mumbai &amp; Pune sites</li>
                      <li>16-column Project &amp; 33-column Budget Excel parity</li>
                      <li>Offline-first IndexedDB capture + photo metadata</li>
                      <li>Backend-enforced Partner &amp; Ground Staff isolation</li>
                      <li>Immutable Activity History &amp; 12 exportable reports</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-canvas border border-line space-y-2">
                    <p className="font-bold text-ink flex items-center gap-1.5">
                      <History className="w-4 h-4 text-forest" /> End-to-End Operational Flow
                    </p>
                    <ol className="space-y-1 text-ink-muted list-decimal pl-4">
                      <li>Team imports Excel schedules/budgets &amp; assigns Ground Staff</li>
                      <li>Ground Staff captures work, plant losses, maintenance &amp; photos offline</li>
                      <li>App syncs safely when connectivity returns (no duplicates)</li>
                      <li>nature:re Team reviews, approves, or requests corrections</li>
                      <li>Management &amp; Partners view verified dashboards &amp; export reports</li>
                    </ol>
                  </div>

                  <div className="p-4 rounded-xl bg-canvas border border-line space-y-2">
                    <p className="font-bold text-ink flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-forest" /> Key Capabilities Active
                    </p>
                    <ul className="space-y-1 text-ink-muted list-disc pl-4">
                      <li>4 distinct role dashboards + 10-tab site dossiers</li>
                      <li>Multi-staff credential generation &amp; email onboarding</li>
                      <li>Smart Excel merge into specific sites/projects</li>
                      <li>Responsive mobile UI + Light &amp; Dark Mode</li>
                      <li>Transparent AI-assisted data validation &amp; draft summaries</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </section>
      </main>
    </div>
  );
}
