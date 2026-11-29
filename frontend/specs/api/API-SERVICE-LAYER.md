# API Service Layer Specification

**Location**: `frontend/src/api/`  
**Technology**: Vanilla Fetch API (no external HTTP client)  
**Pattern**: Service-oriented architecture  
**Reference**: See [TERMINOLOGY-MAPPINGS-AND-GAPS.md](../TERMINOLOGY-MAPPINGS-AND-GAPS.md) for field name and parameter conventions

---

## ⚠️ Important: Field Name Conventions

The API service layer must handle the following naming conventions correctly:

**API Responses** (from backend - never transform):
- Always uses snake_case: `create_date`, `operation_type`, `business_type`, `current_period`, `delta_abs`, `delta_pct`
- Keep these field names exactly as returned
- Example: `{ "create_date": "2026-01-05", "operation_type": "income", ... }`

**Query Parameters** (sent to backend - must be snake_case):
- API expects snake_case: `start_date`, `end_date`, `category`, `operation_type`, `business_type`
- Example URL: `?start_date=2026-01-01&end_date=2026-12-31&operation_type=income`

**Terminology Mapping**:
- API field `operation_type` with value `"outcome"` = "Expenses" in UI
- API field `operation_type` with value `"income"` = "Income" in UI
- Keep these names consistent throughout the service layer

---

## Overview

The API service layer provides a centralized, type-safe interface to backend endpoints. It abstracts fetch logic and query parameter handling.

```
Components
    ↓
Custom Hooks (useB2BMetrics, useB2CMetrics, useMetricsComparison)
    ↓
API Services (metricsService)
    ↓
API Client (fetch wrapper)
    ↓
Backend (FastAPI)
```

---

## 🏗️ Architecture

### File Structure

```
frontend/src/api/
├── client.ts              # Base fetch client (generic)
└── services/
    └── metrics.ts         # Metrics-specific endpoints (concrete)
```

---

## 1️⃣ Base API Client

### File
`frontend/src/api/client.ts`

### Purpose
Provide a reusable, typed fetch wrapper for all API calls. Handles query parameter serialization and error handling.

### Implementation

```typescript
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

class APIClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  /**
   * Make a generic HTTP request
   * @param endpoint - Relative path (e.g., "/api/metrics/b2b")
   * @param options - Fetch options
   * @returns Parsed JSON response (preserves API field names)
   * @throws Error if response is not ok
   */
  async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> {
    const url = new URL(endpoint, this.baseURL);
    
    try {
      const response = await fetch(url.toString(), {
        headers: {
          'Content-Type': 'application/json',
        },
        ...options,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.detail?.[0]?.msg || 
          `HTTP ${response.status}: ${response.statusText}`
        );
      }

      // ⚠️ IMPORTANT: Return response as-is, do NOT transform field names
      return response.json();
    } catch (err) {
      if (err instanceof Error) {
        throw err;
      }
      throw new Error('Unknown API error');
    }
  }

  /**
   * Make a GET request with optional query parameters
   * @param endpoint - Relative path
   * @param params - Query parameters (optional)
   * @returns Parsed JSON response
   */
  async get<T>(
    endpoint: string,
    params?: Record<string, string | number | boolean | null | undefined>
  ): Promise<T> {
    const url = new URL(endpoint, this.baseURL);

    // Add query parameters
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          url.searchParams.append(key, String(value));
        }
      });
    }

    return this.request<T>(url.toString());
  }

  /**
   * Make a POST request with JSON body
   * @param endpoint - Relative path
   * @param data - Request body
   * @returns Parsed JSON response
   */
  async post<T>(
    endpoint: string,
    data?: Record<string, unknown>
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * Make a PUT request with JSON body
   * @param endpoint - Relative path
   * @param data - Request body
   * @returns Parsed JSON response
   */
  async put<T>(
    endpoint: string,
    data?: Record<string, unknown>
  ): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  /**
   * Make a DELETE request
   * @param endpoint - Relative path
   * @returns Parsed JSON response
   */
  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'DELETE',
    });
  }
}

// Export singleton instance
export const apiClient = new APIClient(API_BASE_URL);
```

### Usage Examples

**Example 1: Simple GET**
```typescript
const data = await apiClient.get<FinancialMovement[]>('/api/metrics/b2b');
```

**Example 2: GET with query parameters**
```typescript
const data = await apiClient.get<FinancialMovement[]>(
  '/api/metrics/b2b',
  {
    start_date: '2026-01-01',
    end_date: '2026-01-31',
    category: 'sales',
  }
);
```

**Example 3: POST request**
```typescript
const result = await apiClient.post<Response>('/api/transactions', {
  amount: 1000,
  category: 'sales',
});
```

---

## 2️⃣ Metrics Service

### File
`frontend/src/api/services/metrics.ts`

### Purpose
Provide typed, business-logic-level API calls for metrics endpoints.

### Implementation

```typescript
import { apiClient } from '../client';
import type {
  FinancialMovement,
  MetricsComparison,
  MetricsFilters,
  Category,
  OperationType,
} from '@/lib/financial-types';

/**
 * Metrics Service
 * 
 * Provides methods to fetch financial metrics from the backend.
 * All methods are type-safe and handle query parameters automatically.
 */
export const metricsService = {
  /**
   * Get B2B financial metrics
   * 
   * @param filters - Optional filters (date range, category, operation type)
   * @returns Array of B2B financial movements
   * @throws Error if API call fails
   * 
   * @example
   * const movements = await metricsService.getB2B({
   *   start_date: '2026-01-01',
   *   end_date: '2026-01-31',
   *   category: 'sales',
   * });
   */
  async getB2B(filters?: MetricsFilters): Promise<FinancialMovement[]> {
    const params = formatParams(filters);
    return apiClient.get<FinancialMovement[]>('/api/metrics/b2b', params);
  },

  /**
   * Get B2C financial metrics
   * 
   * @param filters - Optional filters (date range, category, operation type)
   * @returns Array of B2C financial movements
   * @throws Error if API call fails
   * 
   * @example
   * const movements = await metricsService.getB2C({
   *   operation_type: 'income',
   * });
   */
  async getB2C(filters?: MetricsFilters): Promise<FinancialMovement[]> {
    const params = formatParams(filters);
    return apiClient.get<FinancialMovement[]>('/api/metrics/b2c', params);
  },

  /**
   * Get period comparison metrics
   * 
   * Automatically calculates previous period based on current period duration.
   * 
   * @param startDate - Start date (YYYY-MM-DD) [REQUIRED]
   * @param endDate - End date (YYYY-MM-DD) [REQUIRED]
   * @param businessType - Optional: filter to B2B or B2C
   * @returns Comparison metrics including deltas
   * @throws Error if dates are invalid or API call fails
   * 
   * @example
   * const comparison = await metricsService.getComparison(
   *   '2026-09-01',
   *   '2026-10-31',
   *   'B2B'
   * );
   * 
   * console.log(comparison);
   * // {
   * //   current_period: 461409.77,
   * //   previous_period: 34604.84,
   * //   delta_abs: 426804.93,
   * //   delta_pct: 1233.37
   * // }
   */
  async getComparison(
    startDate: string,
    endDate: string,
    businessType?: 'B2B' | 'B2C'
  ): Promise<MetricsComparison> {
    const params: Record<string, string> = {
      start_date: startDate,
      end_date: endDate,
    };

    if (businessType) {
      params.business_type = businessType;
    }

    return apiClient.get<MetricsComparison>(
      '/api/metrics/comparison',
      params
    );
  },
};

/**
 * Helper: Format filter parameters for API
 * 
 * Removes undefined/null values to avoid unnecessary query params
 */
function formatParams(
  filters?: MetricsFilters
): Record<string, string | undefined> {
  if (!filters) return {};

  return {
    start_date: filters.start_date,
    end_date: filters.end_date,
    category: filters.category,
    operation_type: filters.operation_type,
  };
}
```

### Error Handling

The service delegates error handling to the APIClient, which:

1. **Catches fetch errors** (network issues, timeouts)
2. **Checks HTTP status** (200, 400, 422, 500, etc.)
3. **Extracts error message** from response body or status text
4. **Throws typed Error** with descriptive message

### Usage Pattern in Hooks

```typescript
export function useB2BMetrics(filters?: MetricsFilters) {
  const [data, setData] = useState<FinancialMovement[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Call the service
      const result = await metricsService.getB2B(filters);
      setData(result);
    } catch (err) {
      // Service automatically throws, we catch here
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, loading, error, refetch };
}
```

---

## 🔄 Data Flow Example

### Scenario: User filters B2B transactions by date range

```
1. User changes date picker
   └─ Component state: startDate = "2026-01-01"

2. Component re-renders with new props
   └─ useB2BMetrics({ start_date: "2026-01-01", ... })

3. Hook's useEffect detects filter change
   └─ Calls: metricsService.getB2B({ start_date: "2026-01-01", ... })

4. Service formats params and makes API call
   └─ apiClient.get('/api/metrics/b2b', { start_date: "2026-01-01" })

5. APIClient adds base URL and query params
   └─ GET http://localhost:8000/api/metrics/b2b?start_date=2026-01-01

6. Backend processes request and returns data
   └─ [{ create_date: "2026-01-05", amount: 5260.11, ... }, ...]

7. Service receives and returns data
   └─ Hook catches and updates state: setData(result)

8. Component receives updated data
   └─ Re-renders with new transactions table
```

---

## ⚙️ Configuration

### Environment Variable

**File**: `.env.local` (frontend root)

```env
VITE_API_BASE_URL=http://localhost:8000
```

The APIClient reads this via:
```typescript
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';
```

### For Different Environments

**Development** (`.env.development`):
```env
VITE_API_BASE_URL=http://localhost:8000
```

**Production** (`.env.production`):
```env
VITE_API_BASE_URL=https://api.production.com
```

---

## 🧪 Testing

### Mock API Client for Tests

```typescript
import { vi } from 'vitest';
import { metricsService } from '@/api/services/metrics';

// Mock the apiClient
vi.mock('@/api/client', () => ({
  apiClient: {
    get: vi.fn(),
  },
}));

describe('metricsService', () => {
  it('calls API with correct params', async () => {
    const mockData = [
      {
        create_date: '2026-01-05',
        amount: 5260.11,
        operation_type: 'income',
        category: 'sales',
        business_type: 'B2B',
      },
    ];

    vi.mocked(apiClient.get).mockResolvedValue(mockData);

    const result = await metricsService.getB2B({
      start_date: '2026-01-01',
      end_date: '2026-01-31',
      category: 'sales',
    });

    expect(result).toEqual(mockData);
    expect(apiClient.get).toHaveBeenCalledWith(
      '/api/metrics/b2b',
      expect.objectContaining({
        start_date: '2026-01-01',
        end_date: '2026-01-31',
        category: 'sales',
      })
    );
  });

  it('handles API errors', async () => {
    vi.mocked(apiClient.get).mockRejectedValue(
      new Error('API Error: 500')
    );

    await expect(metricsService.getB2B()).rejects.toThrow('API Error: 500');
  });
});
```

---

## 📋 Implementation Checklist

- [ ] Create `api/client.ts`
- [ ] Create `api/services/metrics.ts`
- [ ] Create `.env.local` with `VITE_API_BASE_URL`
- [ ] Test client with curl/Postman against live backend
- [ ] Create tests for both files
- [ ] Export from `api/index.ts` (optional)

---

## 📚 Related Documentation

- **Custom Hooks**: [../hooks/HOOKS-SPECS.md](../hooks/HOOKS-SPECS.md)
- **Component Specifications**: [../components/COMPONENT-SPECS.md](../components/COMPONENT-SPECS.md)
- **Endpoints Mapping**: [ENDPOINTS-MAPPING.md](./ENDPOINTS-MAPPING.md)

---

**Status**: ✅ Ready for implementation  
**Next**: Create API layer, then hooks, then components
