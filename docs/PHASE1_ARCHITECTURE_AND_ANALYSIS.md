# Nature:re Urban — Phase 1 Source Analysis, Architecture & Planning

## A. Source File Analysis

### 1. Project Tracking Workbook (`SAMPLE_Project-tracking-format_14Dec2026.xlsx`)
- **Worksheets (4):** `ReadMe`, `Sample Site A`, `Sample Site B`, `ProjectSites`.
- **16 Exact Project Columns (`A1:P1`):**
  1. `Task List Name`
  2. `Milestone`
  3. `Task Name`
  4. `Parent Task Name`
  5. `Task` (description)
  6. `Start Date`
  7. `Due Date`
  8. `Priority` (`High`, `Medium`, `Low`)
  9. `Status` (`Not Started`, `In Progress`, `Completed`, `On Hold`)
  10. `Task Owner`
  11. `Reviewer`
  12. `Work Hours`
  13. `% Complete`
  14. `Tags` (semicolon-delimited, e.g. `survey; soil`)
  15. `Predecessor` (references `Task Name`)
  16. `Project`
- **Relationships & Data-Quality Concerns:**
  - `ProjectSites` (`A:B`) maps each `Project` tab name to its physical `Site`.
  - Subtasks link to parents by `Parent Task Name` string rather than an immutable Task ID (risk of ambiguity if duplicate task names exist within a project).
  - `Predecessor` links by `Task Name` string rather than Task ID (requires cycle detection and unambiguous ID resolution on import).
  - `Start Date` and `Due Date` are frequently blank (4 of 9 sample rows).
  - `Work Hours` is blank across all sample rows; `% Complete` is blank on 8 of 9 rows and `0` on 1 row—even when `Status` is `Completed` or `In Progress`.
  - `Priority` is free-typed in Excel, creating casing/typo risk during import.

### 2. Budget Tracking Workbook (`SAMPLE_Budget-tracking-format_14Dec2026.xlsx`)
- **Worksheets (2):** `NatureRe Urban`, `ReadMe`.
- **33 Exact Columns (`A2:AG2`):**
  - **A–G (Metadata & Annual Cap):** `Funding route`, `Project site`, `Budget head`, `Item`, `Company`, `Status`, `Annual budget FY 26-27`
  - **H–R (11 PLAN columns — `PLAN — when we intend to spend it`):** `Apr+May`, `Jun`, `Jul`, `Aug`, `Sep`, `Oct`, `Nov`, `Dec`, `Jan`, `Feb`, `Mar`
  - **S–AC (11 ACTUAL columns — `ACTUAL — what we really spent`):** `Apr+May`, `Jun`, `Jul`, `Aug`, `Sep`, `Oct`, `Nov`, `Dec`, `Jan`, `Feb`, `Mar`
  - **AD–AF (3 AUTO formula columns):**
    - `On calendar`: `=SUM(H:R)`
    - `Not on calendar`: `=G-AD` (`Annual budget - On calendar`)
    - `Spent so far`: `=SUM(S:AC)`
  - **AG:** `WO value FY 25-26 (ref)`
- **Financial Semantics & Data-Quality Concerns:**
  - `Apr+May` is intentionally one combined opening period and must not be artificially split.
  - `Direct` lines carry monthly Plan and Actual schedules; `Through Partnership` lines (e.g., Row 11 `Partner-run nursery`, ₹500,000) have `0` across all monthly cells, `On calendar = 0`, `Not on calendar = 500,000`, and do not require monthly calendars.
  - Row 7 (`Soil work and pit digging`) demonstrates overspend: `Annual budget = 150,000`, `ACTUAL Apr+May = 162,000`, `Spent so far = 162,000` (`+12,000` variance).
  - `Status` and `Company` contain blank cells on some rows (Rows 8 and 10), and multi-vendor strings appear (`Company A/ Company B`).
  - Missing or `0` monthly actuals must never be interpreted as proof of zero real-world expenditure, especially for `Through Partnership` lines or unclosed months.

### 3. Supplied Requirements Documents
- Inspected `naturere-urban-problem-statement_07Dec2026.docx` (07 Dec 2026) and `nature_re_urban_proposal_revised.pdf`.
- Note: `nature_re_Urban_Professional_One_Page_Table_Proposal.pdf` was referenced in the prompt list but was not attached in the prompt payload or present in the workspace.
- Core timeline in the proposal spans 11 weeks (16 Dec 2026 – 27 Feb 2027), beginning with Phase 1 (Application Foundation and Initial Demo).

---

## B. Role-Permission Matrix

| Capability | Top Management | nature:re Team | Site Staff | Partners & Donors |
|---|---|---|---|---|
| View all 6 sites | Yes (View Only) | Yes | No (Assigned only) | No (Funded only) |
| Configure site profiles / coordinates | No | Yes | No | No |
| Manage projects, tasks, milestones | No | Yes | View assigned | View funded |
| Submit field reports & photos offline | No | Yes | Yes (Own entries) | No |
| Review / approve / reject submissions | No | Yes | No | No |
| View budgets & monthly calendars | Yes (Read Only) | Yes | No (Hidden) | Permitted sites only |
| Create / edit budget lines | No | Yes | No | No |
| Manage partner-site mappings | No | Yes | No | No |
| View activity history / audit logs | Yes (Read Only) | Yes | No | No |
| Export CSV / site reports | Yes | Yes | No | Permitted sites only |

---

## C. Business Rules Requiring Organisational Confirmation
1. **Official Project Progress Methodology:** Should overall project/site progress use explicit `% Complete`, completed-task ratio, work-hour weighting, or milestone weighting when `% Complete` is blank in Excel?
2. **Field-Report Approval Authority & Task Sync:** Can only `nature:re Team` approve field submissions, and should approving a Work Completion report automatically update the linked Task's `Status` / `% Complete`?
3. **Plant-Loss Categories & Severity Thresholds:** What official loss categories and plant-count severity thresholds should be standardised?
4. **Partner-Visible Financial Fields:** Should Partners see full line-item vendor (`Company`) and `WO value FY 25-26 (ref)` fields, or only site-level annual vs spent summaries?
5. **Budget Alert Thresholds & Approval Flow:** What utilisation % triggers financial alerts, and do budget edits require secondary approval?
6. **Site Staff Edit Window:** May Site Staff edit entries after sync while `Submitted`, or only while `Draft`, `Pending Sync`, or `Correction Required`?
7. **AI Provider Policy:** Will an external LLM API key be configured in Phase 9, or should summaries rely strictly on deterministic local analytics?
