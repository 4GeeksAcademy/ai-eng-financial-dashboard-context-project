# Spec 03 — B2B vs B2C Comparison View

## Motivation

Financial analysts need to compare the performance of different business lines (B2B vs B2C) side by side. This view shows the top income categories for each segment, their totals, and a visual bar chart comparing total revenue, all filterable by date range.

## Acceptance Criteria

1. A new **"B2B vs B2C"** tab is added next to the existing **"Dashboard"** tab in the navigation bar.
2. Clicking the tab switches the main content area from the dashboard view to the comparison view (and back).
3. The comparison view contains its **own date filter inputs** (Start date / End date) that:
   - Initialize from the global dashboard date range (if set).
   - Can be changed independently without affecting the dashboard dates.
   - Re-sync when the global date range changes from the dashboard header.
4. Below the date filters, two **parallel category tables** are displayed side by side (stacked on small screens):
   - **B2B Income Categories** — top 5 income categories for B2B.
   - **B2C Income Categories** — top 5 income categories for B2C.
5. Each table has three columns: **Category**, **Total** (formatted currency), and **% of group** (percentage of that segment's total income).
6. Each table includes a **Total row** at the bottom showing the sum and `100%`.
7. Below the tables, a **bar chart** titled *"B2B vs B2C — Total Income"* compares the total revenue of both segments using a single Recharts `<BarChart>`.
8. **Loading state:** Skeleton placeholders are shown in both tables (5 rows) and the chart (a tall rectangle) while data is being fetched.
9. **Empty state:** When no data is available for the selected period:
   - The tables display: *"No income data available for this period."*
   - The chart displays: *"No data available for the selected period."*
10. Four **parallel API calls** are fired on mount and whenever local dates change (two for top categories, two for summary totals).

## UI / Layout

```
┌─────────────────────────────────────────────┐
│  [Start date]  [End date]                    │  ← local date filters
├──────────────────┬──────────────────────────┤
│  B2B Income      │  B2C Income              │  ← parallel tables
│  Categories      │  Categories              │    (grid grid-cols-1 xl:grid-cols-2)
│                  │                          │
│  Category  Total │  Category  Total         │
│  % of group      │  % of group              │
│  ─────────────── │  ───────────────         │
│  sales    $XX  → │  sales    $XX  →         │
│  others   $XX  → │  others   $XX  →         │
│  ...             │  ...                     │
│  ─────────────── │  ───────────────         │
│  Total   $XXX    │  Total   $XXX            │
├──────────────────┴──────────────────────────┤
│  B2B vs B2C — Total Income                  │
│  ┌──────────────────────────────────┐       │
│  │  ██           ██                 │       │  ← BarChart
│  │  ██           ██                 │       │
│  │  B2B          B2C                │       │
│  └──────────────────────────────────┘       │
└─────────────────────────────────────────────┘
```

- The tab switcher is rendered inside `DashboardHeader` via the `children` prop as a segmented control (`border border-border bg-secondary rounded-lg`).
- The comparison view is rendered in a `<section aria-label="B2B vs B2C comparison">` when `view === 'b2b-b2c'`.

## Data Flow

```
User clicks "B2B vs B2C" tab
       ↓
App sets view='b2b-b2c' → renders <B2bB2cView>
       ↓
B2bB2cView mounts → useEffects sync global dates
       ↓
loadData fires (useCallback, depends on startDate/endDate)
       ↓
Promise.all([
  fetchTopCategories('B2B', sd, ed),    ← GET /api/metrics/categories/top?operation_type=income&limit=5&business_type=B2B&…
  fetchTopCategories('B2C', sd, ed),    ← GET /api/metrics/categories/top?operation_type=income&limit=5&business_type=B2C&…
  fetchBusinessTotalIncome('B2B', …),   ← GET /api/metrics/summary?group_by=month&operation_type=income&business_type=B2B&…
  fetchBusinessTotalIncome('B2C', …),   ← GET /api/metrics/summary?group_by=month&operation_type=income&business_type=B2C&…
])
       ↓
setB2bCategories / setB2cCategories / setB2bTotal / setB2cTotal
       ↓
Re-render tables + chart
```

## Endpoints Used

| Endpoint | Params | Purpose |
|---|---|---|
| `GET /api/metrics/categories/top` | `operation_type=income`, `limit=5`, `business_type=B2B\|B2C`, `start_date`, `end_date` | Top 5 income categories per segment |
| `GET /api/metrics/summary` | `group_by=month`, `operation_type=income`, `business_type=B2B\|B2C`, `start_date`, `end_date` | Monthly income summary; grand total computed client-side via `reduce` |

## Files Changed

| File | Change |
|---|---|
| `frontend/src/lib/financial-types.ts` | Added `TopCategoryItem` interface |
| `frontend/src/components/dashboard/b2b-b2c-view.tsx` | **New component** — date filters, 2× `CategoryTable`, bar chart, 4 parallel fetches |
| `frontend/src/components/dashboard/dashboard-header.tsx` | Added `children` prop to render nav tabs inside the header |
| `frontend/src/App.tsx` | Added `view` state (`'dashboard' \| 'b2b-b2c'`), tab buttons, conditional rendering of `<B2bB2cView>` vs dashboard sections |

## Edge Cases

- **API failure on one or more calls:** The `.catch()` silently clears all four state arrays to empty, so tables/chart show empty states — no error banner.
- **Empty data for segment:** If a business type has no income in the period, its table shows the empty-state message and the bar chart renders the other segment at full height.
- **Both segments empty:** The chart renders a centered "No data available" message instead of a zero-height bar chart.
- **Date synchronization:** The view has its own `startDate`/`endDate` state. It syncs from `globalStartDate`/`globalEndDate` props via `useEffect` (only when the prop value is not `undefined`), so the parent can push date changes without overwriting local edits.
- **Very long category names:** The table uses `capitalize` on category names and `overflow-x-auto` on the container to handle overflow gracefully.
- **Loading state isolation:** A single `loading` boolean controls all four skeleton areas, so the first Promise to resolve doesn't cause partial rendering.
