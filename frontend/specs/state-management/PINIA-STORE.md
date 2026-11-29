# State Management Specification

**Project**: Financial Dashboard  
**Store Library**: Pinia  
**Composition**: Options API + Setup API  

---

## Overview

This document specifies the Pinia stores that manage global state for the Financial Dashboard. The main store is `metricsStore`, which handles all API interactions and state caching for the three main functionalities.

---

## Store Architecture

```
Root Store
└── metricsStore (Pinia)
    ├── State
    │   ├── b2bTransactions
    │   ├── b2cTransactions
    │   ├── b2bSummary
    │   ├── b2cSummary
    │   ├── comparison
    │   ├── facets
    │   ├── topCategories
    │   ├── loading
    │   ├── error
    │   └── filters
    │
    ├── Getters
    │   ├── b2bMetricsSummary()
    │   ├── b2cMetricsSummary()
    │   ├── comparisonTrend()
    │   ├── filteredB2BTransactions()
    │   └── filteredB2CTransactions()
    │
    └── Actions
        ├── fetchB2BMetrics()
        ├── fetchB2CMetrics()
        ├── fetchComparison()
        ├── fetchSummary()
        ├── fetchFacets()
        ├── fetchTopCategories()
        ├── setFilters()
        ├── resetFilters()
        └── clearError()
```

---

## Pinia Store Definition

### File: `src/stores/metricsStore.ts`

```typescript
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { 
  FinancialMovement, 
  MetricsComparison, 
  MetricsSummaryItem, 
  MetricsFacets,
  TopCategoryItem 
} from '@/types/metrics'
import { 
  getB2BMetrics, 
  getB2CMetrics, 
  getComparison, 
  getSummary,
  getFacets,
  getTopCategories 
} from '@/api/metricsApi'

interface MetricsFilters {
  startDate: string | null
  endDate: string | null
  category: string | null
  operationType: 'income' | 'outcome' | null
  businessType: 'B2B' | 'B2C' | null
  groupBy: 'day' | 'week' | 'month'
}

export const useMetricsStore = defineStore('metrics', () => {
  // ============================================================
  // STATE
  // ============================================================

  // B2B Data
  const b2bTransactions = ref<FinancialMovement[]>([])
  const b2bSummary = ref<MetricsSummaryItem[]>([])
  const b2bTopCategories = ref<TopCategoryItem[]>([])

  // B2C Data
  const b2cTransactions = ref<FinancialMovement[]>([])
  const b2cSummary = ref<MetricsSummaryItem[]>([])
  const b2cTopCategories = ref<TopCategoryItem[]>([])

  // Comparison Data
  const comparison = ref<MetricsComparison | null>(null)

  // Shared Data
  const facets = ref<MetricsFacets | null>(null)

  // UI State
  const loading = ref<Record<string, boolean>>({
    b2bMetrics: false,
    b2cMetrics: false,
    comparison: false,
    summary: false,
    facets: false,
    topCategories: false,
  })

  const error = ref<Record<string, string | null>>({
    b2bMetrics: null,
    b2cMetrics: null,
    comparison: null,
    summary: null,
    facets: null,
    topCategories: null,
  })

  // Filters
  const filters = ref<MetricsFilters>({
    startDate: null,
    endDate: null,
    category: null,
    operationType: null,
    businessType: null,
    groupBy: 'month',
  })

  // Last Update Timestamps (for cache invalidation)
  const lastUpdated = ref<Record<string, number>>({
    b2bMetrics: 0,
    b2cMetrics: 0,
    comparison: 0,
    facets: 0,
  })

  // ============================================================
  // GETTERS
  // ============================================================

  /**
   * Summary metrics for B2B data
   * Returns aggregated income, outcome, and net
   */
  const b2bMetricsSummary = computed(() => {
    const total = {
      income: 0,
      outcome: 0,
      net: 0,
    }

    for (const item of b2bSummary.value) {
      total.income += item.income
      total.outcome += item.outcome
      total.net += item.net
    }

    return {
      totalIncome: parseFloat(total.income.toFixed(2)),
      totalOutcome: parseFloat(total.outcome.toFixed(2)),
      netProfit: parseFloat(total.net.toFixed(2)),
      transactionCount: b2bTransactions.value.length,
    }
  })

  /**
   * Summary metrics for B2C data
   */
  const b2cMetricsSummary = computed(() => {
    const total = {
      income: 0,
      outcome: 0,
      net: 0,
    }

    for (const item of b2cSummary.value) {
      total.income += item.income
      total.outcome += item.outcome
      total.net += item.net
    }

    return {
      totalIncome: parseFloat(total.income.toFixed(2)),
      totalOutcome: parseFloat(total.outcome.toFixed(2)),
      netProfit: parseFloat(total.net.toFixed(2)),
      transactionCount: b2cTransactions.value.length,
    }
  })

  /**
   * Trend interpretation of comparison data
   */
  const comparisonTrend = computed(() => {
    if (!comparison.value) return null

    const isPositive = comparison.value.delta_abs > 0
    const percentChange = comparison.value.delta_pct || 0

    return {
      direction: isPositive ? 'up' : 'down',
      deltaAbs: comparison.value.delta_abs,
      deltaPct: percentChange,
      currentPeriod: comparison.value.current_period,
      previousPeriod: comparison.value.previous_period,
      formattedDeltaPct: 
        percentChange !== null 
          ? `${isPositive ? '+' : ''}${percentChange.toFixed(2)}%`
          : 'N/A',
    }
  })

  /**
   * Check if any data is currently loading
   */
  const isLoading = computed(() => {
    return Object.values(loading.value).some(value => value === true)
  })

  /**
   * Get combined error message
   */
  const hasError = computed(() => {
    return Object.values(error.value).some(value => value !== null)
  })

  // ============================================================
  // ACTIONS
  // ============================================================

  /**
   * Fetch B2B metrics with optional filters
   */
  async function fetchB2BMetrics(newFilters?: Partial<MetricsFilters>) {
    if (newFilters) {
      filters.value = { ...filters.value, ...newFilters }
    }

    loading.value.b2bMetrics = true
    error.value.b2bMetrics = null

    try {
      const params = {
        start_date: filters.value.startDate || undefined,
        end_date: filters.value.endDate || undefined,
        category: filters.value.category || undefined,
        operation_type: filters.value.operationType || undefined,
      }

      const data = await getB2BMetrics(params)
      b2bTransactions.value = data
      lastUpdated.value.b2bMetrics = Date.now()

      // Also fetch summary for B2B
      await fetchSummary('B2B')
    } catch (err) {
      error.value.b2bMetrics = 
        err instanceof Error ? err.message : 'Failed to fetch B2B metrics'
    } finally {
      loading.value.b2bMetrics = false
    }
  }

  /**
   * Fetch B2C metrics with optional filters
   */
  async function fetchB2CMetrics(newFilters?: Partial<MetricsFilters>) {
    if (newFilters) {
      filters.value = { ...filters.value, ...newFilters }
    }

    loading.value.b2cMetrics = true
    error.value.b2cMetrics = null

    try {
      const params = {
        start_date: filters.value.startDate || undefined,
        end_date: filters.value.endDate || undefined,
        category: filters.value.category || undefined,
        operation_type: filters.value.operationType || undefined,
      }

      const data = await getB2CMetrics(params)
      b2cTransactions.value = data
      lastUpdated.value.b2cMetrics = Date.now()

      // Also fetch summary for B2C
      await fetchSummary('B2C')
    } catch (err) {
      error.value.b2cMetrics = 
        err instanceof Error ? err.message : 'Failed to fetch B2C metrics'
    } finally {
      loading.value.b2cMetrics = false
    }
  }

  /**
   * Fetch period comparison
   */
  async function fetchComparison(params: {
    start_date: string
    end_date: string
    business_type?: 'B2B' | 'B2C'
  }) {
    loading.value.comparison = true
    error.value.comparison = null

    try {
      const data = await getComparison(params)
      comparison.value = data
      lastUpdated.value.comparison = Date.now()
    } catch (err) {
      error.value.comparison = 
        err instanceof Error ? err.message : 'Failed to fetch comparison data'
    } finally {
      loading.value.comparison = false
    }
  }

  /**
   * Fetch aggregated summary metrics
   */
  async function fetchSummary(businessType?: 'B2B' | 'B2C') {
    loading.value.summary = true
    error.value.summary = null

    try {
      const params = {
        group_by: filters.value.groupBy,
        start_date: filters.value.startDate || undefined,
        end_date: filters.value.endDate || undefined,
        category: filters.value.category || undefined,
        operation_type: filters.value.operationType || undefined,
        business_type: businessType || undefined,
      }

      const data = await getSummary(params)

      if (businessType === 'B2B') {
        b2bSummary.value = data
      } else if (businessType === 'B2C') {
        b2cSummary.value = data
      }
    } catch (err) {
      error.value.summary = 
        err instanceof Error ? err.message : 'Failed to fetch summary'
    } finally {
      loading.value.summary = false
    }
  }

  /**
   * Fetch available filter facets (call once on app init)
   */
  async function fetchFacets() {
    // Return cached facets if available and fresh (< 1 hour)
    if (
      facets.value && 
      Date.now() - lastUpdated.value.facets < 3600000
    ) {
      return facets.value
    }

    loading.value.facets = true
    error.value.facets = null

    try {
      const data = await getFacets()
      facets.value = data
      lastUpdated.value.facets = Date.now()
    } catch (err) {
      error.value.facets = 
        err instanceof Error ? err.message : 'Failed to fetch facets'
    } finally {
      loading.value.facets = false
    }
  }

  /**
   * Fetch top categories for visualization
   */
  async function fetchTopCategories(businessType?: 'B2B' | 'B2C') {
    loading.value.topCategories = true
    error.value.topCategories = null

    try {
      const params = {
        operation_type: 'outcome' as const, // Default to showing top spending
        limit: 5,
        start_date: filters.value.startDate || undefined,
        end_date: filters.value.endDate || undefined,
        business_type: businessType || undefined,
      }

      const data = await getTopCategories(params)

      if (businessType === 'B2B') {
        b2bTopCategories.value = data
      } else if (businessType === 'B2C') {
        b2cTopCategories.value = data
      }
    } catch (err) {
      error.value.topCategories = 
        err instanceof Error ? err.message : 'Failed to fetch top categories'
    } finally {
      loading.value.topCategories = false
    }
  }

  /**
   * Update filters without fetching
   */
  function setFilters(newFilters: Partial<MetricsFilters>) {
    filters.value = { ...filters.value, ...newFilters }
  }

  /**
   * Reset all filters to default
   */
  function resetFilters() {
    filters.value = {
      startDate: null,
      endDate: null,
      category: null,
      operationType: null,
      businessType: null,
      groupBy: 'month',
    }
  }

  /**
   * Clear error messages
   */
  function clearError(key: string) {
    if (key in error.value) {
      error.value[key] = null
    }
  }

  /**
   * Clear all errors
   */
  function clearAllErrors() {
    Object.keys(error.value).forEach(key => {
      error.value[key] = null
    })
  }

  /**
   * Reset entire store (logout scenario)
   */
  function resetStore() {
    b2bTransactions.value = []
    b2cTransactions.value = []
    b2bSummary.value = []
    b2cSummary.value = []
    b2bTopCategories.value = []
    b2cTopCategories.value = []
    comparison.value = null
    facets.value = null
    resetFilters()
    clearAllErrors()
  }

  return {
    // State
    b2bTransactions,
    b2cTransactions,
    b2bSummary,
    b2cSummary,
    b2bTopCategories,
    b2cTopCategories,
    comparison,
    facets,
    filters,
    loading,
    error,

    // Getters
    b2bMetricsSummary,
    b2cMetricsSummary,
    comparisonTrend,
    isLoading,
    hasError,

    // Actions
    fetchB2BMetrics,
    fetchB2CMetrics,
    fetchComparison,
    fetchSummary,
    fetchFacets,
    fetchTopCategories,
    setFilters,
    resetFilters,
    clearError,
    clearAllErrors,
    resetStore,
  }
})
```

---

## API Client Service

### File: `src/api/metricsApi.ts`

This service layer handles all HTTP requests to the Financial Metrics API.

```typescript
import axios, { AxiosInstance } from 'axios'
import {
  FinancialMovement,
  MetricsComparison,
  MetricsSummaryItem,
  MetricsFacets,
  TopCategoryItem,
} from '@/types/metrics'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

class MetricsApiClient {
  private client: AxiosInstance

  constructor() {
    this.client = axios.create({
      baseURL: `${API_BASE_URL}/api`,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Add error interceptor for global error handling
    this.client.interceptors.response.use(
      response => response.data,
      error => {
        console.error('API Error:', error)
        throw new Error(
          error.response?.data?.detail?.[0]?.msg ||
          error.message ||
          'An unknown error occurred'
        )
      }
    )
  }

  /**
   * Get B2B metrics
   */
  async getB2BMetrics(params?: {
    start_date?: string
    end_date?: string
    category?: string
    operation_type?: string
  }): Promise<FinancialMovement[]> {
    return this.client.get('/metrics/b2b', { params })
  }

  /**
   * Get B2C metrics
   */
  async getB2CMetrics(params?: {
    start_date?: string
    end_date?: string
    category?: string
    operation_type?: string
  }): Promise<FinancialMovement[]> {
    return this.client.get('/metrics/b2c', { params })
  }

  /**
   * Get period comparison
   */
  async getComparison(params: {
    start_date: string
    end_date: string
    business_type?: string
  }): Promise<MetricsComparison> {
    return this.client.get('/metrics/comparison', { params })
  }

  /**
   * Get aggregated summary
   */
  async getSummary(params?: {
    group_by?: string
    start_date?: string
    end_date?: string
    category?: string
    operation_type?: string
    business_type?: string
  }): Promise<MetricsSummaryItem[]> {
    return this.client.get('/metrics/summary', { params })
  }

  /**
   * Get available filter facets
   */
  async getFacets(): Promise<MetricsFacets> {
    return this.client.get('/metrics/facets')
  }

  /**
   * Get top categories
   */
  async getTopCategories(params?: {
    operation_type?: string
    limit?: number
    start_date?: string
    end_date?: string
    business_type?: string
  }): Promise<TopCategoryItem[]> {
    return this.client.get('/metrics/categories/top', { params })
  }

  /**
   * Get spending anomalies
   */
  async getAlerts(params?: {
    threshold?: number
    group_by?: string
    start_date?: string
    end_date?: string
    business_type?: string
  }) {
    return this.client.get('/metrics/alerts', { params })
  }
}

// Export singleton instance
export const apiClient = new MetricsApiClient()

// Export convenience functions
export const getB2BMetrics = (params?: any) => apiClient.getB2BMetrics(params)
export const getB2CMetrics = (params?: any) => apiClient.getB2CMetrics(params)
export const getComparison = (params: any) => apiClient.getComparison(params)
export const getSummary = (params?: any) => apiClient.getSummary(params)
export const getFacets = () => apiClient.getFacets()
export const getTopCategories = (params?: any) => apiClient.getTopCategories(params)
```

---

## TypeScript Types

### File: `src/types/metrics.ts`

```typescript
export interface FinancialMovement {
  create_date: string        // ISO 8601 date
  amount: number
  operation_type: 'income' | 'outcome'
  category: 'suppliers' | 'sales' | 'operational' | 'administrative' | 'others'
  business_type: 'B2B' | 'B2C'
}

export interface MetricsComparison {
  current_period: number
  previous_period: number
  delta_abs: number
  delta_pct: number | null
}

export interface MetricsSummaryItem {
  period: string
  income: number
  outcome: number
  net: number
}

export interface MetricsFacets {
  operation_types: string[]
  business_types: string[]
  categories: string[]
  min_date: string
  max_date: string
}

export interface TopCategoryItem {
  category: string
  operation_type: 'income' | 'outcome'
  total_amount: number
}

export interface MetricsAlert {
  period: string
  outcome_total: number
  baseline_average: number
  increase_ratio: number
}
```

---

## Store Usage Examples

### In a Component

```vue
<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useMetricsStore } from '@/stores/metricsStore'

const metricsStore = useMetricsStore()

onMounted(async () => {
  // Fetch facets on app init
  await metricsStore.fetchFacets()
  
  // Fetch B2B metrics
  await metricsStore.fetchB2BMetrics({
    startDate: '2026-01-01',
    endDate: '2026-10-31',
  })
})

// Computed properties for template binding
const b2bSummary = computed(() => metricsStore.b2bMetricsSummary)
const isLoading = computed(() => metricsStore.loading.b2bMetrics)
const error = computed(() => metricsStore.error.b2bMetrics)
</script>
```

### Filter Update Pattern

```typescript
const updateFilters = async (newFilters) => {
  // Set filters in store
  metricsStore.setFilters(newFilters)
  
  // Fetch with updated filters
  await metricsStore.fetchB2BMetrics()
}
```

---

## Caching Strategy

- **Facets**: Cached for 1 hour (rarely changes)
- **Transactions & Summary**: Fetched fresh on filter changes
- **Comparison**: Fetched on demand when date range changes

---

## Error Handling

All API errors are captured and stored in `store.error.<key>`. Components should:
1. Display error message if `store.error[key]` is not null
2. Call `store.clearError(key)` after user acknowledges error
3. Show loading state using `store.loading[key]`

---

## Related Documentation

- [API Specification](../api/FINANCIAL-METRICS-API.md)
- [Component Specification](../components/COMPONENTS.md)
- [Pinia Documentation](https://pinia.vuejs.org/)
