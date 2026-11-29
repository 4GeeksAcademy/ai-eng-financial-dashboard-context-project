# Frontend Fetch Patterns & Architecture Analysis

**Repository**: 4GeeksAcademy/financial-dashboard-context-project-Cristian87-tech  
**Analysis Date**: 2026-11-29  
**Purpose**: Document existing patterns and ensure new specs maintain consistency

---

## 📋 Current Architecture Overview

### Project Structure
```
frontend/
├── src/
│   ├── components/        # React TSX components
│   ├── lib/              # Utilities, types, mock data
│   ├── App.tsx           # Main component (data fetching here)
│   └── main.tsx          # Entry point
├── vite.config.ts        # Build config
└── package.json          # Dependencies
```

### Key Observations
1. **No dedicated API service layer yet** - Fetch happens directly in components
2. **Environment-based API URL** - Uses `VITE_API_BASE_URL`
3. **React Hooks pattern** - `useEffect` + `useState` for async operations
4. **TypeScript** - Full type coverage
5. **Error handling** - Basic try/catch with user-friendly messages

---

## 🔍 Existing Fetch Patterns

### Pattern 1: Simple Fetch in useEffect (Current Implementation)

**Location**: [App.tsx](/workspaces/financial-dashboard-context-project-Cristian87-tech/frontend/src/App.tsx)

```typescript
// Step 1: Fetch function outside component
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

async function fetchFinancialData(): Promise<FinancialMovement[]> {
  const response = await fetch(`${API_BASE_URL}/api/metrics`);
  if (!response.ok) {
    throw new Error(`Failed to fetch financial data: ${response.status}`);
  }
  return response.json();
}

// Step 2: Use in component
function App() {
  const [metrics, setMetrics] = useState<KPIMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFinancialData()
      .then((movements) => {
        setMetrics(computeKPIs(movements));
      })
      .catch(() => {
        setError("No se pudo cargar la informacion financiera...");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return <main>{/* render based on state */}</main>;
}
```

### Pattern Characteristics
✅ **Strengths**:
- Simple and straightforward
- Fetch function is reusable
- Error handling with `.catch()`
- Loading state management

⚠️ **Limitations**:
- Fetch logic scattered across components
- No centralized error handling
- No request/response interceptors
- No caching or deduplication
- Hard to test

---

## 📐 Recommended Architecture for New Specs

### Evolution Path: Add API Service Layer

**New Structure**:
```
frontend/src/
├── api/                  # ← NEW: Centralized API layer
│   ├── client.ts         # Base fetch client
│   └── services/
│       ├── metrics.ts    # Metrics-specific API calls
│       └── comparison.ts # Comparison-specific API calls
├── components/
├── hooks/                # ← NEW: Custom React hooks
│   ├── useMetrics.ts
│   └── useComparison.ts
├── lib/
└── App.tsx
```

### Implementation Approach

#### 1. Base API Client (`api/client.ts`)

```typescript
// Extends current pattern into a reusable client
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

class APIClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> {
    const url = new URL(endpoint, this.baseURL);
    const response = await fetch(url, options);

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    if (params) {
      const url = new URL(endpoint, this.baseURL);
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, value);
      });
      return this.request<T>(url.toString());
    }
    return this.request<T>(endpoint);
  }
}

export const apiClient = new APIClient(API_BASE_URL);
```

#### 2. Metrics Service (`api/services/metrics.ts`)

```typescript
import { apiClient } from "../client";
import type { FinancialMovement } from "@/lib/financial-types";

interface MetricsFilters {
  start_date?: string;
  end_date?: string;
  category?: string;
  operation_type?: "income" | "outcome";
}

export const metricsService = {
  // Fetch B2B metrics
  async getB2B(filters?: MetricsFilters): Promise<FinancialMovement[]> {
    const params = filters ? Object.entries(filters)
      .reduce((acc, [key, value]) => {
        if (value !== undefined && value !== null) {
          acc[key] = String(value);
        }
        return acc;
      }, {} as Record<string, string>) : undefined;

    return apiClient.get<FinancialMovement[]>("/api/metrics/b2b", params);
  },

  // Fetch B2C metrics
  async getB2C(filters?: MetricsFilters): Promise<FinancialMovement[]> {
    const params = filters ? Object.entries(filters)
      .reduce((acc, [key, value]) => {
        if (value !== undefined && value !== null) {
          acc[key] = String(value);
        }
        return acc;
      }, {} as Record<string, string>) : undefined;

    return apiClient.get<FinancialMovement[]>("/api/metrics/b2c", params);
  },

  // Fetch comparison data
  async getComparison(
    start_date: string,
    end_date: string,
    business_type?: "B2B" | "B2C"
  ): Promise<MetricsComparison> {
    const params: Record<string, string> = {
      start_date,
      end_date,
    };
    if (business_type) {
      params.business_type = business_type;
    }

    return apiClient.get<MetricsComparison>("/api/metrics/comparison", params);
  },
};
```

#### 3. Custom Hooks (`hooks/useMetrics.ts`)

```typescript
import { useState, useEffect } from "react";
import { metricsService } from "@/api/services/metrics";
import type { FinancialMovement } from "@/lib/financial-types";

interface UseMetricsReturn {
  data: FinancialMovement[] | null;
  loading: boolean;
  error: string | null;
}

export function useB2BMetrics(filters?: MetricsFilters): UseMetricsReturn {
  const [data, setData] = useState<FinancialMovement[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    metricsService
      .getB2B(filters)
      .then(setData)
      .catch((err) => {
        setError(err.message || "Failed to fetch B2B metrics");
      })
      .finally(() => setLoading(false));
  }, [filters]); // Re-fetch when filters change

  return { data, loading, error };
}

export function useB2CMetrics(filters?: MetricsFilters): UseMetricsReturn {
  const [data, setData] = useState<FinancialMovement[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    metricsService
      .getB2C(filters)
      .then(setData)
      .catch((err) => {
        setError(err.message || "Failed to fetch B2C metrics");
      })
      .finally(() => setLoading(false));
  }, [filters]);

  return { data, loading, error };
}
```

---

## 🎯 Patterns for New Specifications

### Component Pattern (Recommended)

```typescript
// New components should follow this pattern:

import { useB2BMetrics } from "@/hooks/useMetrics";

interface B2BDashboardProps {
  startDate?: string;
  endDate?: string;
  category?: string;
}

export function B2BDashboard({
  startDate,
  endDate,
  category,
}: B2BDashboardProps) {
  const { data, loading, error } = useB2BMetrics({
    start_date: startDate,
    end_date: endDate,
    category,
  });

  if (loading) return <SkeletonLoader />;
  if (error) return <ErrorMessage message={error} />;
  if (!data?.length) return <EmptyState />;

  return <MetricsTable data={data} />;
}
```

### Benefits of This Approach
✅ Separation of concerns (API, hooks, components)
✅ Reusable custom hooks
✅ Easier to test
✅ Consistent error handling
✅ Built-in filter reactivity (re-fetch on filter change)
✅ Scalable for future features (caching, retries, etc.)

---

## 📊 Comparison: Current vs. Recommended

| Aspect | Current | Recommended |
|--------|---------|-------------|
| **Fetch Location** | Direct in component | Service layer + hooks |
| **Reusability** | Low (duplicated fetch logic) | High (service + hooks) |
| **Error Handling** | Basic `.catch()` | Centralized in hooks |
| **State Management** | Manual useState | Abstracted in hooks |
| **Testing** | Harder (mixed concerns) | Easier (separated layers) |
| **Scaling** | Difficult (many components) | Easy (add more hooks) |
| **Consistency** | Manual (each dev style) | Automatic (enforced pattern) |

---

## 🔄 Existing Types to Extend

The repo already has strong type definitions. Use these as base:

```typescript
// From: lib/financial-types.ts (EXISTING)
export type OperationType = 'income' | 'outcome'
export type Category = 'suppliers' | 'sales' | 'operational' | 'administrative' | 'others'
export type BusinessType = 'B2B' | 'B2C'

export interface FinancialMovement {
  create_date: string
  amount: number
  operation_type: OperationType
  category: Category
  business_type: BusinessType
}

// ADD TO: lib/financial-types.ts (NEW)
export interface MetricsComparison {
  current_period: number
  previous_period: number
  delta_abs: number
  delta_pct: number | null
}

export interface MetricsFilters {
  start_date?: string
  end_date?: string
  category?: Category
  operation_type?: OperationType
}
```

---

## 🧪 Testing Pattern

For new API-consuming components:

```typescript
// Example test structure
import { renderHook, waitFor } from "@testing-library/react";
import { useB2BMetrics } from "@/hooks/useMetrics";

describe("useB2BMetrics", () => {
  it("fetches B2B metrics with filters", async () => {
    const { result } = renderHook(() =>
      useB2BMetrics({
        start_date: "2026-01-01",
        end_date: "2026-01-31",
        category: "sales",
      })
    );

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toBeDefined();
    expect(Array.isArray(result.current.data)).toBe(true);
  });

  it("handles errors gracefully", async () => {
    // Mock fetch to fail
    global.fetch = vi.fn(() =>
      Promise.reject(new Error("Network error"))
    );

    const { result } = renderHook(() => useB2BMetrics());

    await waitFor(() => {
      expect(result.current.error).toBeTruthy();
    });
  });
});
```

---

## 📝 Implementation Checklist for New Specs

When creating new frontend specifications:

- [ ] **API Layer**
  - [ ] Create service files in `src/api/services/`
  - [ ] Use base `apiClient` from `src/api/client.ts`
  - [ ] Handle query parameters properly
  - [ ] Type responses with existing types

- [ ] **Custom Hooks**
  - [ ] Create hook files in `src/hooks/`
  - [ ] Handle loading/error/data states
  - [ ] Support dependency arrays for re-fetching
  - [ ] Return consistent interface: `{ data, loading, error }`

- [ ] **Components**
  - [ ] Use custom hooks instead of `useEffect` directly
  - [ ] Accept props for filters/parameters
  - [ ] Handle three states: loading, error, empty
  - [ ] Render data only when available

- [ ] **Types**
  - [ ] Add to `src/lib/financial-types.ts`
  - [ ] Match backend response schemas
  - [ ] Export for use in components

- [ ] **Testing**
  - [ ] Mock API responses
  - [ ] Test loading/error states
  - [ ] Test filter reactivity

---

## 🚀 Minimal API Setup (Ready to Use)

If you want to implement this incrementally:

**Step 1**: Create `src/api/client.ts` (base client)
**Step 2**: Create `src/api/services/metrics.ts` (API calls)
**Step 3**: Create `src/hooks/useMetrics.ts` (React hooks)
**Step 4**: Update components to use hooks
**Step 5**: Add error boundaries and loading UI

---

## 📚 Related Specifications

- **Endpoints Mapping**: [frontend/specs/api/ENDPOINTS-MAPPING.md](./ENDPOINTS-MAPPING.md)
- **Component Architecture**: [frontend/specs/components/COMPONENTS.md](../components/COMPONENTS.md) *(to be created)*
- **State Management**: [frontend/specs/state-management/PINIA-STORE.md](../state-management/PINIA-STORE.md) *(to be created)*

---

**Status**: ✅ Ready for component spec creation  
**Next Step**: Create component specifications that follow these patterns
