# 🌿 Nature:re Urban — Green Corridor Management Platform

**RPG Foundation Initiative · One Platform. Complete Project Visibility.**

![React](https://img.shields.io/badge/React-18.3-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-7.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-4.21-174D3A?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB_Ready-Mongoose_8-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT_%2B_bcryptjs-29965B?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![SheetJS](https://img.shields.io/badge/Excel-SheetJS_XLSX-217346?style=for-the-badge&logo=microsoftexcel&logoColor=white)
![PWA](https://img.shields.io/badge/Offline-PWA_%2B_IndexedDB-174D3A?style=for-the-badge&logo=pwa&logoColor=white)

Nature:re Urban is a full-stack, offline-first Green Corridor Project Management, Site Monitoring, Field Operations, and Budget Management platform covering six urban restoration sites across Mumbai and Pune.

---

## Table of Contents
1. [Problem Statement & Project Motive](#1-problem-statement--project-motive)
2. [Tech Stack & Design Color Palette](#2-tech-stack--design-color-palette)
3. [Six Green Corridor Sites](#3-six-green-corridor-sites)
4. [System Architecture](#4-system-architecture)
5. [Roles, Permissions & Backend Restrictions](#5-roles-permissions--backend-restrictions)
6. [Core Workflow Diagrams](#6-core-workflow-diagrams)
7. [How Every Module Works](#7-how-every-module-works)
8. [Project Structure](#8-project-structure)
9. [Local Setup & Demo Accounts](#9-local-setup--demo-accounts)
10. [Prototype Rules & Production Hardening Checklist](#10-prototype-rules--production-hardening-checklist)

---

## 1. Problem Statement & Project Motive

Before this platform, project tracking and budgets were maintained across disconnected Excel spreadsheets:
- **Invisible Ground Work:** Daily maintenance, plant mortality/losses, site hazards, and timestamped site photographs were not systematically recorded.
- **Data-Quality Gaps:** Blank dates/`% Complete` fields, numbers typed as text, and inconsistent figures across files caused different teams to see different pictures.
- **Weak Field Connectivity:** Ground staff lacked an offline-capable mobile workflow to capture updates and photos in low-signal parks.
- **Partner Access Risk:** Funding partners needed visibility into only the sites they fund without exposing other partners' sites or unapproved drafts.

**Nature:re Urban** unifies planning, field capture, photo verification, partner isolation, FY 2026–27 budgeting, and reporting into one auditable system.

---

## 2. Tech Stack & Design Color Palette

### Technology Stack

| Layer | Technology | Purpose in Nature:re Urban |
|---|---|---|
| **Frontend UI** | ![React](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB) ![JavaScript](https://img.shields.io/badge/JavaScript_ES2023-323330?style=flat-square&logo=javascript&logoColor=F7DF1E) | Modular component architecture across role dashboards, site dossiers, and field forms |
| **Build & Routing** | ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) ![React Router](https://img.shields.io/badge/React_Router_v6-CA4245?style=flat-square&logo=reactrouter&logoColor=white) | Fast bundling, `/api` proxy in dev, and role-protected SPA routing |
| **Styling & Icons** | ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) ![Lucide](https://img.shields.io/badge/Lucide_Icons-29965B?style=flat-square) | Custom Light & Dark theme CSS tokens, responsive mobile bottom navigation |
| **Charts & Analytics** | ![Recharts](https://img.shields.io/badge/Recharts_2-174D3A?style=flat-square) | Interactive monthly Plan vs Actual, site utilisation, and task distribution charts |
| **Excel Integration** | ![SheetJS](https://img.shields.io/badge/SheetJS_XLSX-217346?style=flat-square&logo=microsoftexcel&logoColor=white) | Client-side parsing, flexible column mapping, and validation of 16-col & 33-col workbooks |
| **Offline & PWA** | ![PWA](https://img.shields.io/badge/Service_Worker_%2B_IndexedDB-174D3A?style=flat-square&logo=pwa&logoColor=white) | Shell caching (`sw.js`), local photo/report queue (`naturere-urban-offline`), and sync retry |
| **Backend Server** | ![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white) ![Express](https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express&logoColor=white) | REST API (`/api/*`), static SPA host, RBAC & partner-site isolation middleware |
| **Auth & Security** | ![JWT](https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white) ![bcrypt](https://img.shields.io/badge/bcryptjs-174D3A?style=flat-square) | Signed stateless session tokens and salted password hashing |
| **Data & Schemas** | ![JSON](https://img.shields.io/badge/Local_JSON_Store-29965B?style=flat-square&logo=json&logoColor=white) ![MongoDB](https://img.shields.io/badge/MongoDB_%2B_Mongoose_8-47A248?style=flat-square&logo=mongodb&logoColor=white) | Instant local JSON persistence (`store.json`) with Mongoose schemas ready for MongoDB |

### Brand & Theme Color Palette (Light & Dark Mode)

![Primary Forest Green](https://img.shields.io/badge/Primary_Forest-%23174D3A-174D3A?style=for-the-badge)
![Secondary Leaf Green](https://img.shields.io/badge/Secondary_Leaf-%2329965B-29965B?style=for-the-badge)
![Light Canvas](https://img.shields.io/badge/Light_Canvas-%23F6F7F3-F6F7F3?style=for-the-badge)
![Dark Canvas](https://img.shields.io/badge/Dark_Canvas-%230B120F-0B120F?style=for-the-badge)
![Dark Accent Mint](https://img.shields.io/badge/Dark_Mint_Accent-%2363DCA0-63DCA0?style=for-the-badge)
![Warning Amber](https://img.shields.io/badge/Warning_Amber-%23D97706-D97706?style=for-the-badge)
![Alert Red](https://img.shields.io/badge/Alert_Red-%23DC2626-DC2626?style=for-the-badge)

---

## 3. Six Green Corridor Sites

| Code | Site Name | City | Configurable Coordinates |
|---|---|---|---|
| `MUM-MH` | The Nest – Malabar Hill | Mumbai | Configured in Site Dossier |
| `MUM-MX` | The Nest – Mahalaxmi (CNLP) | Mumbai | Configured in Site Dossier |
| `MUM-BE` | Ballard Estate | Mumbai | Configured in Site Dossier |
| `MUM-SF` | Sewri Fort Foothills | Mumbai | Configured in Site Dossier |
| `PUN-VN` | The Nest – Viman Nagar (Udaan) | Pune | Configured in Site Dossier |
| `PUN-BG` | Bund Garden and Fitzgerald Bridge | Pune | Configured in Site Dossier |

---

## 4. System Architecture

```mermaid
flowchart TB
    subgraph Client["React 18 + Vite + Tailwind PWA (client/)"]
        UI["Role Dashboards, Sites, Projects, Budgets, Field Ops, Team & Reports"]
        Theme["ThemeContext (Light / Dark) & NatureIntroLoader"]
        SheetJS["SheetJS Excel Parser & Column Mapper"]
        IDB["IndexedDB (naturere-urban-offline): Cache & Sync Queue"]
        SW["Service Worker (sw.js) Shell Cache"]
    end

    subgraph Server["Node.js + Express REST API (server/)"]
        Auth["JWT Auth + RBAC + Site Isolation Middleware"]
        Routes["API Routes (/auth, /dashboard, /sites, /pm, /field, /budgets, /partners, /users, /notifications, /reports, /ai)"]
        Calc["Domain Engine: Budget Math, Overdue Checks, Cycle Validation, AI Diagnostics"]
        Audit["Immutable Activity Log Service"]
    end

    subgraph Storage["Persistence Layer"]
        JSON["Local Store (server/data/store.json)"]
        Mongo["MongoDB Ready Schemas (server/models/schemas.js)"]
    end

    UI --> Auth
    SheetJS --> Routes
    UI --> IDB
    IDB -- "Auto Sync & Retry (clientRecordId)" --> Routes
    Auth --> Routes
    Routes --> Calc
    Routes --> Audit
    Routes --> JSON
    JSON -. "Switch via MONGODB_URI" .-> Mongo
```

---

## 5. Roles, Permissions & Backend Restrictions

All access rules are enforced on the **backend Express middleware and query layer** (`server/middleware/auth.js`, `server/services/accessService.js`)—never by hiding UI buttons alone.

| Capability / Restriction | Top Management | nature:re Team | Site Staff | Partners & Donors |
|---|---|---|---|---|
| **Site Visibility** | All 6 sites (View Only) | All 6 sites | Assigned site(s) only | Mapped funded site(s) only |
| **Create/Edit Projects & Tasks** | Blocked (`403`) | Allowed | Status/review submit on assigned site | Blocked (`403`) |
| **Upload & Merge Excel Workbooks** | Blocked (`403`) | Allowed | Blocked (`403`) | Blocked (`403`) |
| **Field Reports & Photo Capture** | View all | Submit & Review/Approve | Submit & edit own drafts/submissions | View **Approved** reports & photos only |
| **Budgets (FY 2026–27)** | View all (Read Only) | Create, Edit & Import | **Blocked (`403` Hidden)** | Permitted site budgets only |
| **Partner–Site Mappings** | View mappings | Create, Edit, Assign/Remove | **Blocked (`403`)** | **Blocked (`403`)** |
| **Team & Staff Account Creation** | View directory only (`403` on edits) | Create single/batch staff, generate credentials & notify | **Blocked (`403`)** | **Blocked (`403`)** |
| **Reports & CSV Export** | All 12 reports | All 12 reports | Blocked (`403`) | Permitted site reports only |
| **Activity History (Audit Logs)** | View all | View all | **Blocked (`403`)** | **Blocked (`403`)** |

### Specific Enforcement Rules
- **Partner Isolation:** Partner A (`site-1`, `site-2`) and Partner B (`site-1` only) are filtered on every API query (`GET /api/sites`, `/api/dashboard`, `/api/budgets`, `/api/reports/*`). If Partner B requests `/api/sites/site-2` directly, the API returns **`HTTP 403 Forbidden`**.
- **Ground Staff Scope:** A newly created ground staff member assigned to *Ballard Estate* (`site-3`) can submit reports and view tasks only for `site-3`, and receives **`HTTP 403`** for any unassigned site or management budget route.
- **Top Management Read-Only Guard:** Management users have full visibility across all six sites, budgets, and audit logs, but any `POST`/`PATCH`/`DELETE` operational request returns **`HTTP 403`**.

---

## 6. Core Workflow Diagrams

### A. End-to-End Platform Workflow

```mermaid
flowchart LR
    A["1. Setup & Excel Import (nature:re Team)"] --> B["2. Assign Ground Staff & Partners"]
    B --> C["3. Field Entry & Photo Capture (Site Staff - Online or Offline)"]
    C --> D["4. IndexedDB Auto-Sync & Idempotency Check"]
    D --> E["5. Team Review Queue (Approve / Reject / Request Correction)"]
    E --> F["6. Live Dashboards, 12 Reports & Partner Portal"]
    A -. "Every change logged" .-> G["Immutable Activity History"]
    B -.-> G
    E -.-> G
```

### B. Offline Field Entry, Camera/GPS & Sync Sequence

```mermaid
sequenceDiagram
    actor Staff as Site Staff (Mobile PWA)
    participant IDB as IndexedDB (syncQueue)
    participant API as Express API (/api/field/reports)
    participant Team as nature:re Team

    Staff->>Staff: Capture Work / Plant Loss / Maintenance / Issue + Photo
    Staff->>Staff: Record automatic timestamp & request GPS (honest fallback if denied)
    alt Offline or Draft
        Staff->>IDB: Save with unique clientRecordId (Saved Locally / Pending Sync)
        Note over Staff,IDB: Staff can edit unsynced entries offline
    else Connectivity Restored / Online
        IDB->>API: POST /api/field/reports (with clientRecordId)
        alt Duplicate Retry
            API-->>IDB: 200 OK (duplicatePrevented: true)
        else Version Mismatch
            API-->>IDB: 409 Conflict (returns server & client versions)
        else New Record
            API-->>IDB: 201 Created + Upload Acknowledgement
        end
    end
    Team->>API: POST /api/field/reports/:id/review (Approved / Correction Required)
    Note over API,Team: Approved reports & photos become visible to mapped Partners
```

### C. Backend Partner & Site Access Control Flow

```mermaid
flowchart TD
    Req["Incoming API Request + Bearer JWT"] --> Verify{"Valid JWT & Active User?"}
    Verify -- No --> R401["401 Unauthorized"]
    Verify -- Yes --> Perm{"Role Has Endpoint Permission?"}
    Perm -- No --> R403A["403 Forbidden"]
    Perm -- Yes --> SiteReq{"Site-Scoped Request?"}
    SiteReq -- No --> Allow["Process & Return Role-Filtered Data"]
    SiteReq -- Yes --> Map["Resolve getPermittedSiteIds(user) from User or PartnerSiteMapping"]
    Map --> Check{"Requested siteId in Permitted Set?"}
    Check -- No --> R403B["403 Forbidden: Unauthorised Site"]
    Check -- Yes --> AllowPartner{"Is User Role PARTNER?"}
    AllowPartner -- Yes --> FilterApproved["Return Approved Reports & Approved Photos Only"]
    AllowPartner -- No --> Allow
```

---

## 7. How Every Module Works

### 1. Landing Experience, Animated Loader & Theme
- **Animated Entrance Loader (`NatureIntroLoader.jsx`):** Plays on initial website open / browser reload per device, bringing native flora and fauna from left and right into the **RPG Foundation — Nature:re Urban** green corridor emblem before fading into the app.
- **RPG Foundation Landing & Login (`LoginPage.jsx`):** Features the Aaharmitra-inspired clean header, six-site visual showcase, standard Email/Password login, one-click demo role logins (with auto-retry if the API is booting), and a **landing-only** floating Tree Demo Guide widget (`FloatingGuideWidget.jsx` -> `/project-guide`) that disappears after sign-in.
- **Light & Dark Mode (`ThemeContext.jsx`):** Persistent theme toggle across header, landing page, and Settings, plus responsive mobile bottom navigation (`AppShell.jsx`).

### 2. Management Overview (`OverviewPage.jsx`, `TopManagementDashboard.jsx`)
- Calculates **10 KPIs** and **6 Recharts visualizations** directly from stored records (never hardcoded).
- Supports **6 live filters**: City, Site, Project, Financial Year, Funding Route, and Date Range.
- **Configurable Progress Calculation:** Uses explicit `% Complete` values by default (`explicit_percent_avg`) and never silently invents percentages for blank Excel cells; `nature:re Team` can switch methodology in Settings once officially confirmed.

### 3. Project Tracking & Smart Excel Import (`ProjectTrackingPage.jsx`, `SiteProjectExcelImportModal.jsx`)
- Preserves all **16 source Excel columns** (`Task List Name`, `Milestone`, `Task Name`, `Parent Task Name`, `Task`, `Start Date`, `Due Date`, `Priority`, `Status`, `Task Owner`, `Reviewer`, `Work Hours`, `% Complete`, `Tags`, `Predecessor`, `Project`).
- **4 Views:** Table (16 columns, search, filter, sort, pagination), Kanban, Milestones (progress & delayed alerts), and Calendar.
- **Validation:** Graph DFS detects self-referencing or circular `Parent Task Name` and `Predecessor` chains (`validators.js`). Overdue logic flags tasks where `dueDate < today && status !== 'Completed'`.
- **Smart Excel Upload & Merge:** Reads official 16-col/33-col workbooks (skipping `ReadMe` and `TOTAL` rows) or *any* custom `.xlsx`/`.xls`/`.csv` via alias header matching, allowing `nature:re Team` to target a specific **Site** and/or **Project** and choose *Append new (skip matches)* or *Append new + update matches*.

### 4. Budget Management (`BudgetManagementPage.jsx`)
- Preserves all **33 columns** of the FY 2026–27 workbook (`Apr+May` combined opening period + `Jun–Mar`, `WO value FY 25-26 (ref)`).
- Separates **Direct** execution (monthly Plan vs Actual calendar) from **Through Partnership** lines (no monthly calendar required; missing actuals are not treated as zero spend).
- Auto-calculates `On calendar`, `Not on calendar`, `Spent so far`, `Remaining Against Actual`, and `Budget Utilisation %` (safely handling zero annual budgets) and raises overspend alerts.

### 5. Six-Site Directory & 10-Tab Site Dossier (`SitesDirectoryPage.jsx`, `SiteDetailPage.jsx`)
- Displays Mumbai & Pune sites with botanical cover photos, task/budget/issue snapshots, and direct Team Excel upload.
- Each site dossier has **10 tabs**: `Overview`, `Projects`, `Tasks`, `Budget`, `Field Reports`, `Plant Losses`, `Maintenance`, `Site Issues`, `Photographs`, and `Activity History`.

### 6. Field Operations, Camera & Offline Sync (`FieldOperationsPage.jsx`, `offlineDb.js`)
- Mobile-first forms for **Work Completion**, **Plant Loss**, **Maintenance**, and **Site Issue**.
- Live browser camera (`getUserMedia`) + file capture with automatic timestamp and optional GPS (honestly displaying `GPS unavailable` if denied).
- IndexedDB queue supports offline drafts, offline editing, automatic sync on reconnect, retry, and `clientRecordId` duplicate prevention.

### 7. Team & Staff Access + Notifications (`TeamAccessPage.jsx`, `NotificationsPage.jsx`)
- **Team & Staff:** `nature:re Team` can add single or multiple Ground Staff members across different sites in one batch, auto-generate Email IDs & temporary passwords (`bcryptjs`-hashed), edit site assignments, reset passwords, toggle active status, and send credentials via `mailto:` or in-app notice.
- **Notifications:** `nature:re Team` can compose notifications for **All (Everyone)** across all 4 roles, **Specific Ground Staff / Users** (with a prefilled Email ID notice template), or **By Role & Site**, plus track a **Sent by Team** outbox.

### 8. Reports, CSV Export & AI-Assisted Insights (`ReportsAnalyticsPage.jsx`, `aiService.js`)
- **12 Reports:** Site Summary, Project Progress, Task, Overdue Task, Milestone, Field Activity, Plant Loss, Maintenance, Site Issue, Monthly Budget, Financial Year Budget, and Partner Report — with filters, CSV export, and print view.
- **AI-Assisted Insights:** Runs automated data-quality & budget-variance scans, recurring issue detection, and site summary drafts. Transparently reports `aiModelConfigured: false` (`LOCAL_RULE_BASED_DRAFT`) when no external LLM key is configured, and requires Team review before approval.

---

## 8. Project Structure

```text
rpg/
├── package.json                          # Root scripts (install:all, dev:server, dev:client, build:client)
├── start-project.bat                     # Windows one-click launcher
├── docs/PHASE1_ARCHITECTURE_AND_ANALYSIS.md
├── server/
│   ├── server.js                         # Express API + built SPA static host (port 5000)
│   ├── config/                           # env.js, roles.js (RBAC matrix)
│   ├── data/                             # seedData.js, store.json (runtime, gitignored)
│   ├── middleware/                       # auth.js (JWT + enforceSiteParamAccess), errorHandler.js
│   ├── models/schemas.js                 # MongoDB Mongoose schemas
│   ├── routes/                           # auth, dashboard, sites, pm, field, budgets, partners, users, notifications, reports, ai, system
│   ├── services/                         # dataStore, accessService, dashboardService, auditService, aiService
│   ├── utils/                            # calculations.js, validators.js
│   └── tests/verifyCalculations.mjs      # Domain calculation unit checks
└── client/
    ├── public/                           # manifest.json, sw.js, icon.svg, images/*.jpg
    └── src/
        ├── App.jsx                       # Routes, ProtectedRoute, NatureIntroLoader, FloatingGuideWidget
        ├── context/                      # AuthContext, NetworkContext, ThemeContext
        ├── services/                     # api.js, offlineDb.js (IndexedDB)
        ├── utils/                        # excelImport.js (SheetJS), formatters.js, rbac.js
        ├── components/                   # common/ (Badge, Card, Modal, Drawer, StatCard...), layout/ (AppShell, Sidebar, TopBar), modals/
        └── pages/                        # auth, dashboard (4 roles), sites, projects, budgets, field-operations, partners, team, reports, notifications, activity, settings, guide
```

---

## 9. Local Setup & Demo Accounts

### Run Locally
```powershell
# 1. Install backend and frontend dependencies
npm run install:all

# 2. Build the frontend production bundle (served automatically by port 5000)
npm run build:client

# 3. Start the unified server on http://localhost:5000/
npm run start:server
```
*(Or on Windows, double-click `start-project.bat` to launch both API and Vite dev mode.)*

### Fictional Demo Accounts (Password: `Demo@123`)
| Role | Email | Scope |
|---|---|---|
| **Top Management (View Only)** | `director@naturere-demo.org` | All 6 sites (Read Only) |
| **nature:re Team (Operations)** | `team@naturere-demo.org` | All 6 sites (Full Operational Control) |
| **Site Staff (Malabar Hill)** | `staff.malabar@naturere-demo.org` | `site-1` (Offline Field Ops) |
| **Partner A** | `partner.a@donor-demo.org` | `site-1` & `site-2` (View Only) |
| **Partner B** | `partner.b@donor-demo.org` | `site-1` only (`site-2` returns `403`) |

---

## 10. Prototype Rules & Production Hardening Checklist

- **Prototype Integrity:** Uses invented sample data only; no real staff details, confidential financial figures, or unverified GPS coordinates are included. Existing live applications remain untouched.
- **Pending Organisational Decisions:** Official progress `%` formula, field-to-task auto-sync rules, official plant-loss categories/severity thresholds, partner-visible vendor/WO fields, budget alert thresholds, staff post-sync edit window, and verified site GPS coordinates.
- **Before Live Cloud Deployment:** Connect `MONGODB_URI` repository queries, move field photos from base64 JSON to object storage (S3 / Cloudflare R2), add SMTP transactional email, set a mandatory production `JWT_SECRET`, enable code-splitting for `xlsx`/`recharts`, and remove temporary demo login cards and the `/project-guide` widget.
