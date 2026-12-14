# NStock Prototype: Build Prompt for Gemini Antigravity

## 1. ROLE AND GOAL
You are a senior front-end engineer and UI/UX designer. Build a **clickable, high-fidelity, mobile-first web prototype** of **NStock**, a low-cost, explainable AI inventory forecasting app for **Your Daily Bread, The Grove branch** (a bakery-cafe in the Philippines).

This is a **front-end prototype only**. There is NO real backend, database, ML training, POS API, or weather API. All data lives in memory and mock JSON, and the "AI" is a transparent rule-based simulation (Section 7). It must look and behave like a real product, including validation, error states, loading states, and role-based access, because it will be demoed to the client.

NStock is a **decision-support tool**. It never places supplier orders or processes payments. The owner/manager always makes the final purchasing decision.

## 2. TECH STACK AND CONSTRAINTS
- React 18 + Vite + TypeScript, Tailwind CSS, React Router, Recharts, lucide-react icons. State via Zustand or React Context. No backend.
- Mobile-first (design at 390x844). On desktop, render the app inside a centered phone-sized frame (max-width 430px) with a neutral background.
- Persist state in memory (optionally `localStorage` for the session only). All "API calls" go through a `mockApi.ts` layer returning Promises with artificial latency (400-1200ms) so loading and error states can be demonstrated.
- Clean folder structure: `/src/pages`, `/components`, `/store`, `/lib` (forecast, validation, mockApi), `/data` (seed), `/i18n`.
- Include a README with run instructions and a list of demo accounts.

## 3. ROLES AND PERMISSIONS
Three roles. Login redirects to a role-specific dashboard. Route guards enforce permissions; an unauthorized route shows a friendly "No permission" screen.

| Feature | Admin (Owner) | Manager | Cafe Staff |
|---|---|---|---|
| Dashboard | Yes | Yes | Yes (simplified) |
| Ingredient Forecast + Reasons (XAI) | Yes | Yes | No |
| Reorder List: view | Yes | Yes | No |
| Reorder List: approve / edit / dismiss | Yes | Yes | No |
| Daily Report | Yes | Yes | No |
| Settings (recipes, paydays, holidays, thresholds) | Yes | Yes | No |
| Stock and Leftovers (record) | Yes | Yes | Yes |
| Upload Sales Report | Yes | Yes | Yes |
| Low-Stock Alerts (view) | Yes | Yes | Yes |
| Retrain Model | Yes | No | No |
| Manage Users | Yes | No | No |
| Audit Log | Yes | No | No |

**Demo accounts** (show on the login screen as tap-to-fill chips):
`admin / Admin@123`, `manager / Manager@123`, `staff / Staff@123`.

## 4. SCREENS (build every one)
**Shared:** bottom tab navigation (role-aware), top bar with branch name, language toggle (EN / TL), notification bell with unread badge, logout.

1. **Login:** username and password, show/hide password, validation, error message on wrong credentials, lockout for 60s after 5 failed attempts, "Prototype: simulated data" ribbon.
2. **Admin Dashboard:** KPI cards (Low-stock items, Forecast accuracy, Waste this week, Users), stock status summary, shortcuts to Retrain Model, Manage Users, Audit Log.
3. **Manager Dashboard:** today's baking plan (per product), ingredient status list (Low / Normal / High), top 3 alerts, best sellers and slow movers, forecast vs actual mini-chart.
4. **Staff Dashboard:** big action buttons: Record Stock & Leftovers, Upload Sales Report, view Alerts. Shows today's baking plan (read-only).
5. **Ingredient Forecast + Reasons (XAI):** 7-day forecast chart per ingredient (select ingredient), table of daily need, and a **"Why?" card** with plain-language reasons, factor chips (Payday +20%, Weekend +15%, Holiday +30%, Rain +10%) and a confidence badge (High / Medium / Low). Always show the disclaimer: *"Forecasts are estimates, not guarantees."*
6. **Reorder List:** per ingredient: what, how much (rounded to pack size), buy-by date, reason. Actions: **Approve** (confirmation dialog), **Edit** (quantity and date, validated), **Dismiss** (reason required). Status chips: Pending / Approved / Edited / Dismissed. Show a toast on success.
7. **Daily Report:** date picker, sales per product, leftovers and waste, ingredient stock statuses, alerts triggered, forecast vs actual with accuracy %. Include an "Export" button that shows "Coming in full version".
8. **Settings (Manager/Admin):** tabs for **Recipes** (product to ingredient quantities, yield), **Paydays and Holidays** (add, edit, delete), **Thresholds** (min / max / safety stock, lead time, pack size per ingredient), **Products**.
9. **Stock and Leftovers:** three tabs: **Count** (update ingredient quantity, with a reason when the count differs from the system), **Leftovers and Waste** (per product, quantity and reason: unsold / burnt / expired / dropped), **Deliveries** (ingredient, quantity, date).
10. **Upload Sales Report:** pick a CSV, **preview** parsed rows, **validate** (show row-level errors), then **Confirm Import**. Provide a "Download sample CSV" link. Also a "Sync from POS" button that simulates a sync (success, or a randomly failing POS connection that falls back to "Upload report instead").
11. **Low-Stock Alerts:** list of alerts (Low now / Projected to run low / Excess stock), severity color, mark as read, filter.
12. **Retrain Model (Admin):** shows last trained date, current accuracy (WAPE-based %), "Retrain now" button that runs a staged progress simulation ("Cleaning data", "Learning patterns", "Validating"), then shows before/after accuracy. Block with a clear message if there is under 14 days of data.
13. **Manage Users (Admin):** list, add, edit role, deactivate/reactivate. Validate unique username and password strength. Admin cannot deactivate themselves.
14. **Audit Log (Admin):** table of date/time, user, action, entity, details (create/edit/delete ingredient, stock adjustment, sales import, leftover entry, forecast run, restock decision, login). Filter by user and action. Every state-changing action in the app must write an entry.
15. **Notifications panel** (from the bell) and a **404 / No-permission** screen.

## 5. DATA MODEL (TypeScript types; seed in `/data`)
`User{id,name,username,role,active}` · `Ingredient{id,name,unit,stock,min,max,safetyStock,leadTimeDays,packSize,perishable}` · `Product{id,name,batchSize}` · `Recipe{productId, items:[{ingredientId, qtyPerUnit}]}` · `Sale{date,productId,qty}` · `Leftover{date,productId,qty,reason}` · `Delivery{id,ingredientId,qty,date}` · `Alert{id,type,ingredientId,message,severity,read,createdAt}` · `Recommendation{id,ingredientId,qty,buyBy,reasons[],status,confidence}` · `AuditEntry{id,ts,userId,action,entity,details}` · `CalendarEvent{date,type:'payday'|'holiday'|'special',label}`.

**Seed data:**
- Products: Pandesal, Ensaymada, Monay, Loaf Bread, Cheese Roll. Pandesal is about 100 pieces per day on a normal day, using about 1 sack (25 kg) of flour.
- Ingredients: Flour (kg), Sugar (kg), Eggs (pcs), Butter (kg), Yeast (kg). Seed a mix of **Low, Normal and High** statuses so every state is visible at first load.
- **90 days of generated sales** ending yesterday: weekend lift, payday spikes (15th and 30th), Philippine holidays (Dec 24-25 Christmas, Dec 30 Rizal Day, Dec 31, Jan 1), and random noise. Also 14 days of leftovers.
- Dates are relative to the current date so the demo always feels live. Use PHP (₱) where money appears.

## 6. TRANSLATION / LANGUAGE
- English (default) and Tagalog, toggled from the top bar and remembered for the session. All UI strings live in `/i18n/en.json` and `/i18n/tl.json`. No hard-coded strings in components.
- Use natural, friendly Tagalog/Taglish a bakery staff member would understand (e.g., Low = "Mababa", Normal = "Sakto", High = "Marami", Alerts = "Mga Alerto", Leftovers = "Natirang Tinapay", "Kulang na ang harina sa Sabado").
- XAI explanations and error messages must also be translated.

## 7. SIMULATED AI AND BUSINESS RULES (put in `/lib/forecast.ts`, pure functions, unit-testable)
1. **Baseline** per product per day = mean of the last 4 same-weekday sales (this already captures weekend patterns).
2. **Context multipliers** (configurable): payday day ±1 = x1.20, holiday = x1.30, special event = x1.25, rainy = x1.10 (mock weather: rainy / cloudy / sunny, shown with an icon; user can override). Forecast = baseline x product of applicable multipliers.
3. **Baking plan** per product = forecast − 0.5 x average leftover of last 4 same weekdays, rounded to the batch size.
4. **Ingredient need** per day = sum(plan units x recipe qty per unit).
5. **Stock status:** Low if stock <= min, High if stock >= max, otherwise Normal. Also flag **"Projected to run low"** when projected stock falls below safety stock within the lead time.
6. **Stock-out date** = first day cumulative need exceeds (stock + incoming deliveries).
7. **Reorder:** buy-by = stock-out date − lead time − 1 day buffer. Quantity = need over (lead time + 7 days) + safety stock − stock − incoming, rounded **up** to pack size. Skip if <= 0.
8. **Confidence:** High with 60+ days of data, Medium for 30-59, Low under 30 or with gaps or recent invalid uploads.
9. **XAI templates:** build reasons from active factors, e.g. *"Order 2 sacks of flour by Fri because sales usually rise about 20% on paydays and 15% on weekends, and current stock lasts only until Saturday."* Always list the top 3 factors with their % effect and the stock math ("Stock 18 kg, need 31 kg through Sat").
10. **Forecast vs actual:** backtest the last 14 days with the same algorithm (excluding the day predicted) to compute accuracy %. This powers the dashboard chart and the Retrain page. "Retrain" nudges the multipliers slightly and recomputes, so the accuracy change is believable and visible.
11. Every restock decision requires explicit user approval. Nothing is ever auto-ordered.

## 8. ERROR HANDLING AND VALIDATION (required, not optional)
Implement all of these with friendly, translated messages and consistent components (inline field errors, toasts, banners, dialogs):

| Area | Behavior |
|---|---|
| Forms | Required fields, no negatives, numeric only, max values, unit sanity checks (e.g., warn if eggs entered as 0.5), trim and sanitize text, disable submit while saving, inline errors on blur and submit |
| Login | Wrong credentials message, 5-attempt lockout with countdown, empty fields, deactivated account message |
| Session | Auto-logout after 5 min inactivity with a 30s warning dialog ("Stay signed in?") |
| Network | Global offline banner, "Can't reach server" screen with **Retry**, failed saves queue with "Will sync when back online" |
| Server errors | Simulated 500 and timeout with a retry button; optimistic UI rolls back on failure |
| CSV upload | Wrong file type, empty file, over 2 MB, missing columns, bad dates, negative or non-numeric quantities, unknown product, duplicate rows. Show row-level error table, allow "Import valid rows only" or cancel |
| Destructive actions | Confirm dialog (delete ingredient, dismiss restock, deactivate user) |
| Stock count | If new count differs from system by over 30%, require confirmation plus a reason |
| Forecast | If data is under 14 days or the forecast fails, show a "Not enough data" state with guidance; low-confidence badge and warning |
| Permissions | Route guards plus hidden or disabled controls and a "No permission" screen |
| Empty / loading | Skeleton loaders and helpful empty states on every list and chart |
| Unknown route | Friendly 404 |

**Demo control panel:** add a small floating "Prototype tools" button (visible in all roles) with toggles: *Simulate offline*, *Simulate server error*, *Slow network*, *Jump date +1 day*, *Reset demo data*. This lets presenters trigger error states live.

## 9. UI / VISUAL DESIGN
- **Style:** warm, friendly, bakery feel, but clean and professional. Rounded cards (16px), soft shadows, generous spacing.
- **Palette:** cream background `#FFF8EC`, golden-brown primary `#B7791F` / `#D69E2E`, warm orange accent `#F6993F`, dark brown text `#3B2A1A`. Status colors: Low = red `#DC2626`, Normal = green `#16A34A`, High = blue `#2563EB`. Each status uses **color + icon + label** (never color alone).
- **Type:** Inter or Poppins, minimum 16px body, touch targets of at least 44px, high contrast (WCAG AA).
- **Components to make reusable:** StatusBadge, KpiCard, ForecastChart, WhyCard (XAI), ConfidenceBadge, ConfirmDialog, Toast, FormField, FileDropzone, EmptyState, Skeleton, OfflineBanner, RoleGuard.
- Subtle transitions only. Include a top "Prototype: simulated data" indicator.

## 10. ACCEPTANCE CRITERIA
- All 15 screens work and are navigable per role, matching the permission table.
- Seed data shows Low, Normal and High statuses and at least one "Projected to run low" alert on first load.
- Approving or editing a reorder updates its status and writes an audit entry.
- Uploading the sample CSV works; a deliberately broken CSV shows row-level errors.
- Toggling EN/TL changes every visible string including XAI reasons and errors.
- Every error scenario in Section 8 can be triggered and shown.
- No console errors; app builds with `npm run build`; usable at 360px width.

## 11. BUILD ORDER
1. Scaffold, theme, i18n, router, role guards, mockApi, seed data.
2. Forecast engine and unit tests.
3. Login, dashboards, shared components.
4. Forecast/XAI, Reorder List, Alerts.
5. Stock and Leftovers, CSV upload, POS sync.
6. Settings, Daily Report, Retrain, Users, Audit Log.
7. Error handling pass, Prototype tools panel, polish, README.

## 12. OUT OF SCOPE (do not build)
Real backend or database, real ML training, real POS or weather APIs, push notifications (in-app only), barcode/photo scanning, supplier ordering or payments, multi-branch support, financial or payroll features.

Start by confirming the plan in 5-8 bullets, then build in the order above. Ask no clarifying questions; make reasonable assumptions and list them in the README.
