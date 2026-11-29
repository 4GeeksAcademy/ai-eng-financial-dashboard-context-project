# Frontend Specifications - Complete Index

**Last Updated**: 2026-11-29  
**Status**: ✅ Complete  
**Version**: 1.0

---

## 📋 Table of Contents

This directory contains comprehensive specifications for implementing the Financial Dashboard frontend. It is organized into three main categories:

### 1. **API Integration** (`api/`)
   - Specification: [`FINANCIAL-METRICS-API.md`](api/FINANCIAL-METRICS-API.md)
   - Covers all 7 backend endpoints and their data models
   - Integration guidelines for the frontend

### 2. **Vue Components** (`components/`)
   - Specification: [`COMPONENTS.md`](components/COMPONENTS.md)
   - Detailed component hierarchy and designs
   - Props, emits, and usage examples
   - Three main feature components plus shared components

### 3. **State Management** (`state-management/`)
   - Specification: [`PINIA-STORE.md`](state-management/PINIA-STORE.md)
   - Pinia store design and implementation
   - API client service layer
   - TypeScript types and interfaces

---

## 🎯 Three Main Functionalities

### 1. B2B Metrics Dashboard
**Purpose**: Track and analyze Business-to-Business financial operations

**Key Components**:
- `B2BMetricsDashboard.vue` - Main dashboard view
- `FilterBar.vue` - Date range and category filters
- `MetricCard.vue` - KPI cards (Total Income, Outcome, Net Profit, Count)
- `SummaryChart.vue` - Time-series visualization
- `TransactionsTable.vue` - Detailed transaction list
- `TopCategoriesTable.vue` - Spending breakdown by category

**API Endpoints Used**:
- `GET /api/metrics/b2b` - Fetch B2B transactions
- `GET /api/metrics/summary` - Fetch aggregated B2B metrics
- `GET /api/metrics/categories/top` - Top B2B spending categories
- `GET /api/metrics/facets` - Filter options

**Data Flow**:
```
User Interacts → FilterBar
                    ↓
           setFilters() in Pinia Store
                    ↓
           fetchB2BMetrics() + fetchSummary()
                    ↓
           API Requests (B2B data)
                    ↓
           Store Updates State
                    ↓
           Components Re-render
```

---

### 2. B2C Metrics Dashboard
**Purpose**: Track and analyze Business-to-Consumer financial operations

**Key Components**:
- `B2CMetricsDashboard.vue` - Main dashboard view
- (Reuses same shared components as B2B: FilterBar, MetricCard, SummaryChart, etc.)

**API Endpoints Used**:
- `GET /api/metrics/b2c` - Fetch B2C transactions
- `GET /api/metrics/summary` - Fetch aggregated B2C metrics
- `GET /api/metrics/categories/top` - Top B2C spending categories
- `GET /api/metrics/facets` - Filter options

**Key Difference from B2B**:
- Uses `fetchB2CMetrics()` instead of `fetchB2BMetrics()`
- UI/UX is identical, but data is B2C-specific
- Can be displayed side-by-side for comparison

---

### 3. Period Comparison Widget
**Purpose**: Compare financial performance between two periods

**Key Components**:
- `ComparisonWidget.vue` - Main comparison view
- `PeriodSelector.vue` - Date range pickers for current/previous period
- `ComparisonCard.vue` - KPI cards showing current, previous, delta
- `TrendIndicator.vue` - Visual indicators (↑ ↓) for performance

**API Endpoints Used**:
- `GET /api/metrics/comparison` - Fetch comparison metrics

**Key Features**:
- Automatically calculates previous period of equal duration
- Shows absolute change (`delta_abs`) and percentage change (`delta_pct`)
- Color-coded trend indicators (green for positive, red for negative)
- Optional filtering by business type (B2B or B2C)

**Example Use Case**:
```
User Selects: Sep 1 - Oct 31, 2026
System Automatically Calculates: Jul 1 - Aug 31, 2026 (previous period)
API Returns:
  - Current Period Net: +461,409.77
  - Previous Period Net: +34,604.84
  - Change: +426,804.93 (↑1233.37%)
```

---

## 🏗️ Component Architecture

### Component Hierarchy

```
App Root
└── Layout
    └── MainContent
        ├── DashboardPage (or ComparisonPage, etc.)
        │
        ├── B2BMetricsDashboard
        │   ├── MetricsHeader
        │   ├── FilterBar
        │   ├── MetricsGrid
        │   │   ├── MetricCard (Income)
        │   │   ├── MetricCard (Outcome)
        │   │   ├── MetricCard (Net Profit)
        │   │   └── MetricCard (Transaction Count)
        │   ├── SummaryChart
        │   ├── TransactionsTable
        │   └── TopCategoriesTable
        │
        ├── B2CMetricsDashboard
        │   └── (identical structure to B2B)
        │
        └── ComparisonWidget
            ├── PeriodSelector
            ├── MetricsGrid
            │   ├── ComparisonCard (Current Period)
            │   ├── ComparisonCard (Previous Period)
            │   ├── ComparisonCard (Absolute Change)
            │   └── ComparisonCard (% Change)
            └── TrendIndicator

Shared Components:
├── FilterBar - Used by B2B and B2C dashboards
├── MetricCard - Used by B2B, B2C dashboards and comparison
├── SummaryChart - Used by B2B and B2C dashboards
├── MetricsHeader - Used by all dashboards
├── MetricsGrid - Layout wrapper
└── DateRangePicker - Used in filters and comparison
```

### Component Reusability

| Component | Used In | Count |
|-----------|---------|-------|
| `FilterBar` | B2B, B2C dashboards | 2 |
| `MetricCard` | B2B, B2C, Comparison | 3 |
| `MetricsGrid` | B2B, B2C, Comparison | 3 |
| `SummaryChart` | B2B, B2C dashboards | 2 |
| `DateRangePicker` | Filters, Comparison selector | 2 |

---

## 🗄️ State Management Architecture

### Pinia Store: `metricsStore`

**Responsibilities**:
1. Store all API data (transactions, summaries, comparisons)
2. Manage filter state
3. Handle loading and error states
4. Provide computed properties for components
5. Coordinate API calls

**State Sections**:

| Section | Type | Purpose |
|---------|------|---------|
| **B2B Data** | Ref | B2B transactions, summary, top categories |
| **B2C Data** | Ref | B2C transactions, summary, top categories |
| **Comparison Data** | Ref | Period comparison metrics |
| **Shared Data** | Ref | Facets (filter options) |
| **UI State** | Ref | Loading flags and error messages |
| **Filters** | Ref | Current filter values (date range, category, etc.) |

**Key Actions**:

| Action | Purpose | Called By |
|--------|---------|-----------|
| `fetchB2BMetrics()` | Fetch B2B transactions | B2B Dashboard |
| `fetchB2CMetrics()` | Fetch B2C transactions | B2C Dashboard |
| `fetchComparison()` | Fetch comparison metrics | Comparison Widget |
| `fetchSummary()` | Fetch aggregated summary | B2B/B2C Dashboards |
| `fetchFacets()` | Fetch filter options | App Init |
| `fetchTopCategories()` | Fetch top categories | B2B/B2C Dashboards |
| `setFilters()` | Update filter state | FilterBar |
| `resetFilters()` | Clear all filters | FilterBar Reset Button |

**Key Getters**:

| Getter | Returns | Usage |
|--------|---------|-------|
| `b2bMetricsSummary` | Aggregated B2B metrics | B2B Dashboard KPIs |
| `b2cMetricsSummary` | Aggregated B2C metrics | B2C Dashboard KPIs |
| `comparisonTrend` | Trend analysis of comparison | Comparison Widget |
| `isLoading` | Whether any request is pending | Loading spinners |
| `hasError` | Whether any error occurred | Error displays |

---

## 🔄 Data Flow Examples

### Example 1: B2B Dashboard Filter Update

```
User Changes Date Range in FilterBar
  ↓
FilterBar emits 'update-filters' event
  ↓
B2BMetricsDashboard receives event
  ↓
Calls: metricsStore.setFilters({ startDate: '2026-01-01', endDate: '2026-01-31' })
  ↓
Calls: metricsStore.fetchB2BMetrics()
  ↓
Store Action:
  - Sets loading.b2bMetrics = true
  - Calls API: GET /api/metrics/b2b?start_date=2026-01-01&end_date=2026-01-31
  - Updates b2bTransactions with API response
  - Also calls fetchSummary('B2B')
  - Sets loading.b2bMetrics = false
  ↓
Components automatically re-render (computed properties update)
  ↓
TransactionsTable displays filtered data
SummaryChart updates with new chart data
MetricCard shows updated summary metrics
```

### Example 2: Comparison Widget Usage

```
User Selects Date Range in PeriodSelector
  ↓
ComparisonWidget calculates:
  - currentPeriod: Sep 1 - Oct 31
  - previousPeriod: Jul 1 - Aug 31 (auto-calculated)
  ↓
Calls: metricsStore.fetchComparison({
  start_date: '2026-09-01',
  end_date: '2026-10-31'
})
  ↓
Store Action:
  - Sets loading.comparison = true
  - Calls API: GET /api/metrics/comparison?start_date=2026-09-01&end_date=2026-10-31
  - Updates comparison with API response
  - Sets loading.comparison = false
  ↓
Computed getter comparisonTrend updates:
  - Determines trend direction (up/down)
  - Formats percentage change
  - Prepares data for display
  ↓
ComparisonCard components re-render with:
  - Current period: 461,409.77
  - Previous period: 34,604.84
  - Absolute change: 426,804.93 ↑
  - Percentage change: 1233.37% ↑
```

---

## 📡 API Integration Summary

### Endpoints Used by Each Feature

**B2B Metrics Dashboard**:
- `GET /api/metrics/b2b` ✓
- `GET /api/metrics/summary` ✓
- `GET /api/metrics/categories/top` ✓
- `GET /api/metrics/facets` ✓

**B2C Metrics Dashboard**:
- `GET /api/metrics/b2c` ✓
- `GET /api/metrics/summary` ✓
- `GET /api/metrics/categories/top` ✓
- `GET /api/metrics/facets` ✓

**Comparison Widget**:
- `GET /api/metrics/comparison` ✓

**Other Endpoints** (Future Use):
- `GET /api/metrics/alerts` - Spending anomalies
- `GET /api/metrics` - Generic metrics with multi-business-type filtering
- `GET /health` - Health check

---

## 🛠️ Implementation Checklist

### Phase 1: Setup & Infrastructure
- [ ] Create Pinia store (`metricsStore.ts`)
- [ ] Create API client (`api/metricsApi.ts`)
- [ ] Create TypeScript types (`types/metrics.ts`)
- [ ] Set up environment variables (`VITE_API_BASE_URL`)

### Phase 2: Shared Components
- [ ] Create `FilterBar.vue`
- [ ] Create `MetricCard.vue`
- [ ] Create `MetricsHeader.vue`
- [ ] Create `MetricsGrid.vue`
- [ ] Create `DateRangePicker.vue`

### Phase 3: Visualization Components
- [ ] Create `SummaryChart.vue` (using Chart.js or similar)
- [ ] Create `TransactionsTable.vue`
- [ ] Create `TopCategoriesTable.vue`

### Phase 4: Dashboard Components
- [ ] Create `B2BMetricsDashboard.vue`
- [ ] Create `B2CMetricsDashboard.vue`
- [ ] Wire to Pinia store
- [ ] Test with real API data

### Phase 5: Comparison Feature
- [ ] Create `ComparisonWidget.vue`
- [ ] Create `ComparisonCard.vue`
- [ ] Create `PeriodSelector.vue`
- [ ] Wire to Pinia store

### Phase 6: Testing & Polish
- [ ] Unit tests for all components
- [ ] Integration tests for store
- [ ] E2E tests for user workflows
- [ ] Error handling improvements
- [ ] Loading state improvements
- [ ] Accessibility audit

---

## 📚 File Organization

```
frontend/
├── specs/                              (This directory)
│   ├── README.md
│   ├── INDEX.md                        (You are here)
│   │
│   ├── api/
│   │   ├── FINANCIAL-METRICS-API.md   ← Full API specification
│   │   └── API-CLIENT.md              (to be created)
│   │
│   ├── components/
│   │   ├── COMPONENTS.md              ← Component hierarchy & specs
│   │   └── STYLING.md                 (to be created)
│   │
│   └── state-management/
│       ├── PINIA-STORE.md             ← Store implementation guide
│       └── TESTING.md                 (to be created)
│
├── src/
│   ├── components/
│   │   ├── dashboards/
│   │   │   ├── B2BMetricsDashboard.vue
│   │   │   ├── B2CMetricsDashboard.vue
│   │   │   └── ComparisonWidget.vue
│   │   ├── common/
│   │   │   ├── FilterBar.vue
│   │   │   ├── MetricCard.vue
│   │   │   ├── MetricsHeader.vue
│   │   │   ├── MetricsGrid.vue
│   │   │   └── DateRangePicker.vue
│   │   ├── charts/
│   │   │   └── SummaryChart.vue
│   │   └── tables/
│   │       ├── TransactionsTable.vue
│   │       └── TopCategoriesTable.vue
│   │
│   ├── stores/
│   │   └── metricsStore.ts
│   │
│   ├── api/
│   │   └── metricsApi.ts
│   │
│   └── types/
│       └── metrics.ts
```

---

## 🔗 Related Documentation

- **API Docs**: http://localhost:8000/docs (Swagger UI)
- **OpenAPI Spec**: http://localhost:8000/openapi.json
- **Backend Repository**: `/workspaces/financial-dashboard-context-project-Cristian87-tech/backend/`
- **Project Memory Bank**: `memory-bank/`
- **Project Rules**: `.agents/rules/`

---

## 📝 Notes

### Design Principles
1. **Composability**: Components should be small and reusable
2. **Type Safety**: Use TypeScript for all components and store
3. **Separation of Concerns**: API logic in service, state in Pinia, UI in components
4. **Testability**: Each component should be independently testable
5. **Performance**: Use computed properties, lazy load non-critical data, cache facets

### Performance Considerations
- Facets are cached for 1 hour (rarely change)
- Transactions/Summary are fetched fresh on filter changes
- Use virtual scrolling for large transaction tables
- Debounce filter inputs to avoid excessive API calls
- Consider pagination for transaction lists

### Error Handling
- All API errors are caught and stored in `store.error`
- Components check for errors and display user-friendly messages
- Users can retry failed requests
- Errors are cleared when new data is fetched

### Future Enhancements
- [ ] Export to CSV/Excel
- [ ] Advanced filtering (multiple categories, date presets)
- [ ] Custom date range presets (Last 7 days, Last month, YTD, etc.)
- [ ] Budget vs Actual comparison
- [ ] Forecast models
- [ ] Real-time data updates (WebSocket)
- [ ] Dashboard customization (widget drag-and-drop)

---

## ✅ Sign-Off

**Specification Status**: ✅ Complete  
**Version**: 1.0  
**Last Updated**: 2026-11-29  
**Author**: AI Assistant  
**Reviewed By**: [To be filled]  

**Next Steps**:
1. Review this specification with the team
2. Begin implementation with Phase 1 (Setup & Infrastructure)
3. Create additional detailed specs as needed (STYLING.md, TESTING.md, API-CLIENT.md)
4. Update this index as new files are created
