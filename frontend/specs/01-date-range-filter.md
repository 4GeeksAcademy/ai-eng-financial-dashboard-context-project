# Spec 01 — Date Range Filter on Main Dashboard

## Motivation

The finance team needs to focus on specific periods without seeing all historical data at once. Adding a date range filter allows users to narrow down KPIs, charts, and alerts to a concrete window of time.

## Acceptance Criteria

1. Two `<input type="date">` fields are displayed at the top of the dashboard, labelled **"Start date"** and **"End date"**.
2. Both fields are optional. When empty, the dashboard shows all available data.
3. When a user picks a start date and/or end date, the following are re-fetched with the corresponding query parameters:
   - `GET /api/metrics?start_date=…&end_date=…`
   - `GET /api/metrics/alerts?threshold=…&start_date=…&end_date=…`
4. The period badge next to the title updates dynamically:
   - Both dates set → `"YYYY-MM-DD — YYYY-MM-DD"`
   - Only start → `"From YYYY-MM-DD"`
   - Only end → `"Until YYYY-MM-DD"`
   - Neither set → `"{min_date} — {max_date}"` (from facets)
5. A text hint `"Available range: {min} — {max}"` is shown next to the inputs, fetched once from `GET /api/metrics/facets`.
6. The dashboard shows a loading state while data is being fetched after a date change.
7. If the API returns an error, the existing error banner is displayed; the previous data remains visible.

## UI / Layout

- Date inputs are placed in a new row **below** the title + badge row, inside `DashboardHeader`.
- On mobile: inputs stack vertically.
- On `sm+`: inputs appear in a horizontal row, aligned at the bottom with the hint text.
- Styling matches the existing design system: `border-border`, `bg-card`, `focus:ring-ring`, etc.

## Data Flow

```
User picks date → setStartDate / setEndDate
       ↓
useEffect triggers loadData (useCallback)
       ↓
fetchFinancialData(startDate?, endDate?)
       ↓
GET /api/metrics?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
       ↓
computeKPIs() + computeMonthlyData() → re-render
       ↓
loadAlerts also re-fires with same dates
```

## Endpoints Used

| Endpoint | Params | Purpose |
|---|---|---|
| `GET /api/metrics/facets` | *(none)* | Get available `min_date` / `max_date` once on mount |
| `GET /api/metrics` | `start_date`, `end_date` (optional) | Fetch filtered movements |

## Files Changed

| File | Change |
|---|---|
| `frontend/src/lib/financial-types.ts` | Added `MetricsFacets` interface |
| `frontend/src/App.tsx` | Added `fetchFacets()`, `facets` state, `startDate`/`endDate` state, `loadData` depends on dates, passes date props to header |
| `frontend/src/components/dashboard/dashboard-header.tsx` | Added date input fields, date range hint, new props `dateRange`, `startDate`, `endDate`, `onStartDateChange`, `onEndDateChange` |

## Edge Cases

- **Empty values:** Sending no `start_date` / `end_date` returns all 360 movements (backward compatible).
- **Invalid dates:** The `<input type="date">` browser control prevents non-date input; the API returns 422 for malformed values.
- **Facets fetch fails:** The dashboard works without the hint text (silent catch).
- **Rapid changes:** Each keystroke in the date input triggers a refetch — this is acceptable because the date picker only fires `onChange` when the user confirms a value, not on every keystroke.
