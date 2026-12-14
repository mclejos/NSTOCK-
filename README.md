# NStock — Explainable AI Inventory Forecasting Prototype

Mobile-first clickable web prototype for **Your Daily Bread, The Grove branch** (Philippines).

> **Decision-support only:** NStock never places supplier orders or processes payments. All data is simulated in memory with transparent rule-based forecasting.

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL (default `http://localhost:5173`) in your browser. On desktop, the app renders inside a centered mobile phone frame (max-width `430px`).

### Build & Unit Tests

```bash
npm run build
npm test
```

## Demo Accounts

Tap-to-fill chips are shown directly on the Login screen:

| Role | Username | Password | Status |
|---|---|---|---|
| Owner (Admin) | `admin` | `Admin@123` | Active |
| Manager | `manager` | `Manager@123` | Active |
| Cafe Staff | `staff` | `Staff@123` | Active |
| Former Staff (error demo) | `carlo` | `Staff@123` | Deactivated |

## Key Features & Screens (All 15 Implemented)

- **Role-based Auth & Session Security:** Login with show/hide password, 5-attempt 60s lockout, deactivated account check, 5-minute inactivity auto-logout with 30s warning dialog, and route guards with friendly "No permission" screen.
- **Role-Specific Dashboards:** Admin (KPIs, stock summary, owner shortcuts), Manager (today's baking plan, ingredient status, top 3 alerts, best sellers/slow movers, 14-day Forecast vs Actual chart), Staff (quick actions + read-only baking plan).
- **Ingredient Forecast + "Why?" XAI Card:** 7-day need chart, daily breakdown table, weather override (Sunny / Cloudy / Rainy +10%), top 3 factor chips, stock math, Confidence badge, disclaimer, and `<14 days` empty state.
- **Reorder List:** Pack-rounded suggested quantities, buy-by dates, PHP (₱) cost estimates, Approve / Edit / Dismiss (reason required) with optimistic UI rollback on server errors.
- **Stock & Leftovers:** Count (with >30% variance confirmation + reason, plus decimal warning for Eggs), Leftovers & Waste, Deliveries.
- **Upload Sales Report & POS Sync:** CSV preview, row-level validation table, "Import Valid Rows Only", downloadable valid & broken samples, plus simulated POS Sync with failure fallback.
- **Admin & Management:** Daily Report (with "Coming in full version" export), Settings (Recipes, Paydays & Holidays, Thresholds, Products), Retrain Model (staged simulation + `<14 days` guard), Manage Users (unique username, password strength, self-deactivate guard), Audit Log (every mutation logged), Notifications drawer, and 404 screen.
- **Bilingual (EN / Tagalog):** Instant toggle in top bar translating all UI strings, XAI explanations, and error messages.
- **Prototype Tools Panel:** Floating button in all roles to simulate Offline (with queued sync), Server 500 error, Timeout, Slow network, `<14 days` data, POS fail mode, Jump date +1 day, 30s session warning, and Reset demo data.

## Sample CSV Files

Located in [`sample-csv/`](./sample-csv/):
- `sales_valid.csv` — 5 valid daily product rows
- `sales_broken.csv` — 2 valid rows + 5 error rows (duplicate, bad date, unknown product, negative qty, non-numeric qty)
- `sales_missing_columns.csv` — triggers missing required columns error
- `not_a_csv.txt` — triggers wrong file type error

## Assumptions Made

- **Currency & Units:** Philippine Peso (`₱`) for prices and reorder cost estimates; Flour is packaged in 25 kg sacks (100 Pandesal = 25 kg flour).
- **Session Storage:** Selected language (`en` / `tl`) persists for the browser session via `sessionStorage`; domain mutations remain in memory so Reset Demo Data restores a clean state instantly.
- **Inactivity Timeout:** Set to 5 minutes (warning at 4m30s for 30s), with a 1-click trigger in **Prototype tools** for live demos.
- **Seeded Stock Mix:** On first load, Eggs is **Low**, Flour is **Normal + Projected to run low**, Sugar & Yeast are **Normal**, and Butter is **High**, ensuring every status badge and alert type is immediately visible.
