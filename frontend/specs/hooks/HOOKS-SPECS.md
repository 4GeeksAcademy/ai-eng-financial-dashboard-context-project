# Custom Hooks Specifications

**Location**: `frontend/src/hooks/`  
**Framework**: React 18+  
**Pattern**: Custom hooks following React best practices  
**Reference**: See [TERMINOLOGY-MAPPINGS-AND-GAPS.md](../TERMINOLOGY-MAPPINGS-AND-GAPS.md) for field name conventions  

---

## ⚠️ Important: Parameter Naming Conventions

All hook parameters use **snake_case** to match the API query parameters:

| Parameter | Type | API Usage | Required | Notes |
|-----------|------|-----------|----------|-------|
| `start_date` | string | `?start_date=YYYY-MM-DD` | No | ISO date format |
| `end_date` | string | `?end_date=YYYY-MM-DD` | No | ISO date format |
| `category` | Category enum | `?category=...` | No | Must be exact value |
| `operation_type` | OperationType enum | `?operation_type=...` | No | "income" or "outcome" (API uses "outcome", not "expense") |
| `business_type` | BusinessType enum | `?business_type=...` | No | **ONLY for Comparison** (NOT for B2B/B2C) |

**Category Exact Values**: `"suppliers"`, `"sales"`, `"operational"`, `"administrative"`, `"others"`

---

## Overview

Three custom hooks abstract data fetching and state management for the three main features:

1. `useB2BMetrics` - Fetch and manage B2B transaction data
   - **NO business_type parameter** (endpoint is B2B-locked)
2. `useB2CMetrics` - Fetch and manage B2C transaction data
   - **NO business_type parameter** (endpoint is B2C-locked)
3. `useMetricsComparison` - Fetch and manage period comparison data
   - **HAS optional business_type parameter**

All hooks follow identical patterns for consistency and predictability.

---

## 🪝 Hook Pattern Template

All hooks return this interface:

```typescript
interface UseMetricsReturn {
  data: T | null;              // Fetched data or null while loading
  loading: boolean;            // True while fetching
  error: string | null;        // Error message or null if no error
  refetch?: () => Promise<void>; // Manual re-fetch function (optional)
}
```

---

## 1️⃣ useB2BMetrics Hook

### File
`frontend/src/hooks/useB2BMetrics.ts`

### Purpose
Fetch B2B financial metrics with optional filtering.

### Hook Signature

```typescript
function useB2BMetrics(
  filters?: MetricsFilters
): UseMetricsReturn<FinancialMovement[]>
```

### Input Parameters

```typescript
interface MetricsFilters {
  start_date?: string;              // ISO date YYYY-MM-DD (sent as query param)
  end_date?: string;                // ISO date YYYY-MM-DD (sent as query param)
  category?: Category;              // exact: "suppliers"|"sales"|"operational"|"administrative"|"others"
  operation_type?: OperationType;   // exact: "income" or "outcome" (NOTE: API uses "outcome", not "expense")
  // NO business_type here - this endpoint always returns B2B
}

// All parameters optional. undefined/null = no filter
```

### Return Value

```typescript
{
  data: FinancialMovement[] | null,  // Array of transactions with business_type="B2B"
  loading: boolean,
  error: string | null,
  refetch: () => Promise<void>
}
```

### Implementation

```typescript
import { useState, useEffect, useCallback } from 'react';
import { metricsService } from '@/api/services/metrics';
import type { FinancialMovement, MetricsFilters } from '@/lib/financial-types';

interface UseMetricsReturn<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch?: () => Promise<void>;
}

export function useB2BMetrics(
  filters?: MetricsFilters
): UseMetricsReturn<FinancialMovement[]> {
  const [data, setData] = useState<FinancialMovement[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Manual refetch function
  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await metricsService.getB2B(filters);
      setData(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Auto-fetch on mount and filter change
  useEffect(() => {
    refetch();
  }, [refetch]); // refetch is dependency due to useCallback

  return { data, loading, error, refetch };
}
```

### Usage Examples

**Example 1: Fetch all B2B metrics (no filters)**
```typescript
function MyComponent() {
  const { data, loading, error } = useB2BMetrics();

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <ul>
      {data?.map((item) => (
        <li key={item.create_date + item.amount}>
          {item.create_date}: ${item.amount}
        </li>
      ))}
    </ul>
  );
}
```

**Example 2: Fetch with filters**
```typescript
function B2BDashboard() {
  const [category, setCategory] = useState<Category | undefined>();

  const { data, loading, error, refetch } = useB2BMetrics({
    start_date: '2026-01-01',
    end_date: '2026-01-31',
    category,
    operation_type: 'income',
  });

  return (
    <>
      <select
        value={category ?? ''}
        onChange={(e) => setCategory(e.target.value as Category)}
      >
        <option value="">All Categories</option>
        <option value="sales">Sales</option>
        <option value="suppliers">Suppliers</option>
        {/* ... */}
      </select>

      {/* Hook automatically re-fetches when category changes */}

      {loading && <Spinner />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}
      {data && <MetricsTable data={data} />}
    </>
  );
}
```

---

## 2️⃣ useB2CMetrics Hook

### File
`frontend/src/hooks/useB2CMetrics.ts`

### Purpose
Fetch B2C financial metrics with optional filtering. **Identical to useB2BMetrics**.

### Hook Signature

```typescript
function useB2CMetrics(
  filters?: MetricsFilters
): UseMetricsReturn<FinancialMovement[]>
```

### Implementation

**Identical to useB2BMetrics except:**

```typescript
export function useB2CMetrics(
  filters?: MetricsFilters
): UseMetricsReturn<FinancialMovement[]> {
  // ... identical setup ...

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await metricsService.getB2C(filters); // ← Changed endpoint
      setData(result);
    } catch (err) {
      // ... same error handling ...
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // ... identical useEffect and return ...
}
```

---

## 3️⃣ useMetricsComparison Hook

### File
`frontend/src/hooks/useMetricsComparison.ts`

### Purpose
Fetch period comparison metrics with automatic previous period calculation.

### Hook Signature

```typescript
function useMetricsComparison(
  startDate: string,                    // Required: YYYY-MM-DD
  endDate: string,                      // Required: YYYY-MM-DD
  businessType?: 'B2B' | 'B2C'          // Optional: filter type (sent as business_type query param)
): UseMetricsReturn<MetricsComparison>
```

### Input Parameters

```typescript
// startDate: Required ISO date string
// Sent to API as: ?start_date=YYYY-MM-DD
// Example: "2026-09-01"

// endDate: Required ISO date string
// Sent to API as: ?end_date=YYYY-MM-DD
// Example: "2026-10-31"

// businessType: Optional, filters to specific business type
// Sent to API as: ?business_type=B2B or ?business_type=B2C
// If undefined: API returns combined B2B+B2C data
// Values: undefined (all), "B2B", or "B2C"
```

### Return Value

```typescript
{
  data: {
    current_period: number,     // Net value for selected period (from API)
    previous_period: number,    // Net value for previous period (auto-calculated by API)
    delta_abs: number,          // Absolute change (from API)
    delta_pct: number | null    // Percentage change, null if previous_period was 0
  } | null,
  loading: boolean,
  error: string | null,
  refetch: () => Promise<void>
}
```

**⚠️ IMPORTANT**: 
- This is the ONLY hook that accepts `business_type` parameter
- B2B and B2C dashboards do NOT have business_type filtering (see useB2BMetrics and useB2CMetrics)
- The API automatically calculates the previous period based on the duration of the current period

### Implementation (Key Parts)

```typescript
const refetch = useCallback(async () => {
  if (!isValid) {
    setError('Invalid date range: start_date must be before end_date');
    setLoading(false);
    return;
  }

  setLoading(true);
  setError(null);
  try {
    // Calls API with: /api/metrics/comparison?start_date=...&end_date=...&business_type=...
    const result = await metricsService.getComparison(
      startDate,
      endDate,
      businessType
    );
    setData(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    setError(message);
  } finally {
    setLoading(false);
  }
}, [startDate, endDate, businessType, isValid]);
```

---

## 🎯 Hook Usage Guidelines

### In Components

```typescript
// Good: Use hook in component, let it manage state
function MyDashboard() {
  const { data, loading, error } = useB2BMetrics({
    category: 'sales',
  });

  return <Layout data={data} loading={loading} error={error} />;
}
```

### Filter Reactivity

```typescript
// Hook re-fetches when filters change
function FilteredDashboard() {
  const [category, setCategory] = useState('sales');

  const { data } = useB2BMetrics({ category });
  // ✓ When category changes → hook re-fetches

  return (
    <>
      <select 
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        {/* options */}
      </select>
      {/* data updates automatically */}
    </>
  );
}
```

---

## 📋 Implementation Checklist

- [ ] Create `useB2BMetrics.ts`
- [ ] Create `useB2CMetrics.ts`
- [ ] Create `useMetricsComparison.ts`
- [ ] Create `.test.ts` files
- [ ] Add types to `financial-types.ts`
- [ ] Export from `hooks/index.ts`

---

**Status**: ✅ Ready for implementation
