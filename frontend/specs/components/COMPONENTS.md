# Vue Components Specification

**Project**: Financial Dashboard  
**Framework**: Vue 3 + Composition API  
**UI Library**: Shadcn/vue  

---

## Overview

This document specifies the Vue components needed to implement the three main functionalities:
1. **B2B Metrics Dashboard**
2. **B2C Metrics Dashboard**
3. **Period Comparison Widget**

Each component is designed to be composable, testable, and reusable across different pages and views.

---

## Component Hierarchy

```
App
├── Layout
│   ├── Sidebar
│   └── MainContent
│       ├── DashboardPage
│       │   ├── B2BMetricsDashboard
│       │   │   ├── MetricsHeader
│       │   │   ├── FilterBar
│       │   │   ├── MetricsGrid
│       │   │   │   ├── MetricCard
│       │   │   │   └── MetricCard
│       │   │   ├── TransactionsTable
│       │   │   └── SummaryChart
│       │   │
│       │   ├── B2CMetricsDashboard
│       │   │   └── (same structure as B2B)
│       │   │
│       │   └── ComparisonSection
│       │       ├── PeriodSelector
│       │       ├── ComparisonCard
│       │       └── TrendIndicator
```

---

## 1. B2B Metrics Dashboard

### Component: `B2BMetricsDashboard.vue`

**Purpose**: Main dashboard view for B2B financial metrics.

**Location**: `src/components/dashboards/B2BMetricsDashboard.vue`

**Props**: None (data sourced from Pinia store)

**Emits**: None

**Key Features**:
- Display B2B transactions filtered by date range, category, and operation type
- Show summary metrics (income, outcome, net) aggregated by time period
- Provide interactive filters for data exploration
- Display top spending categories

**Component Structure**:
```vue
<template>
  <div class="b2b-dashboard">
    <MetricsHeader title="B2B Metrics" subtitle="Business-to-Business Operations" />
    
    <FilterBar 
      :facets="facets"
      :selected-filters="selectedFilters"
      @update-filters="updateFilters"
    />
    
    <MetricsGrid>
      <MetricCard 
        title="Total Income"
        :value="summary.totalIncome"
        format="currency"
        trend="up"
      />
      <MetricCard 
        title="Total Outcome"
        :value="summary.totalOutcome"
        format="currency"
        trend="down"
      />
      <MetricCard 
        title="Net Profit"
        :value="summary.netProfit"
        format="currency"
        :trend="summary.netProfit > 0 ? 'up' : 'down'"
      />
      <MetricCard 
        title="Transaction Count"
        :value="transactions.length"
        format="number"
      />
    </MetricsGrid>
    
    <div class="charts-section">
      <SummaryChart 
        :data="chartData"
        title="Income vs Outcome Trend"
        @period-selected="handlePeriodSelected"
      />
    </div>
    
    <div class="tables-section">
      <TransactionsTable 
        :data="transactions"
        :loading="loading"
        @row-selected="handleTransactionSelected"
      />
      
      <TopCategoriesTable 
        title="Top Spending Categories"
        :data="topCategories"
        operation-type="outcome"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useMetricsStore } from '@/stores/metricsStore'

const metricsStore = useMetricsStore()
const selectedFilters = ref({
  startDate: null,
  endDate: null,
  category: null,
  operationType: null,
})
const loading = ref(false)

onMounted(async () => {
  await metricsStore.fetchB2BMetrics(selectedFilters.value)
  await metricsStore.fetchFacets()
})

const facets = computed(() => metricsStore.facets)
const transactions = computed(() => metricsStore.b2bTransactions)
const chartData = computed(() => metricsStore.b2bSummary)
const summary = computed(() => ({
  totalIncome: metricsStore.b2bSummary.reduce((sum, item) => sum + item.income, 0),
  totalOutcome: metricsStore.b2bSummary.reduce((sum, item) => sum + item.outcome, 0),
  netProfit: metricsStore.b2bSummary.reduce((sum, item) => sum + item.net, 0),
}))
const topCategories = computed(() => metricsStore.b2bTopCategories)

const updateFilters = async (newFilters) => {
  selectedFilters.value = newFilters
  loading.value = true
  await metricsStore.fetchB2BMetrics(selectedFilters.value)
  loading.value = false
}

const handlePeriodSelected = (period) => {
  // Handle period selection from chart
  console.log('Period selected:', period)
}

const handleTransactionSelected = (transaction) => {
  // Handle transaction click (open detail modal, etc.)
  console.log('Transaction selected:', transaction)
}
</script>

<style scoped>
.b2b-dashboard {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  padding: 2rem;
}

.charts-section,
.tables-section {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}
</style>
```

**Child Components Used**:
- `MetricsHeader`
- `FilterBar`
- `MetricsGrid`
- `MetricCard`
- `SummaryChart`
- `TransactionsTable`
- `TopCategoriesTable`

---

### Component: `FilterBar.vue`

**Purpose**: Reusable filter control for metrics data.

**Location**: `src/components/common/FilterBar.vue`

**Props**:
```typescript
{
  facets: MetricsFacets;           // Available filter options
  selectedFilters: {
    startDate: string | null;
    endDate: string | null;
    category: string | null;
    operationType: "income" | "outcome" | null;
    businessType?: "B2B" | "B2C" | null;
  };
  showBusinessTypeFilter?: boolean; // Default: false
}
```

**Emits**:
```typescript
{
  'update-filters': (filters: SelectedFilters) => void;
  'reset-filters': () => void;
}
```

**Features**:
- Date range picker (calendar input)
- Dropdown selectors for category and operation type
- Reset button to clear all filters
- Real-time filter updates (debounced)

**Example Usage**:
```vue
<FilterBar 
  :facets="facets"
  :selected-filters="filters"
  @update-filters="onFiltersChange"
  @reset-filters="onReset"
/>
```

---

### Component: `MetricCard.vue`

**Purpose**: Display a single metric with optional trend indicator.

**Location**: `src/components/common/MetricCard.vue`

**Props**:
```typescript
{
  title: string;
  value: number | string;
  format?: "currency" | "number" | "percent";
  trend?: "up" | "down" | "neutral";
  trendValue?: number;              // e.g., 12.5 for 12.5% increase
  unit?: string;                    // e.g., "$", "%"
  loading?: boolean;
}
```

**Example**:
```vue
<MetricCard 
  title="Total Income"
  :value="123456.78"
  format="currency"
  trend="up"
  :trend-value="15.3"
/>
```

---

### Component: `SummaryChart.vue`

**Purpose**: Render time-series chart of income vs outcome.

**Location**: `src/components/charts/SummaryChart.vue`

**Props**:
```typescript
{
  data: MetricsSummaryItem[];
  title?: string;
  chartType?: "line" | "area" | "bar";  // Default: "line"
  height?: number;                       // Default: 400
}
```

**Features**:
- Interactive line/area chart showing income and outcome over time
- Hover tooltips with exact values
- Click to select period
- Legend for income/outcome/net

**Example**:
```vue
<SummaryChart 
  :data="summaryData"
  title="Income vs Outcome Trend"
  @period-selected="handlePeriod"
/>
```

---

### Component: `TransactionsTable.vue`

**Purpose**: Display detailed transaction list.

**Location**: `src/components/tables/TransactionsTable.vue`

**Props**:
```typescript
{
  data: FinancialMovement[];
  loading?: boolean;
  sortBy?: string;                  // Default: "create_date"
  sortOrder?: "asc" | "desc";       // Default: "desc"
  pageSize?: number;                // Default: 20
}
```

**Columns**:
| Column | Type | Format |
|--------|------|--------|
| Date | string | YYYY-MM-DD |
| Amount | number | Currency |
| Type | enum | Badge (income=green, outcome=red) |
| Category | string | Text |
| Business Type | string | Badge |

**Features**:
- Sortable columns
- Pagination
- Row click handler
- Responsive design

---

### Component: `TopCategoriesTable.vue`

**Purpose**: Display top spending or earning categories.

**Location**: `src/components/tables/TopCategoriesTable.vue`

**Props**:
```typescript
{
  data: TopCategoryItem[];
  title?: string;
  operationType: "income" | "outcome";
  chartType?: "bar" | "pie";        // Default: "bar"
}
```

**Features**:
- Bar or pie chart visualization
- Shows category, operation type, and total amount
- Sortable by amount

---

## 2. B2C Metrics Dashboard

### Component: `B2CMetricsDashboard.vue`

**Location**: `src/components/dashboards/B2CMetricsDashboard.vue`

**Purpose**: B2C business operations dashboard (identical structure to B2BMetricsDashboard but filtered to B2C data).

**Key Difference**: 
- Fetches B2C data instead of B2B
- Same UI structure and components
- Reuses FilterBar, MetricCard, SummaryChart, etc.

**Example Implementation**:
```vue
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useMetricsStore } from '@/stores/metricsStore'

const metricsStore = useMetricsStore()

onMounted(async () => {
  await metricsStore.fetchB2CMetrics()
  await metricsStore.fetchFacets()
})

const transactions = computed(() => metricsStore.b2cTransactions)
const chartData = computed(() => metricsStore.b2cSummary)
// ... rest of logic similar to B2BMetricsDashboard
</script>

<template>
  <!-- Same template as B2BMetricsDashboard -->
</template>
```

---

## 3. Period Comparison Widget

### Component: `ComparisonWidget.vue`

**Purpose**: Display side-by-side comparison of two periods.

**Location**: `src/components/dashboards/ComparisonWidget.vue`

**Props**:
```typescript
{
  businessType?: "B2B" | "B2C";     // Optional: filter comparison by business type
}
```

**Features**:
- Date range selectors for current and previous period (auto-calculate)
- KPI cards showing current, previous, and delta metrics
- Trend indicator (↑ green for positive, ↓ red for negative)
- Percentage change badge

**Component Structure**:
```vue
<template>
  <div class="comparison-widget">
    <div class="period-selector">
      <div class="period">
        <label>Current Period</label>
        <DateRangePicker 
          v-model="currentPeriod"
          @change="updateComparison"
        />
      </div>
      <div class="period">
        <label>Previous Period (Auto)</label>
        <div class="readonly">{{ previousPeriodDisplay }}</div>
      </div>
    </div>
    
    <MetricsGrid>
      <ComparisonCard
        label="Current Period"
        :value="comparison.current_period"
        format="currency"
        type="current"
      />
      <ComparisonCard
        label="Previous Period"
        :value="comparison.previous_period"
        format="currency"
        type="previous"
      />
      <ComparisonCard
        label="Absolute Change"
        :value="comparison.delta_abs"
        format="currency"
        :trend="comparison.delta_abs > 0 ? 'up' : 'down'"
        type="delta"
      />
      <ComparisonCard
        label="% Change"
        :value="comparison.delta_pct"
        format="percent"
        :trend="comparison.delta_pct > 0 ? 'up' : 'down'"
        type="delta"
      />
    </MetricsGrid>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useMetricsStore } from '@/stores/metricsStore'

const metricsStore = useMetricsStore()
const currentPeriod = ref({
  startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
  endDate: new Date(),
})

const comparison = computed(() => metricsStore.comparison)

const previousPeriodDisplay = computed(() => {
  const duration = new Date(currentPeriod.value.endDate) - new Date(currentPeriod.value.startDate)
  const prevStart = new Date(new Date(currentPeriod.value.startDate) - duration)
  const prevEnd = new Date(new Date(currentPeriod.value.startDate) - 1)
  return `${prevStart.toISOString().split('T')[0]} to ${prevEnd.toISOString().split('T')[0]}`
})

const updateComparison = async () => {
  await metricsStore.fetchComparison({
    start_date: currentPeriod.value.startDate.toISOString().split('T')[0],
    end_date: currentPeriod.value.endDate.toISOString().split('T')[0],
  })
}
</script>

<style scoped>
.comparison-widget {
  display: flex;
  flex-direction: column;
  gap: 2rem;
  padding: 2rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.period-selector {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

.period {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.readonly {
  padding: 0.75rem;
  background-color: #f5f5f5;
  border-radius: 4px;
  font-size: 0.875rem;
  color: #666;
}
</style>
```

---

### Component: `ComparisonCard.vue`

**Purpose**: Display individual comparison metric.

**Location**: `src/components/common/ComparisonCard.vue`

**Props**:
```typescript
{
  label: string;
  value: number | null;
  format?: "currency" | "number" | "percent";
  trend?: "up" | "down";
  type?: "current" | "previous" | "delta";  // Affects styling
}
```

**Features**:
- Shows label and formatted value
- Color-coded based on type (current=blue, previous=gray, delta=conditional)
- Trend indicator (↑ for up, ↓ for down)
- Responsive design

---

## Shared Components

### Component: `MetricsHeader.vue`
Simple header component with title and subtitle.

### Component: `MetricsGrid.vue`
Grid layout wrapper for metric cards (responsive: 1 col on mobile, 4 cols on desktop).

### Component: `DateRangePicker.vue`
Reusable date range picker using Shadcn/vue calendar component.

---

## State Management Integration

All dashboard components connect to the Pinia `metricsStore`:

**Store Actions Called**:
- `fetchB2BMetrics(filters)`
- `fetchB2CMetrics(filters)`
- `fetchFacets()`
- `fetchComparison(params)`
- `fetchSummary(filters)`
- `fetchTopCategories(filters)`

**Store State Accessed**:
- `b2bTransactions`
- `b2cTransactions`
- `b2bSummary`
- `b2cSummary`
- `comparison`
- `facets`
- `loading`
- `error`

---

## Implementation Checklist

- [ ] Create `B2BMetricsDashboard.vue`
- [ ] Create `B2CMetricsDashboard.vue`
- [ ] Create `ComparisonWidget.vue`
- [ ] Create `FilterBar.vue` (reusable)
- [ ] Create `MetricCard.vue` (reusable)
- [ ] Create `ComparisonCard.vue` (reusable)
- [ ] Create `SummaryChart.vue`
- [ ] Create `TransactionsTable.vue`
- [ ] Create `TopCategoriesTable.vue`
- [ ] Create `MetricsHeader.vue`
- [ ] Create `MetricsGrid.vue`
- [ ] Create `DateRangePicker.vue`
- [ ] Wire all components to Pinia store
- [ ] Add TypeScript types for all props/emits
- [ ] Add unit tests for each component
- [ ] Add integration tests

---

## Related Documentation

- [API Specification](../api/FINANCIAL-METRICS-API.md)
- [State Management Specification](../state-management/)
- [Design System & Styling Guide](./STYLING.md) (to be created)
