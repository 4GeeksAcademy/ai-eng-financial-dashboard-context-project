# Spec 02 — Anomaly Alerts Table

## Motivation

Finance analysts need to quickly spot periods where expenses spiked unexpectedly. A dedicated table highlights these anomalies and lets the user control the sensitivity threshold.

## Acceptance Criteria

1. A table titled **"Anomaly Alerts"** is rendered **below** the two charts (Income vs Outcome and Profit Margin %).
2. The table has four columns:
   - **Period** — the time period identifier (e.g. `"2024-03"`)
   - **Outcome total** — total expenses for that period (formatted as currency)
   - **Baseline avg.** — rolling average of the 3 previous periods (formatted as currency)
   - **Increase** — percentage increase relative to the baseline, displayed as a red badge (e.g. `+45.3%`)
3. A numeric input labelled **"Threshold:"** is placed in the table header, allowing a value between `0.01` and `1.0` (step `0.05`, default `0.3`).
4. The displayed value is mirrored as a percentage in parentheses next to the input (e.g. `(30.0%)`).
5. Changing the threshold re-fetches the alerts from the API and updates the table.
6. The table respects the global date range filter from Spec 01 — if a date range is active, `start_date` and `end_date` are passed to the alerts endpoint.
7. **Empty state:** When no anomalies are found for the current threshold, the table must display a **visible** empty state with:
   - A centered icon (`AlertTriangle` in a circle)
   - The message "No anomalies detected"
   - A hint: "All periods are within the {threshold} threshold. Try lowering the threshold or expanding the date range."
8. **Loading state:** Three skeleton rows are shown while fetching.

## UI / Layout

- The component is a `<Card>` matching the existing dashboard card style (`border-border/60`).
- The threshold input is an `<input type="number">` with the same styling as the date inputs.
- The table uses a standard `<table>` element with `overflow-x-auto` for responsive scrolling.
- The increase column uses a `<span>` with `bg-destructive/10` and `text-destructive` classes for the badge.

## Data Flow

```
User changes threshold or date range
       ↓
useEffect triggers loadAlerts (useCallback)
       ↓
fetchAlerts(threshold, startDate?, endDate?)
       ↓
GET /api/metrics/alerts?threshold=0.2&start_date=…&end_date=…
       ↓
setAlerts(response) → re-render table
```

## Endpoints Used

| Endpoint | Params | Purpose |
|---|---|---|
| `GET /api/metrics/alerts` | `threshold` (default 0.3), `start_date`, `end_date`, `group_by=month` | Fetch anomaly alerts |

## Files Changed

| File | Change |
|---|---|
| `frontend/src/lib/financial-types.ts` | Added `MetricsAlert` interface |
| `frontend/src/components/dashboard/alerts-table.tsx` | New component — table, threshold input, loading/empty/data states |
| `frontend/src/App.tsx` | Added `fetchAlerts()`, `alerts`/`alertsThreshold`/`alertsLoading` states, `loadAlerts` effect, renders `<AlertsTable>` |

## Edge Cases

- **Threshold out of range:** The input enforces `min=0.01` and `max=1.0` natively; the `onChange` handler also clamps the value.
- **API fails:** The catch block sets `alerts = []`, so the table shows the empty state silently — no error banner.
- **No data for period:** If the date range yields no movements, the alerts endpoint returns an empty list; the table shows the empty state.
- **First month has no baseline:** The backend algorithm (`detect_outcome_alerts`) starts comparing from the second period onward, so the first period is never an alert.
