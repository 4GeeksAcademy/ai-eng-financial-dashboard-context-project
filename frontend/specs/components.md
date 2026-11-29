# Frontend Component Specifications

**Date**: 2026-11-29  
**Branch**: `feature/frontend-specs`  
**Status**: ✅ Complete and ready for implementation

This document specifies all React components for the Financial Dashboard, organized by functionality.

---

## 📖 Quick Navigation

1. [B2B Dashboard](#1-b2b-metrics-dashboard)
2. [B2C Dashboard](#2-b2c-metrics-dashboard)
3. [Comparison Widget](#3-period-comparison-widget)
4. [Anomalies Dashboard](#4-anomalies-dashboard)
5. [Category Comparison](#5-category-comparison-table)
6. [Shared Components](#6-shared-components)

---

## 1️⃣ B2B Metrics Dashboard

### Component: `B2BDashboard.tsx`

**Purpose**: Display B2B financial transactions with filtering and analysis capabilities.

**Location**: `src/components/dashboards/B2BDashboard.tsx`

**Hook Dependency**: `useB2BMetrics()`

#### Props

```typescript
interface B2BDashboardProps {
  /**
   * Optional initial filters to apply on mount
   * @type B2BMetricsParams
   * @description Pre-populate filters when component loads
   * @example { category: "sales", start_date: "2026-01-01" }
   */
  initialFilters?: B2BMetricsParams;

  /**
   * Callback when user changes filters
   * @type (filters: B2BMetricsParams) => void
   * @description Called whenever user updates any filter control
   * @example (filters) => console.log("Filters changed:", filters)
   */
  onFiltersChanged?: (filters: B2BMetricsParams) => void;

  /**
   * Custom CSS class for styling
   * @type string
   * @description Additional CSS classes to apply to root element
   * @example "dashboard-dark-theme"
   */
  className?: string;

  /**
   * Whether to show loading skeleton
   * @type boolean
   * @default true
   * @description Show placeholder content while data loads
   */
  showSkeleton?: boolean;
}
```

#### State Management

```typescript
// Component internal state
const [filters, setFilters] = useState<B2BMetricsParams>(initialFilters || {});
const [sortField, setSortField] = useState<string>("create_date");
const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

// From hook
const { data, loading, error } = useB2BMetrics(filters);
```

#### Structure

```
B2BDashboard
├── Header
│   └── Title: "B2B Metrics Dashboard"
│
├── FilterPanel
│   ├── DateRangeFilter
│   │   ├── StartDate picker
│   │   └── EndDate picker
│   ├── CategoryFilter (dropdown/multi-select)
│   └── OperationTypeToggle (Income / Expenses)
│
├── ActionBar
│   ├── ClearFilters button
│   ├── ExportData button (CSV/JSON)
│   └── RefreshData button
│
└── DataSection
    ├── Summary Stats
    │   ├── Total Income
    │   ├── Total Expenses (Outcome)
    │   └── Net Balance
    │
    ├── TransactionsTable
    │   ├── Columns: Date | Category | Type | Amount | Description
    │   ├── Sorting: Clickable headers
    │   ├── Pagination: 20 rows per page
    │   └── Empty state: "No transactions found"
    │
    └── ErrorBoundary
        └── Error message if data fetch fails
```

#### User Interactions

| Action | Handler | Effect |
|--------|---------|--------|
| Select date range | `handleDateChange()` | Updates `filters`, re-fetches data |
| Select category | `handleCategoryChange()` | Updates `filters`, re-fetches data |
| Toggle Income/Expenses | `handleOperationTypeChange()` | Updates `filters`, re-fetches data |
| Click table header | `handleSort()` | Updates `sortField` and `sortOrder` |
| Click "Clear Filters" | `handleClearFilters()` | Resets all filters to defaults |
| Click "Export Data" | `handleExport()` | Downloads data as CSV/JSON |
| Paginate | `handlePageChange()` | Updates offset, re-fetches data |

#### Events Emitted

```typescript
// When filters change
onFiltersChanged?.({
  start_date: "2026-01-01",
  end_date: "2026-01-31",
  category: "sales",
  operation_type: "income"
});
```

#### Loading State

```typescript
// While data is loading
<SkeletonLoader 
  rows={10}
  columns={5}
  showSkeleton={showSkeleton !== false}
/>
```

#### Error State

```typescript
// If fetch fails
<ErrorMessage 
  error={error}
  onRetry={() => refetch()}
/>
```

#### Empty State

```typescript
// If no transactions match filters
<EmptyState 
  icon="inbox"
  title="No B2B transactions found"
  description="Try adjusting your filters or date range"
/>
```

---

## 2️⃣ B2C Metrics Dashboard

### Component: `B2CDashboard.tsx`

**Purpose**: Display B2C financial transactions with filtering and analysis capabilities.

**Location**: `src/components/dashboards/B2CDashboard.tsx`

**Hook Dependency**: `useB2CMetrics()`

#### Props

```typescript
interface B2CDashboardProps {
  /**
   * Optional initial filters to apply on mount
   * @type B2CMetricsParams
   * @description Pre-populate filters when component loads
   * @example { operation_type: "outcome", end_date: "2026-10-31" }
   */
  initialFilters?: B2CMetricsParams;

  /**
   * Callback when user changes filters
   * @type (filters: B2CMetricsParams) => void
   * @description Called whenever user updates any filter control
   * @example (filters) => console.log("Filters changed:", filters)
   */
  onFiltersChanged?: (filters: B2CMetricsParams) => void;

  /**
   * Custom CSS class for styling
   * @type string
   * @description Additional CSS classes to apply to root element
   * @example "dashboard-light-theme"
   */
  className?: string;

  /**
   * Whether to show loading skeleton
   * @type boolean
   * @default true
   * @description Show placeholder content while data loads
   */
  showSkeleton?: boolean;
}
```

#### State Management

```typescript
// Component internal state (identical to B2BDashboard)
const [filters, setFilters] = useState<B2CMetricsParams>(initialFilters || {});
const [sortField, setSortField] = useState<string>("create_date");
const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

// From hook
const { data, loading, error } = useB2CMetrics(filters);
```

#### Structure

```
B2CDashboard
├── Header
│   └── Title: "B2C Metrics Dashboard"
│
├── FilterPanel (identical to B2B)
│   ├── DateRangeFilter
│   ├── CategoryFilter
│   └── OperationTypeToggle
│
├── ActionBar (identical to B2B)
│   ├── ClearFilters button
│   ├── ExportData button
│   └── RefreshData button
│
└── DataSection (identical to B2B)
    ├── Summary Stats
    ├── TransactionsTable
    └── ErrorBoundary
```

#### Differences from B2B

| Aspect | B2B | B2C |
|--------|-----|-----|
| **Endpoint** | `/api/metrics/b2b` | `/api/metrics/b2c` |
| **Data filtered by** | B2B transactions only | B2C transactions only |
| **Target audience** | Business-to-business sales | Consumer sales |
| **UI styling** | May differ (branding) | May differ (branding) |
| **Summary metrics** | B2B income/outcome | B2C income/outcome |

---

## 3️⃣ Period Comparison Widget

### Component: `ComparisonWidget.tsx`

**Purpose**: Show period-over-period performance comparison with growth/decline metrics.

**Location**: `src/components/widgets/ComparisonWidget.tsx`

**Hook Dependency**: `useMetricsComparison()`

#### Props

```typescript
interface ComparisonWidgetProps {
  /**
   * Required: Start date of current period
   * @type string
   * @format YYYY-MM-DD
   * @description Beginning of the period to analyze
   * @example "2026-07-01"
   */
  startDate: string;

  /**
   * Required: End date of current period
   * @type string
   * @format YYYY-MM-DD
   * @description End of the period to analyze
   * @example "2026-09-30"
   */
  endDate: string;

  /**
   * Optional: Business type to filter by
   * @type BusinessType
   * @valid "B2B" | "B2C"
   * @description Filter comparison to specific business type
   * @example "B2B"
   * @default undefined (both B2B and B2C combined)
   */
  businessType?: BusinessType;

  /**
   * Optional: Custom title
   * @type string
   * @description Override default title "Period Comparison"
   * @example "Q3 vs Q2 Performance"
   */
  title?: string;

  /**
   * Callback when comparison period changes
   * @type (params: ComparisonParams) => void
   * @description Called when user updates date range or business type
   * @example (params) => console.log("New comparison:", params)
   */
  onComparisonChanged?: (params: ComparisonParams) => void;

  /**
   * Custom CSS class for styling
   * @type string
   * @description Additional CSS classes to apply
   * @example "widget-compact"
   */
  className?: string;
}
```

#### State Management

```typescript
// From hook - single MetricsComparison object
const { data, loading, error } = useMetricsComparison({
  start_date: startDate,
  end_date: endDate,
  business_type: businessType
});

// data shape:
// {
//   current_period: 461409.77,
//   previous_period: 34604.84,
//   delta_abs: 426804.93,
//   delta_pct: 1233.37
// }
```

#### Structure

```
ComparisonWidget
├── Header
│   └── Title: "Period Comparison" (or custom title)
│
├── PeriodSelector (optional)
│   ├── Date range picker or preset buttons
│   └── Business type selector (B2B/B2C/Both)
│
├── MetricsCards (main content)
│   ├── CurrentPeriodCard
│   │   ├── Label: "Current Period"
│   │   ├── Value: $461,409.77 (formatted)
│   │   └── Subtext: "Sep 1 - Oct 31, 2026"
│   │
│   ├── PreviousPeriodCard
│   │   ├── Label: "Previous Period"
│   │   ├── Value: $34,604.84 (formatted)
│   │   └── Subtext: "Jul 1 - Aug 31, 2026"
│   │
│   └── ComparisonCard
│       ├── DeltaAbsolute
│       │   ├── Arrow icon (↑ green or ↓ red)
│       │   ├── Value: +$426,804.93
│       │   └── Badge: "GROWTH"
│       │
│       └── DeltaPercent
│           ├── Percentage: +1233.37%
│           ├── Color: Green (positive) or Red (negative)
│           └── Trend indicator chart
│
└── ErrorBoundary
    └── Error message if data fetch fails
```

#### Visual States

```typescript
// Growth state (positive delta)
{
  deltaAbs: 426804.93,
  deltaPct: 1233.37,
  trend: "up",
  arrowColor: "green",
  badgeText: "GROWTH",
  badgeColor: "success"
}

// Decline state (negative delta)
{
  deltaAbs: -40000.00,
  deltaPct: -50.0,
  trend: "down",
  arrowColor: "red",
  badgeText: "DECLINE",
  badgeColor: "danger"
}

// No previous data (delta_pct is null)
{
  deltaAbs: 100000.00,
  deltaPct: null,
  trend: "neutral",
  badgeText: "NEW DATA",
  badgeColor: "info"
}
```

#### User Interactions

| Action | Handler | Effect |
|--------|---------|--------|
| Change date range | `handleDateRangeChange()` | Updates params, calls `useMetricsComparison()` |
| Select business type | `handleBusinessTypeChange()` | Updates params, re-fetches data |
| Click refresh | `handleRefresh()` | Re-fetches data with current params |

#### Loading State

```typescript
<CardSkeleton 
  count={3}
  showAnimation={true}
/>
```

#### Error State

```typescript
<AlertBox 
  type="error"
  title="Failed to load comparison"
  message={error.message}
  action={{ label: "Retry", onClick: () => refetch() }}
/>
```

---

## 4️⃣ Anomalies Dashboard

### Component: `AnomaliesDashboard.tsx`

**Purpose**: Display detected financial anomalies/alerts in a sortable, filterable table.

**Location**: `src/components/dashboards/AnomaliesDashboard.tsx`

**Hook Dependency**: `useAlerts()` (custom hook to be created)

#### Props

```typescript
interface AnomaliesDashboardProps {
  /**
   * Optional initial filters
   * @type Partial<AlertsParams>
   * @description Pre-populate filters when component loads
   * @example { severity_threshold: "high", limit: 50 }
   */
  initialFilters?: Partial<AlertsParams>;

  /**
   * Callback when alerts are displayed
   * @type (alerts: AlertEntry[]) => void
   * @description Called when alert list is loaded
   */
  onAlertsLoaded?: (alerts: AlertEntry[]) => void;

  /**
   * Custom CSS class
   * @type string
   */
  className?: string;
}
```

#### State Management

```typescript
const [filters, setFilters] = useState<AlertsParams>({
  severity_threshold: "medium",
  limit: 50,
  offset: 0,
  ...initialFilters
});

const [selectedAlerts, setSelectedAlerts] = useState<string[]>([]);

// From hook
const { data, loading, error, refetch } = useAlerts(filters);
// data shape: AlertsResponse { alerts: AlertEntry[], total_count, ... }
```

#### Structure

```
AnomaliesDashboard
├── Header
│   └── Title: "Financial Anomalies"
│
├── FilterPanel
│   ├── SeverityThresholdFilter
│   │   └── Radio buttons: Low | Medium | High | Critical
│   ├── DateRangeFilter
│   ├── CategoryFilter
│   ├── BusinessTypeFilter
│   └── ClearFilters button
│
├── ActionBar
│   ├── Alert count badge: "24 alerts"
│   ├── ExportAlertsButton
│   └── RefreshButton
│
└── AlertsTable
    ├── Columns:
    │   ├── [ ] (checkbox)
    │   ├── Date (sortable)
    │   ├── Category (sortable)
    │   ├── Business Type
    │   ├── Severity (color-coded badge)
    │   ├── Message (description)
    │   ├── Amount (sortable)
    │   └── Actions (dismiss, details)
    │
    ├── Row styling:
    │   ├── Critical: Red background
    │   ├── High: Orange background
    │   ├── Medium: Yellow background
    │   └── Low: Blue background
    │
    ├── Sorting: Clickable headers
    ├── Pagination: 20 rows per page
    │
    └── Empty state: "No anomalies detected"
```

#### Severity Color Mapping

| Severity | Color | Hex | Icon |
|----------|-------|-----|------|
| **Critical** | Red | #DC3545 | ⚠️ |
| **High** | Orange | #FFC107 | ⚠️ |
| **Medium** | Yellow | #FFC107 | ⚠️ |
| **Low** | Blue | #17A2B8 | ℹ️ |

#### Table Row Example

```
[✓] | 2026-10-15 | suppliers | B2B | CRITICAL | Unusual spike in supplier payments | $45,230.00 | [Dismiss] [Details]
```

---

## 5️⃣ Category Comparison Table

### Component: `CategoryComparisonTable.tsx`

**Purpose**: Compare category performance side-by-side across B2B and B2C.

**Location**: `src/components/tables/CategoryComparisonTable.tsx`

**Hook Dependency**: `useTopCategories()` (custom hook to be created)

#### Props

```typescript
interface CategoryComparisonTableProps {
  /**
   * Optional initial filters
   * @type Partial<TopCategoriesParams>
   * @description Pre-populate filters when component loads
   * @example { operation_type: "income", limit: 10 }
   */
  initialFilters?: Partial<TopCategoriesParams>;

  /**
   * Custom title
   * @type string
   * @description Override default title
   * @example "Top 10 Categories by B2C"
   */
  title?: string;

  /**
   * Callback when category is selected
   * @type (category: Category) => void
   * @description Called when user clicks on a category row
   */
  onCategorySelected?: (category: Category) => void;

  /**
   * Custom CSS class
   * @type string
   */
  className?: string;
}
```

#### State Management

```typescript
const [filters, setFilters] = useState<TopCategoriesParams>({
  limit: 10,
  sort_by: "total_net",
  offset: 0,
  ...initialFilters
});

// From hook
const { data, loading, error } = useTopCategories(filters);
// data shape: TopCategoriesResponse { categories: CategoryEntry[], summary, ... }
```

#### Structure

```
CategoryComparisonTable
├── Header
│   └── Title: "Category Comparison" (or custom)
│
├── FilterPanel
│   ├── OperationTypeFilter (All / Income / Outcomes)
│   ├── SortByDropdown
│   │   └── Options: B2B Net | B2C Net | Total | Variance | Category
│   ├── LimitSelector (5, 10, 20, 50)
│   └── ClearFilters button
│
├── SummaryStats
│   ├── Total B2B Net: $XXX,XXX.XX
│   ├── Total B2C Net: $XXX,XXX.XX
│   ├── Overall Net: $XXX,XXX.XX
│   ├── Top Category: "sales"
│   └── Bottom Category: "administrative"
│
└── ComparisonTable
    ├── Columns:
    │   ├── Category (sortable, clickable)
    │   ├── B2B Income (sortable)
    │   ├── B2B Outcome (sortable)
    │   ├── B2B Net (sortable, highlighted)
    │   ├── B2C Income (sortable)
    │   ├── B2C Outcome (sortable)
    │   ├── B2C Net (sortable, highlighted)
    │   ├── B2B Count (transaction count)
    │   ├── B2C Count (transaction count)
    │   ├── Variance % (sortable, color-coded)
    │   └── Trend (↑ ↓ → icon)
    │
    ├── Row highlighting:
    │   ├── B2B Net column: Green (positive) / Red (negative)
    │   ├── B2C Net column: Green (positive) / Red (negative)
    │   └── Variance: Green (B2B favorable) / Red (B2C favorable)
    │
    ├── Sorting: Multi-click to cycle direction
    ├── Pagination: 10 rows per page
    │
    └── Empty state: "No categories found"
```

#### Table Row Example

```
| Category | B2B Income | B2B Outcome | B2B Net | B2C Income | B2C Outcome | B2C Net | B2B # | B2C # | Variance | Trend |
|----------|------------|------------|---------|------------|------------|---------|-------|-------|----------|-------|
| sales    | $500K      | $50K       | $450K   | $300K      | $30K       | $270K   | 125   | 95    | +66.7%   | ↑     |
```

#### Trend Indicators

| Trend | Icon | Meaning |
|-------|------|---------|
| **up** | ↑ | B2B outperforming B2C |
| **down** | ↓ | B2C outperforming B2B |
| **neutral** | → | Performance parity |

---

## 6️⃣ Shared Components

### Component: `DateRangeFilter.tsx`

**Purpose**: Reusable date range picker component.

**Location**: `src/components/filters/DateRangeFilter.tsx`

#### Props

```typescript
interface DateRangeFilterProps {
  /**
   * Initial start date
   * @type string
   * @format YYYY-MM-DD
   */
  startDate?: string;

  /**
   * Initial end date
   * @type string
   * @format YYYY-MM-DD
   */
  endDate?: string;

  /**
   * Callback when dates change
   * @type (startDate: string, endDate: string) => void
   */
  onChange: (startDate: string, endDate: string) => void;

  /**
   * Whether to show preset buttons
   * @type boolean
   * @default true
   * @example Shows "Last 7 days", "Last 30 days", "This month", "This year"
   */
  showPresets?: boolean;

  /**
   * Custom CSS class
   * @type string
   */
  className?: string;
}
```

---

### Component: `CategoryFilter.tsx`

**Purpose**: Reusable category selector (dropdown or multi-select).

**Location**: `src/components/filters/CategoryFilter.tsx`

#### Props

```typescript
interface CategoryFilterProps {
  /**
   * Selected category or categories
   * @type Category | Category[] | null
   */
  value?: Category | Category[] | null;

  /**
   * Whether to allow multiple selection
   * @type boolean
   * @default false
   */
  multiple?: boolean;

  /**
   * Callback when selection changes
   * @type (category: Category | Category[] | null) => void
   */
  onChange: (value: Category | Category[] | null) => void;

  /**
   * Custom CSS class
   * @type string
   */
  className?: string;
}
```

---

### Component: `OperationTypeToggle.tsx`

**Purpose**: Income/Expenses toggle or filter.

**Location**: `src/components/filters/OperationTypeToggle.tsx`

#### Props

```typescript
interface OperationTypeToggleProps {
  /**
   * Selected operation type
   * @type OperationType | null
   * @default null (shows both)
   */
  value?: OperationType | null;

  /**
   * Callback when selection changes
   * @type (type: OperationType | null) => void
   */
  onChange: (type: OperationType | null) => void;

  /**
   * Display mode
   * @type "toggle" | "buttons" | "tabs"
   * @default "toggle"
   * @description How to render the control
   */
  mode?: 'toggle' | 'buttons' | 'tabs';

  /**
   * Custom CSS class
   * @type string
   */
  className?: string;
}
```

---

### Component: `MetricsCard.tsx`

**Purpose**: Reusable card for displaying a single metric.

**Location**: `src/components/cards/MetricsCard.tsx`

#### Props

```typescript
interface MetricsCardProps {
  /**
   * Card title
   * @type string
   * @example "Total Revenue"
   */
  title: string;

  /**
   * Main value to display
   * @type number | string
   * @example 450000.00 or "$450K"
   */
  value: number | string;

  /**
   * Optional subtext
   * @type string
   * @example "Sep 1 - Oct 31, 2026"
   */
  subtitle?: string;

  /**
   * Optional comparison text
   * @type string
   * @example "+25% from last period"
   */
  comparison?: string;

  /**
   * Color theme
   * @type "success" | "danger" | "warning" | "info"
   * @default "info"
   */
  variant?: 'success' | 'danger' | 'warning' | 'info';

  /**
   * Icon name
   * @type string
   * @example "trending-up"
   */
  icon?: string;

  /**
   * Custom CSS class
   * @type string
   */
  className?: string;
}
```

---

### Component: `DataTable.tsx`

**Purpose**: Generic reusable data table with sorting, pagination, filtering.

**Location**: `src/components/tables/DataTable.tsx`

#### Props

```typescript
interface DataTableProps<T> {
  /**
   * Array of data rows
   * @type T[]
   */
  data: T[];

  /**
   * Column definitions
   * @type DataTableColumn<T>[]
   */
  columns: DataTableColumn<T>[];

  /**
   * Whether data is loading
   * @type boolean
   * @default false
   */
  loading?: boolean;

  /**
   * Error message if any
   * @type string
   * @default undefined
   */
  error?: string;

  /**
   * Rows per page
   * @type number
   * @default 20
   */
  pageSize?: number;

  /**
   * Callback for sorting
   * @type (field: string, order: "asc" | "desc") => void
   */
  onSort?: (field: string, order: 'asc' | 'desc') => void;

  /**
   * Callback for page change
   * @type (page: number) => void
   */
  onPageChange?: (page: number) => void;

  /**
   * Custom CSS class
   * @type string
   */
  className?: string;
}
```

---

## 🎨 Styling Guidelines

### Color Scheme

```css
/* Primary colors */
--primary-blue: #0066cc
--success-green: #28a745
--danger-red: #dc3545
--warning-orange: #ffc107
--info-blue: #17a2b8

/* Neutral colors */
--light-gray: #f5f5f5
--medium-gray: #999
--dark-gray: #333

/* Status-specific colors */
--income-color: #28a745 (Green)
--outcome-color: #dc3545 (Red)
--neutral-color: #6c757d (Gray)
```

### Typography

```css
/* Headings */
h1: 32px, 700 weight, 1.2 line-height
h2: 24px, 600 weight, 1.3 line-height
h3: 20px, 600 weight, 1.4 line-height

/* Body */
body: 14px, 400 weight, 1.5 line-height
small: 12px, 400 weight, 1.4 line-height
```

### Spacing

```css
/* Base unit: 8px */
xs: 4px
sm: 8px
md: 16px
lg: 24px
xl: 32px
xxl: 48px
```

---

## ✅ Implementation Checklist

### For Each Dashboard (B2B, B2C)

- [ ] Create component file `src/components/dashboards/{B2B,B2C}Dashboard.tsx`
- [ ] Accept `initialFilters` and `onFiltersChanged` props
- [ ] Create filter panel with DateRange, Category, OperationType
- [ ] Create summary stats section (Income, Outcome, Net)
- [ ] Create transactions table with sorting
- [ ] Implement pagination
- [ ] Add empty state messaging
- [ ] Add error handling and retry logic
- [ ] Add loading skeleton
- [ ] Export/Download functionality
- [ ] Unit tests for filter logic
- [ ] Integration tests with mock hook

### For Comparison Widget

- [ ] Create `src/components/widgets/ComparisonWidget.tsx`
- [ ] Accept `startDate`, `endDate`, optional `businessType`
- [ ] Display current and previous period values
- [ ] Show delta (absolute and percentage)
- [ ] Color-code positive/negative trends
- [ ] Handle null `delta_pct` case
- [ ] Add period selector (optional)
- [ ] Loading and error states
- [ ] Unit tests for calculations

### For Anomalies Dashboard

- [ ] Create `src/components/dashboards/AnomaliesDashboard.tsx`
- [ ] Create severity threshold filter
- [ ] Create alerts table with sortable columns
- [ ] Color-code severity levels
- [ ] Implement checkbox selection
- [ ] Add bulk actions (dismiss, export)
- [ ] Implement pagination
- [ ] Unit tests

### For Category Comparison

- [ ] Create `src/components/tables/CategoryComparisonTable.tsx`
- [ ] Create sort and filter controls
- [ ] Display side-by-side B2B vs B2C metrics
- [ ] Color-code positive/negative values
- [ ] Show variance percentage
- [ ] Implement pagination
- [ ] Unit tests

### For Shared Components

- [ ] Create all filter components
- [ ] Create MetricsCard component
- [ ] Create generic DataTable component
- [ ] Add TypeScript generics for reusability
- [ ] Unit tests for each

---

## 🔗 Related Documentation

- **API Types**: [api-types.ts](./api-types.ts)
- **Parameter Types**: [param-types.ts](./param-types.ts)
- **Hooks Specs**: [hooks/HOOKS-SPECS.md](./hooks/HOOKS-SPECS.md)
- **API Service Layer**: [api/API-SERVICE-LAYER.md](./api/API-SERVICE-LAYER.md)
- **Endpoints Mapping**: [api/ENDPOINTS-MAPPING.md](./api/ENDPOINTS-MAPPING.md)

---

**Status**: ✅ Complete  
**Last Updated**: 2026-11-29  
**Branch**: `feature/frontend-specs`
