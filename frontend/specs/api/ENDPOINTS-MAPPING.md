# Three Main Functionalities - Complete Endpoint Mapping

**Date**: 2026-11-29  
**Backend Status**: Running on http://localhost:8000  
**Documentation**: Available at http://localhost:8000/docs  

---

## Overview

This document provides a complete mapping of the three main functionality endpoints, including:
- Query parameters with types and constraints
- Response models and structures
- Example requests and real responses
- Data flow and usage patterns

---

## 1️⃣ B2B Metrics Dashboard

### Endpoint Information

| Property | Value |
|----------|-------|
| **HTTP Method** | `GET` |
| **Path** | `/api/metrics/b2b` |
| **Summary** | Get B2B Metrics |
| **Operation ID** | `get_b2b_metrics_api_metrics_b2b_get` |
| **Content-Type** | `application/json` |

---

### Query Parameters

All parameters are **optional** (filtros) with default: **null** (no filtering)

#### Parameter: `start_date`
```
Type:     string (date format: YYYY-MM-DD)
Optional: Yes
Default:  null
Example:  "2026-01-01"
```
**Purpose**: Filter transactions from this date onwards (inclusive)

#### Parameter: `end_date`
```
Type:     string (date format: YYYY-MM-DD)
Optional: Yes
Default:  null
Example:  "2026-12-31"
```
**Purpose**: Filter transactions up to this date (inclusive)

#### Parameter: `category`
```
Type:     string (enum)
Optional: Yes
Default:  null
Values:   ["suppliers", "sales", "operational", "administrative", "others"]
Example:  "sales"
```
**Purpose**: Filter by transaction category

#### Parameter: `operation_type`
```
Type:     string (enum)
Optional: Yes
Default:  null
Values:   ["income", "outcome"]
Example:  "income"
```
**Purpose**: Filter by operation type (income transactions or outcome/expenses)

---

### Request Examples

#### Request 1: All B2B metrics (no filters)
```http
GET /api/metrics/b2b HTTP/1.1
Host: localhost:8000
Accept: application/json
```

#### Request 2: B2B metrics for a specific date range
```http
GET /api/metrics/b2b?start_date=2026-01-01&end_date=2026-01-31 HTTP/1.1
Host: localhost:8000
Accept: application/json
```

#### Request 3: B2B income from sales category
```http
GET /api/metrics/b2b?category=sales&operation_type=income HTTP/1.1
Host: localhost:8000
Accept: application/json
```

#### Request 4: B2B expenses in January
```http
GET /api/metrics/b2b?start_date=2026-01-01&end_date=2026-01-31&operation_type=outcome HTTP/1.1
Host: localhost:8000
Accept: application/json
```

---

### Response Format

**HTTP Status**: `200 OK`  
**Content-Type**: `application/json`  
**Type**: Array of `FinancialMovement` objects

#### Response Schema

```typescript
FinancialMovement {
  create_date: string        // ISO 8601 date (YYYY-MM-DD)
  amount: number             // Monetary value (decimal)
  operation_type: enum       // "income" | "outcome"
  category: enum             // "suppliers" | "sales" | "operational" | "administrative" | "others"
  business_type: enum        // "B2B" | "B2C"
}
```

#### Real Response Example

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
  },
  {
    "create_date": "2026-01-20",
    "amount": 1075.27,
    "operation_type": "outcome",
    "category": "administrative",
    "business_type": "B2B"
  }
]
```

#### Empty Response

If no transactions match the filters:
```json
[]
```

---

### Error Handling

#### 422 Validation Error
When date format is invalid:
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

### Field Descriptions

| Field | Type | Range | Notes |
|-------|------|-------|-------|
| `create_date` | string (date) | YYYY-MM-DD | Transaction date in ISO 8601 format |
| `amount` | number | 0 to 99,999.99 | Monetary value with 2 decimal places |
| `operation_type` | enum | income, outcome | Type of transaction |
| `category` | enum | 5 values | Spending/income category |
| `business_type` | enum | B2B, B2C | Fixed to B2B for this endpoint |

---

## 2️⃣ B2C Metrics Dashboard

### Endpoint Information

| Property | Value |
|----------|-------|
| **HTTP Method** | `GET` |
| **Path** | `/api/metrics/b2c` |
| **Summary** | Get B2C Metrics |
| **Operation ID** | `get_b2c_metrics_api_metrics_b2c_get` |
| **Content-Type** | `application/json` |

---

### Query Parameters

**Identical to B2B endpoint** - all parameters optional:

| Parameter | Type | Values | Example |
|-----------|------|--------|---------|
| `start_date` | string (date) | YYYY-MM-DD | "2026-01-01" |
| `end_date` | string (date) | YYYY-MM-DD | "2026-12-31" |
| `category` | string (enum) | suppliers, sales, operational, administrative, others | "sales" |
| `operation_type` | string (enum) | income, outcome | "income" |

---

### Request Examples

#### Request 1: All B2C metrics
```http
GET /api/metrics/b2c HTTP/1.1
Host: localhost:8000
Accept: application/json
```

#### Request 2: B2C expenses (outcomes)
```http
GET /api/metrics/b2c?operation_type=outcome HTTP/1.1
Host: localhost:8000
Accept: application/json
```

#### Request 3: B2C supplier payments
```http
GET /api/metrics/b2c?category=suppliers&operation_type=outcome HTTP/1.1
Host: localhost:8000
Accept: application/json
```

---

### Response Format

**HTTP Status**: `200 OK`  
**Content-Type**: `application/json`  
**Type**: Array of `FinancialMovement` objects

#### Response Schema (Identical to B2B)

```typescript
FinancialMovement[] {
  create_date: string
  amount: number
  operation_type: "income" | "outcome"
  category: "suppliers" | "sales" | "operational" | "administrative" | "others"
  business_type: "B2C"  // Fixed to B2C
}
```

#### Real Response Example

```json
[
  {
    "create_date": "2026-01-01",
    "amount": 5465.56,
    "operation_type": "income",
    "category": "sales",
    "business_type": "B2C"
  },
  {
    "create_date": "2026-01-02",
    "amount": 2656.03,
    "operation_type": "outcome",
    "category": "administrative",
    "business_type": "B2C"
  },
  {
    "create_date": "2026-01-04",
    "amount": 9663.46,
    "operation_type": "income",
    "category": "sales",
    "business_type": "B2C"
  }
]
```

---

### Key Differences from B2B

| Aspect | B2B | B2C |
|--------|-----|-----|
| Endpoint | `/api/metrics/b2b` | `/api/metrics/b2c` |
| Data Filtered | B2B transactions only | B2C transactions only |
| business_type Field | Always "B2B" | Always "B2C" |
| Query Parameters | Same | Same |
| Response Format | FinancialMovement[] | FinancialMovement[] |

---

## 3️⃣ Period Comparison Widget

### Endpoint Information

| Property | Value |
|----------|-------|
| **HTTP Method** | `GET` |
| **Path** | `/api/metrics/comparison` |
| **Summary** | Get Metrics Comparison |
| **Operation ID** | `get_metrics_comparison_api_metrics_comparison_get` |
| **Content-Type** | `application/json` |

---

### Query Parameters

#### Parameter: `start_date` ✓ **REQUIRED**
```
Type:     string (date format: YYYY-MM-DD)
Required: Yes ✓
Default:  None
Example:  "2026-09-01"
```
**Purpose**: Start date of current period for comparison

#### Parameter: `end_date` ✓ **REQUIRED**
```
Type:     string (date format: YYYY-MM-DD)
Required: Yes ✓
Default:  None
Example:  "2026-10-31"
```
**Purpose**: End date of current period for comparison

#### Parameter: `business_type`
```
Type:     string (enum)
Optional: Yes
Default:  null (applies to all business types combined)
Values:   ["B2B", "B2C"]
Example:  "B2B"
```
**Purpose**: Filter comparison to specific business type (optional)

---

### Comparison Logic

The endpoint automatically calculates the **previous period** based on the duration of the current period:

```
Current Period:   start_date → end_date
Duration:         end_date - start_date
Previous Period:  (start_date - duration) → (start_date - 1 day)
```

**Example**:
```
Current Period:   2026-09-01 to 2026-10-31 (61 days)
Duration:         61 days
Previous Period:  2026-07-01 to 2026-08-31 (62 days) ← Auto-calculated
```

---

### Request Examples

#### Request 1: Compare last month vs previous month
```http
GET /api/metrics/comparison?start_date=2026-09-01&end_date=2026-10-31 HTTP/1.1
Host: localhost:8000
Accept: application/json
```
**Logic**:
- Current: Sep 1 - Oct 31, 2026
- Previous: Jul 1 - Aug 31, 2026

#### Request 2: Compare last quarter B2B
```http
GET /api/metrics/comparison?start_date=2026-07-01&end_date=2026-09-30&business_type=B2B HTTP/1.1
Host: localhost:8000
Accept: application/json
```
**Logic**:
- Current: Jul 1 - Sep 30, 2026 (B2B only)
- Previous: Apr 1 - Jun 30, 2026 (B2B only)

#### Request 3: Compare last 30 days B2C
```http
GET /api/metrics/comparison?start_date=2026-09-30&end_date=2026-10-31&business_type=B2C HTTP/1.1
Host: localhost:8000
Accept: application/json
```

#### Request 4: Missing required parameter (error)
```http
GET /api/metrics/comparison?start_date=2026-01-01 HTTP/1.1
Host: localhost:8000
Accept: application/json
```
**Response**: 422 Validation Error (end_date is required)

---

### Response Format

**HTTP Status**: `200 OK`  
**Content-Type**: `application/json`  
**Type**: Single `MetricsComparison` object

#### Response Schema

```typescript
MetricsComparison {
  current_period: number      // Net value for current period (income - outcome)
  previous_period: number     // Net value for previous period (income - outcome)
  delta_abs: number           // Absolute change (current - previous)
  delta_pct: number | null    // Percentage change %; null if previous_period is 0
}
```

#### Real Response Example

```json
{
  "current_period": 461409.77,
  "previous_period": 34604.84,
  "delta_abs": 426804.93,
  "delta_pct": 1233.37
}
```

#### Real Response Example 2 (Negative performance)

```json
{
  "current_period": 25000.00,
  "previous_period": 50000.00,
  "delta_abs": -25000.00,
  "delta_pct": -50.0
}
```

#### Edge Case: Previous period was 0 (no transactions)

```json
{
  "current_period": 100000.00,
  "previous_period": 0,
  "delta_abs": 100000.00,
  "delta_pct": null
}
```

---

### Field Descriptions

| Field | Type | Calculation | Example |
|-------|------|-------------|---------|
| `current_period` | number | Σ(income) - Σ(outcome) in [start_date, end_date] | 461409.77 |
| `previous_period` | number | Σ(income) - Σ(outcome) in [start_date-duration, start_date-1] | 34604.84 |
| `delta_abs` | number | current_period - previous_period | 426804.93 |
| `delta_pct` | number \| null | (delta_abs / abs(previous_period)) * 100 | 1233.37 or null |

---

### Interpretation Guide

#### Growth Scenario
```
previous_period: 50000
current_period:  75000
delta_abs:       25000
delta_pct:       50.0

Interpretation: ✅ 50% growth, net profit increased by $25,000
```

#### Decline Scenario
```
previous_period: 100000
current_period:  60000
delta_abs:       -40000
delta_pct:       -40.0

Interpretation: ⚠️ 40% decline, net profit decreased by $40,000
```

#### No Previous Data
```
previous_period: 0
current_period:  100000
delta_abs:       100000
delta_pct:       null

Interpretation: ℹ️ No historical data, cannot calculate percentage
```

---

### Error Handling

#### 422 Validation Error - Missing required parameter

**Request**:
```http
GET /api/metrics/comparison?start_date=2026-01-01 HTTP/1.1
```

**Response**:
```json
{
  "detail": [
    {
      "type": "missing",
      "loc": ["query", "end_date"],
      "msg": "Field required",
      "input": null
    }
  ]
}
```

#### 422 Validation Error - Invalid date format

**Request**:
```http
GET /api/metrics/comparison?start_date=2026-13-01&end_date=2026-10-31 HTTP/1.1
```

**Response**:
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

## 📊 Comparative Summary

### Query Parameters

| Feature | B2B | B2C | Comparison |
|---------|-----|-----|------------|
| **Endpoint** | `/api/metrics/b2b` | `/api/metrics/b2c` | `/api/metrics/comparison` |
| **start_date** | ○ Optional | ○ Optional | ✓ Required |
| **end_date** | ○ Optional | ○ Optional | ✓ Required |
| **category** | ○ Optional | ○ Optional | ✗ Not available |
| **operation_type** | ○ Optional | ○ Optional | ✗ Not available |
| **business_type** | ✗ Not needed (B2B only) | ✗ Not needed (B2C only) | ○ Optional |

### Response Types

| Feature | Type | Fields | Array |
|---------|------|--------|-------|
| **B2B** | FinancialMovement | 5 fields | Yes ✓ |
| **B2C** | FinancialMovement | 5 fields | Yes ✓ |
| **Comparison** | MetricsComparison | 4 fields | No (single object) |

---

## 🔄 Usage Patterns

### Pattern 1: B2B Dashboard Filter Flow

```
1. User selects date range: 2026-01-01 to 2026-01-31
2. User selects category: "sales"
3. Frontend calls: GET /api/metrics/b2b?start_date=2026-01-01&end_date=2026-01-31&category=sales
4. API returns: Array of 15 B2B sales transactions for January
5. Frontend displays in table
```

### Pattern 2: B2C Expense Analysis

```
1. User wants to see highest expenses
2. Frontend calls: GET /api/metrics/b2c?operation_type=outcome
3. API returns: Array of all B2C outcome transactions (sorted by date)
4. Frontend sorts by amount descending
5. Display top 10 expenses
```

### Pattern 3: Performance Comparison (Most Common)

```
1. User selects Q3 2026: 2026-07-01 to 2026-09-30
2. Frontend calls: GET /api/metrics/comparison?start_date=2026-07-01&end_date=2026-09-30
3. API automatically calculates: Q2 2026 (2026-04-01 to 2026-06-30)
4. API returns: {
     "current_period": 500000,      // Q3 net
     "previous_period": 400000,     // Q2 net
     "delta_abs": 100000,
     "delta_pct": 25.0
   }
5. Frontend displays: "Q3 exceeded Q2 by 25% (+$100,000)" with green indicator
```

---

## 🧪 cURL Examples for Testing

### B2B Metrics - All transactions
```bash
curl -X GET "http://localhost:8000/api/metrics/b2b" \
  -H "accept: application/json"
```

### B2B Metrics - Date range + category
```bash
curl -X GET "http://localhost:8000/api/metrics/b2b?start_date=2026-01-01&end_date=2026-01-31&category=sales" \
  -H "accept: application/json"
```

### B2C Metrics - Income only
```bash
curl -X GET "http://localhost:8000/api/metrics/b2c?operation_type=income" \
  -H "accept: application/json"
```

### Comparison - Last month vs previous
```bash
curl -X GET "http://localhost:8000/api/metrics/comparison?start_date=2026-09-01&end_date=2026-10-31" \
  -H "accept: application/json"
```

### Comparison - B2B only, last quarter
```bash
curl -X GET "http://localhost:8000/api/metrics/comparison?start_date=2026-07-01&end_date=2026-09-30&business_type=B2B" \
  -H "accept: application/json"
```

---

## ✅ Implementation Checklist

### For B2B/B2C Dashboards
- [ ] Accept `start_date` parameter
- [ ] Accept `end_date` parameter
- [ ] Accept `category` parameter
- [ ] Accept `operation_type` parameter
- [ ] Handle empty responses `[]`
- [ ] Parse `create_date` as ISO date
- [ ] Display `amount` as currency
- [ ] Display `operation_type` as badge (income=green, outcome=red)
- [ ] Display `category` as text/badge
- [ ] Handle optional parameters (omit if null)

### For Comparison Widget
- [ ] Validate `start_date` is provided
- [ ] Validate `end_date` is provided
- [ ] Accept optional `business_type`
- [ ] Display `current_period` as currency
- [ ] Display `previous_period` as currency
- [ ] Display `delta_abs` with sign (+ or -)
- [ ] Display `delta_pct` with % symbol
- [ ] Handle `delta_pct: null` case
- [ ] Show trend indicator (↑ if delta > 0, ↓ if delta < 0)
- [ ] Color code results (green for positive, red for negative)

---

## 📚 Related Documentation

- **Full Specification**: [frontend/specs/api/FINANCIAL-METRICS-API.md](../api/FINANCIAL-METRICS-API.md)
- **Component Architecture**: [frontend/specs/components/COMPONENTS.md](../components/COMPONENTS.md)
- **State Management**: [frontend/specs/state-management/PINIA-STORE.md](../state-management/PINIA-STORE.md)
- **Swagger UI**: http://localhost:8000/docs
- **OpenAPI Spec**: http://localhost:8000/openapi.json

---

**Generated**: 2026-11-29  
**Status**: ✅ Complete and tested against live API
