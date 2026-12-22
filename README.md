# Nature:re Urban — Green Corridor Management Platform (RPG Foundation)

**One Platform. Complete Project Visibility.**

A complete, modular Green Corridor Project Management, Site Monitoring, Offline-First Field Operations, and Budget Management Platform covering all six sites in Mumbai and Pune.

## Implemented Modules (Phases 1–10)
1. **RPG Foundation Landing & Auth Portal:** Nature photography showcase of the six corridor sites, standard login, and one-click demonstration accounts for all 4 roles (`Top Management`, `nature:re Team`, `Site Staff`, `Partners & Donors`).
2. **Project Tracking & 16-Column Excel Import:** Full Project, Milestone, and Task CRUD preserving all 16 source columns, Table/Kanban/Milestone/Calendar views, parent-child and predecessor circular-dependency checks, overdue detection, reviewer sign-off workflow, and SheetJS workbook import preview.
3. **Offline-First Field Operations & Photo Capture:** Mobile-first Work Completion, Plant Loss, Maintenance, and Site Issue forms; browser camera + file capture with automatic timestamp and optional GPS coordinates (honestly recording unavailable GPS); IndexedDB local queue (`Saved Locally`, `Pending Sync`, `Synced`, `Failed`) with duplicate prevention (`clientRecordId`), retry, conflict detection, and `nature:re Team` review queue.
4. **Partner & Donor Management:** Full Partner CRUD, many-to-many Partner–Site mappings, and strict backend enforcement (HTTP 403) across sites, budgets, reports, and photos.
5. **Management Dashboard:** 10 dynamic KPI cards, 6 Recharts visualizations, 6 filters (City, Site, Project, FY, Funding Route, Date Range), overdue/review/financial/plant-loss alerts.
6. **Budget Management & 33-Column Excel Import:** April–March fiscal tracking preserving combined `Apr+May`, separated `Direct` vs `Through Partnership` routes, automatic formulas (`On calendar`, `Not on calendar`, `Spent so far`, `Remaining`, `Utilisation %`), SheetJS import preview, and CSV export.
7. **Reports, CSV Export & Print:** All 12 permission-filtered reports with CSV download and print layout.
8. **AI-Assisted Insights (Transparent & Reviewable):** Automated data-quality scan, expense trend alerts, recurring issue detection, and site summary draft generator with explicit disclaimer when no external LLM key is configured.
9. **Notifications & Activity History:** Role-filtered notifications centre and immutable audit log trail.

## Local Run

```powershell
npm run dev:server   # Backend API on http://localhost:5000
npm run dev:client   # Frontend PWA on http://localhost:5173
```

## Fictional Demo Accounts (Password: `Demo@123`)
- **Top Management (View Only):** `director@naturere-demo.org`
- **nature:re Team (Operations):** `team@naturere-demo.org`
- **Site Staff (Malabar Hill):** `staff.malabar@naturere-demo.org`
- **Partner A (Sites 1 & 2):** `partner.a@donor-demo.org`
- **Partner B (Site 1 only):** `partner.b@donor-demo.org`
