# NStock Live Demo Script (5–6 Minutes)

**Goal:** Showcase all core use cases, live UI verification, bilingual EN/TL support, and Section 8 error/validation handling smoothly in 5–6 minutes.

**Before you start:**
1. Run `npm run dev` and open `http://localhost:5173`.
2. Have the `sample-csv/` folder handy (`sales_valid.csv`, `sales_broken.csv`, `not_a_csv.txt`).

---

## 0:00 – 0:45 | Login, Validation Errors & Role-Based Access

1. **Empty / Wrong credentials & Deactivated account:**
   - Click **Sign In** with blank fields → inline `"This field is required"` + banner error.
   - Tap the **`carlo · deactivated (test error)`** chip → click **Sign In** → shows deactivated account error.
   - *(Optional quick mention: 5 wrong password attempts trigger a 60-second lockout countdown.)*
2. **Sign in as Manager:**
   - Tap **`manager · Manager`** chip → click **Sign In**.
   - Point out the **Manager Dashboard**: Today's Baking Plan, Top Alerts (including **Low** Eggs and **Projected to run low** Flour), Ingredient Status (Low / Normal / High with icon + label), Best Sellers/Slow Movers, and the 14-day Forecast vs Actual chart.
3. **Permission guard check:**
   - Manually type `/audit` in the browser URL bar → shows the friendly **"No Permission"** screen for Manager. Click **Go to my dashboard**.

---

## 0:45 – 1:45 | Forecast + "Why?" XAI Card & Language Toggle (EN / TL)

1. Tap **Forecast** in the bottom nav.
2. Select **Flour** (default) and highlight:
   - Status badges: **Normal** + **Projected to run low**.
   - **Why this forecast?** card: plain-language order recommendation, **Top 3 factor chips** (Payday / Weekend / Special Event), **Stock math**, **High confidence** badge, and disclaimer (*"Forecasts are estimates, not guarantees."*).
   - 7-day projected need bar chart + daily breakdown table.
3. **Live Weather Override:** Tap **Rainy (+10%)** in the Weather selector → watch the chart, daily need, and **Why?** card factor chips update immediately.
4. **Live Tagalog Toggle:** Tap **EN** in the top bar → switches to **TL**. Show that the **Why?** explanation, factor chips (`Sweldo`, `Weekend`, `Ulan`), status badges (`Mababa`, `Sakto`, `Marami`), and navigation all translate cleanly. Toggle back to **EN** (or stay in TL if preferred).

---

## 1:45 – 2:45 | Reorder List (Approve / Edit / Dismiss) + Server 500 Rollback

1. Tap **Reorder** in the bottom nav.
2. **Approve flow:** On **Flour**, click **Approve** → confirm in the dialog → status chip updates to **Approved** with a success toast.
3. **Edit flow + validation:** On **Eggs**, click **Edit** → try entering `-5` and clicking **Save** → inline error `"Value cannot be negative."` Change to `90`, pick tomorrow's date, click **Save** → status updates to **Edited**.
4. **Dismiss flow + required reason:** On **Sugar** (or **Yeast**), click **Dismiss** → click **Dismiss** without typing a reason → inline `"This field is required"`. Type `"Bought from local market"` → click **Dismiss** → status updates to **Dismissed** with reason shown.
5. **Live Server 500 Rollback:**
   - Tap the floating **Prototype tools** button → check **Simulate server 500 error** → close panel.
   - Click **Approve** on any item and confirm → optimistic UI rolls back and red error toast appears (`"Server error (500). Your change was not saved and was rolled back."`).
   - Open **Prototype tools** → uncheck **Simulate server 500 error**.

---

## 2:45 – 3:45 | Stock & Leftovers (Variance Guard + Egg Sanity Check) + Offline Queue

1. Tap **Stock** in the bottom nav.
2. **Egg decimal warning + >30% variance confirmation:**
   - Select **Eggs** (system stock `48 pcs`).
   - Enter `10.5` → yellow sanity warning appears (*"Eggs are usually counted in whole pieces"*).
   - Change to `10`, leave Reason blank, click **Update Stock Count** → inline error requires a reason.
   - Enter Reason: `"Physical recount after morning rush"`, click **Update Stock Count** → **Large Stock Difference (>30%)** confirmation modal appears → click **Confirm** → stock updates & toast confirms.
3. **Offline Mode + Sync Queue:**
   - Open **Prototype tools** → check **Simulate offline** → close panel. Point out the global amber **Offline Banner**.
   - Switch to **Leftovers & Waste** tab → select `Pandesal`, Qty `6`, Reason `Unsold at closing` → click **Record Leftovers** → toast says *"Saved offline — will sync when back online"*, and the offline banner shows `"1 change(s) waiting to sync"`.
   - Open **Prototype tools** → uncheck **Simulate offline** → green toast confirms `"Back online! Synced 1 queued change(s)."`.

---

## 3:45 – 4:45 | CSV Upload (Broken vs Valid) & POS Sync Fallback

1. Tap **More → Upload** (or log in as `staff` to show the simplified Staff Dashboard first, then tap **Upload Sales Report**).
2. **POS Sync Failure Fallback:**
   - Open **Prototype tools** → set **POS Sync behavior** to **Always fail** → close panel.
   - Click **Sync from POS** → error banner falls back to *"Could not connect to POS terminal. Please upload the CSV sales report instead."*
3. **Broken CSV (row-level errors + partial import):**
   - Click the upload dropzone and pick `sample-csv/not_a_csv.txt` → shows invalid file type error.
   - Pick `sample-csv/sales_broken.csv` → shows **2 valid rows** and **5 error rows** with exact row numbers (`#3 Duplicate`, `#4 Bad date`, `#5 Unknown product "Croissant"`, `#6 Negative qty`, `#7 Non-numeric qty`).
   - Click **Import Valid Rows Only (2)** → imports the 2 clean rows and shows success toast.
4. **Valid CSV:**
   - Pick `sample-csv/sales_valid.csv` → all 5 rows valid → click **Confirm Import (5 rows)**.

---

## 4:45 – 5:45 | Owner (Admin) Flows: Retrain, Insufficient Data, Users & Audit Log

1. Click the **Logout** icon (top right) → tap **`admin · Owner (Admin)`** → click **Sign In**.
2. Point out the **Admin Dashboard** KPIs (Low-Stock Items, Forecast Accuracy, Waste 7d, Active Users).
3. **Insufficient Data (<14 days) Guard:**
   - Open **Prototype tools** → check **Simulate <14 days data** → close panel.
   - Tap **Retrain Model** → blocked with clear `"Retraining blocked (< 14 days of data)"` alert. (Same toggle also triggers the `"Not enough sales history"` state on **Forecast**.)
   - Uncheck **Simulate <14 days data** in **Prototype tools** → click **Retrain Now** → watch staged progress (`Cleaning data` → `Learning patterns` → `Validating`) and Before/After WAPE accuracy comparison.
4. **Manage Users:**
   - Go to **More → Manage Users** → show that Admin's own **Deactivate** button is disabled (self-deactivate protection).
5. **Audit Log:**
   - Go to **More → Audit Log** → show that every action we just took (login, reorder decisions, stock recount, leftover entry, CSV upload, model retrain) is logged with timestamp, user, action, and details. Filter by user or action.
6. **Session Warning & 404 (quick closer):**
   - Open **Prototype tools** → click **Trigger 30s session warning** → show the `"Still there?"` countdown modal → click **Stay signed in**.
   - *(Optional)* Visit `/unknown-page` to show the friendly **404** screen.
