# Financial Metrics API Specification

**Version**: 0.1.0  
**Base URL**: `http://localhost:8000`  
**Documentation**: `http://localhost:8000/docs` (Swagger UI)

---

## Overview

The Financial Metrics API provides endpoints for retrieving and analyzing financial data across two business models: B2B (Business-to-Business) and B2C (Business-to-Consumer). The API returns financial movements (transactions) and aggregated metrics for analysis and reporting.

---

## Data Models

### FinancialMovement
Represents a single financial transaction.

```typescript
interface FinancialMovement {
  create_date: string;        // ISO 8601 date format (YYYY-MM-DD)
  amount: number;             // Monetary value
  operation_type: "income" | "outcome";
  category: "suppliers" | "sales" | "operational" | "administrative" | "others";
  business_type: "B2B" | "B2C";
}
```

### MetricsComparison
Represents a comparison between two periods.

```typescript
interface MetricsComparison {
  current_period: number;     // Net value (income - outcome) for current period
  previous_period: number;    // Net value for previous period of equal duration
  delta_abs: number;          // Absolute change (current - previous)
  delta_pct: number | null;   // Percentage change; null if previous_period is 0
}
```

### MetricsSummaryItem
Represents aggregated metrics for a time period.

```typescript
interface MetricsSummaryItem {
  period: string;             // Period identifier (YYYY-MM for month, YYYY-Www for week, YYYY-MM-DD for day)
  income: number;             // Total income for the period
  outcome: number;            // Total outcome (expenses) for the period
  net: number;                // Net value (income - outcome)
}
```

### MetricsFacets
Available filter options.

```typescript
interface MetricsFacets {
  operation_types: string[];  // ["income", "outcome"]
  business_types: string[];   // ["B2B", "B2C"]
  categories: string[];       // ["suppliers", "sales", "operational", "administrative", "others"]
  min_date: string;           // Earliest date in dataset (YYYY-MM-DD)
  max_date: string;           // Latest date in dataset (YYYY-MM-DD)
}
```

### MetricsAlert
Represents an anomaly in spending patterns.

```typescript
interface MetricsAlert {
  period: string;             // Period identifier
  outcome_total: number;      // Total outcome for the period
  baseline_average: number;   // Average outcome from historical data
  increase_ratio: number;     // Ratio of increase relative to baseline
}
```

### TopCategoryItem
Represents a top spending/earning category.

```typescript
interface TopCategoryItem {
  category: string;
  operation_type: "income" | "outcome";
  total_amount: number;
}
```

---

## Endpoints

### 1. GET `/api/metrics/b2b` - B2B Metrics
Retrieve B2B financial movements with optional filtering.

**Purpose**: Get detailed financial transaction records for Business-to-Business operations.

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `start_date` | string (YYYY-MM-DD) | No | null | Start of date range |
| `end_date` | string (YYYY-MM-DD) | No | null | End of date range |
| `category` | string | No | null | Filter by category |
| `operation_type` | string | No | null | Filter by "income" or "outcome" |

**Response**: `FinancialMovement[]`

**Example Request**:
```
GET /api/metrics/b2b?start_date=2026-01-01&end_date=2026-10-31&operation_type=income
```

**Example Response**:
```json
[
  {
    "create_date": "2026-01-05",
    "amount": 5260.11,
    "operation_type": "income",
    "category": "sales",
    "business_type": "B2B"
  },
  {
    "create_date": "2026-01-15",
    "amount": 11152.28,
    "operation_type": "income",
    "category": "sales",
    "business_type": "B2B"
  }
]
```

**Frontend Use Cases**:
- Display B2B transactions in a table/list
- Filter B2B metrics by date range, category, or operation type
- Export B2B transaction data

---

### 2. GET `/api/metrics/b2c` - B2C Metrics
Retrieve B2C financial movements with optional filtering.

**Purpose**: Get detailed financial transaction records for Business-to-Consumer operations.

**Query Parameters**: Same as `/api/metrics/b2b`

**Response**: `FinancialMovement[]`

**Example Request**:
```
GET /api/metrics/b2c?start_date=2026-01-01&category=sales
```

**Frontend Use Cases**:
- Display B2C transactions in a table/list
- Compare B2B vs B2C transaction patterns
- Analyze B2C-specific spending and revenue trends

---

### 3. GET `/api/metrics/comparison` - Comparison Analysis
Compare net financial metrics between two periods.

**Purpose**: Analyze period-over-period performance to identify trends and growth.

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `start_date` | string (YYYY-MM-DD) | **Yes** | — | Start of current period |
| `end_date` | string (YYYY-MM-DD) | **Yes** | — | End of current period |
| `business_type` | string | No | null | Filter by "B2B" or "B2C" |

**Response**: `MetricsComparison`

**Logic**:
1. Calculates net value (income - outcome) for the given period
2. Automatically calculates previous period of equal duration
3. Computes absolute difference (`delta_abs`)
4. Computes percentage change (`delta_pct`)

**Example Request**:
```
GET /api/metrics/comparison?start_date=2026-09-01&end_date=2026-10-31&business_type=B2B
```

**Example Response**:
```json
{
  "current_period": 461409.77,
  "previous_period": 34604.84,
  "delta_abs": 426804.93,
  "delta_pct": 1233.37
}
```

**Interpretation**:
- Current period (Sep 1 - Oct 31, 2026): +461,409.77
- Previous period (Jul 1 - Aug 31, 2026): +34,604.84
- Change: +426,804.93 (↑1233.37%)

**Frontend Use Cases**:
- Display performance metrics with KPI cards
- Show period-over-period growth/decline
- Highlight performance trends with visual indicators (↑ green, ↓ red)

---

### 4. GET `/api/metrics/facets` - Facets
Retrieve available filter options.

**Purpose**: Populate filter dropdowns and date range inputs dynamically.

**Query Parameters**: None

**Response**: `MetricsFacets`

**Example Request**:
```
GET /api/metrics/facets
```

**Example Response**:
```json
{
  "operation_types": ["income", "outcome"],
  "business_types": ["B2B", "B2C"],
  "categories": ["administrative", "operational", "others", "sales", "suppliers"],
  "min_date": "2025-11-01",
  "max_date": "2026-10-28"
}
```

**Frontend Use Cases**:
- Populate category dropdown
- Populate operation type dropdown
- Set date range picker min/max boundaries
- Enable/disable filters based on available data

---

### 5. GET `/api/metrics/summary` - Summary Metrics
Retrieve aggregated metrics grouped by time period.

**Purpose**: Generate time-series data for charts and trend analysis.

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `group_by` | string | No | "month" | Grouping: "day", "week", or "month" |
| `start_date` | string (YYYY-MM-DD) | No | null | Start of date range |
| `end_date` | string (YYYY-MM-DD) | No | null | End of date range |
| `category` | string | No | null | Filter by category |
| `operation_type` | string | No | null | Filter by "income" or "outcome" |
| `business_type` | string | No | null | Filter by "B2B" or "B2C" |

**Response**: `MetricsSummaryItem[]`

**Example Request**:
```
GET /api/metrics/summary?group_by=month&start_date=2026-01-01&end_date=2026-10-31
```

**Example Response**:
```json
[
  {
    "period": "2026-01",
    "income": 99747.17,
    "outcome": 51690.68,
    "net": 48056.49
  },
  {
    "period": "2026-02",
    "income": 161924.67,
    "outcome": 24863.08,
    "net": 137061.59
  }
]
```

**Frontend Use Cases**:
- Render line/area charts for income/outcome trends
- Create dashboard widgets showing net metrics over time
- Analyze seasonal patterns with day/week/month grouping

---

### 6. GET `/api/metrics/alerts` - Spending Anomalies
Detect periods where spending exceeds baseline by a threshold.

**Purpose**: Identify unusual spending patterns that require attention.

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `threshold` | number | No | 0.3 | Percentage above baseline (0.3 = 30%) |
| `group_by` | string | No | "month" | Grouping: "day", "week", or "month" |
| `start_date` | string (YYYY-MM-DD) | No | null | Start of date range |
| `end_date` | string (YYYY-MM-DD) | No | null | End of date range |
| `business_type` | string | No | null | Filter by "B2B" or "B2C" |

**Response**: `MetricsAlert[]`

**Example Request**:
```
GET /api/metrics/alerts?threshold=0.5&group_by=month
```

**Frontend Use Cases**:
- Display warning badges on dashboard
- Create alerts list showing anomalies
- Notify users of unusual spending activity

---

### 7. GET `/api/metrics/categories/top` - Top Categories
Retrieve top-spending or top-earning categories.

**Purpose**: Identify which categories drive most income or consume most budget.

**Query Parameters**:
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `operation_type` | string | No | "outcome" | "income" or "outcome" |
| `limit` | number | No | 5 | Number of results (1-20) |
| `start_date` | string (YYYY-MM-DD) | No | null | Start of date range |
| `end_date` | string (YYYY-MM-DD) | No | null | End of date range |
| `business_type` | string | No | null | Filter by "B2B" or "B2C" |

**Response**: `TopCategoryItem[]`

**Example Request**:
```
GET /api/metrics/categories/top?operation_type=outcome&limit=5&business_type=B2B
```

**Frontend Use Cases**:
- Display pie/bar charts of category breakdown
- Show top spending categories in dashboard widgets
- Analyze where budget is concentrated

---

## Health Check

### GET `/health`
Simple health check endpoint.

**Response**: `{ "status": "ok" }`

---

## Error Handling

All endpoints return standardized HTTP status codes:

| Status | Description |
|--------|-------------|
| `200` | Successful request |
| `422` | Validation error (invalid parameters) |
| `500` | Server error |

**Example Error Response** (422):
```json
{
  "detail": [
    {
      "type": "value_error",
      "loc": ["query", "start_date"],
      "msg": "Value error, invalid date format",
      "input": "2026-13-01"
    }
  ]
}
```

---

## Implementation Notes

### Date Format
- All dates use ISO 8601 format: `YYYY-MM-DD`
- Use native JavaScript `Date` or libraries like `date-fns` or `Day.js` for parsing and formatting

### Null Handling
- Optional query parameters should be omitted entirely if not needed
- When `delta_pct` is null, it means the previous period had a net value of 0 (avoid division by zero)

### Data Consistency
- All mock data is seeded (seed=42) for consistency across requests
- Relative ordering of transactions is preserved

### Performance Considerations
- B2B/B2C endpoints return full transaction lists; consider pagination for large datasets
- Summary endpoint is efficient for aggregated analysis
- Facets endpoint is fast and can be called on mount

---

## Frontend Integration Checklist

- [ ] Configure API base URL (`http://localhost:8000` for development)
- [ ] Create API client/service layer (use Pinia actions)
- [ ] Implement error handling and retry logic
- [ ] Add loading states for async requests
- [ ] Handle date parsing and formatting consistently
- [ ] Implement caching strategy (consider storing facets in Pinia)
- [ ] Add TypeScript types for all responses
- [ ] Test all filters and date range combinations

---

## Related Documentation

- [Component Specifications](../components/)
- [State Management Specifications](../state-management/)
- [API Client Implementation](./API-CLIENT.md) (to be created)
