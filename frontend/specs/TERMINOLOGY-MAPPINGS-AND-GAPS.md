# Terminology Mappings & API Field Discrepancies

**Date**: 2026-11-29  
**Purpose**: Document all wording/terminology differences between PM specifications and actual API field names  
**Status**: To be resolved in specs and documentation (NOT in implementation code)

---

## 🎯 Overview

This document identifies where:
1. **PM/Design terminology** (what was promised/designed)
2. **Actual API field names** (what the backend really returns)
3. **Frontend implementation** (what we tell developers to build)

...might have misalignments.

**Resolution Strategy**: Update specs to clarify the mapping, so developers understand both the PM's intent AND the actual API contract.

---

## 🔴 Critical Discrepancies

### 1. Operation Type Naming: "Expense" vs "outcome"

#### PM/Design Terminology
- **Used in COMPONENT-SPECS.md**: "Operation Type Toggle (Income/Outcome)"
- **Used in COMPONENT-SPECS.md**: "Income" and "Outcome" as UI labels
- **Used in business language**: "expenses", "costs", "spending"
- **Used in filter descriptions**: "Outcome transactions", "Outcome summary"

#### Actual API Field Names
```typescript
OperationType = Literal["income", "outcome"]
// Backend returns: "income" | "outcome"
// Query parameter: ?operation_type=income or ?operation_type=outcome
```

#### Current Spec Status
✅ ENDPOINTS-MAPPING.md correctly documents the API uses `outcome` (not "expense")  
✅ HOOKS-SPECS.md correctly uses `operation_type` parameter  
✅ API-SERVICE-LAYER.md correctly maps to `operation_type`  
❌ COMPONENT-SPECS.md uses mixed language (UI shows "Income/Outcome" toggle, text says "expense")

#### Resolution Required
**COMPONENT-SPECS.md** needs clarification:
- UI labels can be "Income" and "Outcome" or "Income" and "Expenses" (design choice)
- Internal state variable should be `operationType: OperationType`
- Query parameter must be `operation_type` (snake_case, matches API)
- Documentation should clarify: Outcome = Expense/Cost for business users

#### Decision Made
✅ **Keep in specs**: API uses `operation_type` with values `"income"` or `"outcome"`  
✅ **Keep in specs**: UI can display "Income" and "Expenses" for business readability  
✅ **Keep in specs**: Internal state uses `operationType` (camelCase, matches TS convention)  
✅ **Keep in specs**: Query params use `operation_type` (snake_case, matches API)

---

### 2. Dashboard Type Naming: "B2B/B2C" vs Implementation Reality

#### PM/Design Terminology
- **Feature 1**: "B2B Dashboard"
- **Feature 2**: "B2C Dashboard"  
- **Filter option**: Can filter by business type in some contexts

#### Actual API Reality
```typescript
// B2B endpoint - ALWAYS returns B2B only, no business_type filter
GET /api/metrics/b2b
  Returns: FinancialMovement[] with business_type="B2B" in every row

// B2C endpoint - ALWAYS returns B2C only, no business_type filter
GET /api/metrics/b2c
  Returns: FinancialMovement[] with business_type="B2C" in every row

// Comparison endpoint - CAN filter by business_type
GET /api/metrics/comparison?business_type=B2B
  Returns: MetricsComparison for selected business type
```

#### Current Spec Status
✅ ENDPOINTS-MAPPING.md correctly documents:
   - B2B endpoint always returns B2B
   - B2C endpoint always returns B2C
   - `business_type` is fixed per endpoint, not a query parameter
  
❌ COMPONENT-SPECS.md suggests possible business_type filtering on B2B/B2C dashboards (not available)  
⚠️ HOOKS-SPECS.md doesn't clarify that B2B/B2C endpoints ignore business_type parameter

#### Resolution Required
**COMPONENT-SPECS.md** needs clarification:
- B2B Dashboard does NOT need a business_type filter (endpoint always B2B)
- B2C Dashboard does NOT need a business_type filter (endpoint always B2C)
- Only the Comparison Widget needs business_type filtering capability
- Do not add UI for business_type selection in B2B/B2C dashboards

**HOOKS-SPECS.md** needs clarification:
- `useB2BMetrics()` hook should NOT accept business_type parameter
- `useB2CMetrics()` hook should NOT accept business_type parameter
- Only `useMetricsComparison()` accepts optional business_type parameter

#### Decision Made
✅ **Keep in specs**: Each endpoint (B2B, B2C) is business-type-locked in backend  
✅ **Keep in specs**: B2B/B2C dashboard components should NOT have business_type filter UI  
✅ **Keep in specs**: Only Comparison Widget needs business_type selector  
✅ **Update in specs**: Remove any references to business_type filtering in B2B/B2C hook parameters

---

### 3. Field Name Case Conventions: snake_case vs camelCase

#### PM/Design Terminology
- **TypeScript type definitions**: `create_date`, `operation_type`, `business_type` (snake_case)
- **React component state**: typically camelCase (`startDate`, `operationType`)
- **Internal hooks**: typically camelCase (`useB2BMetrics`)

#### Actual API Response Format
```json
{
  "create_date": "2026-01-05",      // snake_case from API
  "amount": 5260.11,                 // snake_case from API
  "operation_type": "income",        // snake_case from API
  "category": "sales",               // snake_case from API
  "business_type": "B2B"             // snake_case from API
}
```

#### Query Parameters (API)
```
// All query parameters are snake_case
?start_date=2026-01-01
?end_date=2026-12-31
?operation_type=income
?category=sales
?business_type=B2B
```

#### Current Spec Status
✅ ENDPOINTS-MAPPING.md correctly shows snake_case for API  
✅ API-SERVICE-LAYER.md shows transformation/mapping pattern  
⚠️ HOOKS-SPECS.md uses camelCase for hook parameters (correct for TS, but could be clearer)  
⚠️ COMPONENT-SPECS.md mixes both without clear guidance

#### Resolution Required
**All specs** need consistent guidance:
- **API responses**: Always snake_case (from backend)
- **TypeScript interfaces**: Always snake_case (match API contracts)
- **React component state**: Can be camelCase or snake_case (developer choice)
- **Hook parameters**: Recommend snake_case to match API (or document the mapping)
- **API service layer**: Document the mapping explicitly

#### Decision Made
✅ **Keep in specs**: API responses remain snake_case (immutable, from backend)  
✅ **Keep in specs**: TS interfaces use snake_case (match API)  
✅ **Update in specs**: API-SERVICE-LAYER.md should document case mapping clearly  
✅ **Update in specs**: HOOKS-SPECS.md should clarify parameter naming conventions

---

### 4. Parameter Naming: start_date/end_date vs dateRange

#### PM/Design Terminology
- **Filter concept**: Date range filtering
- **UI component**: "Start Date" and "End Date" pickers (suggested in COMPONENT-SPECS.md)
- **Hook parameter**: Could be `dateRange` object or separate `startDate`/`endDate`

#### Actual API Parameter Names
```typescript
// API expects TWO separate parameters:
?start_date=YYYY-MM-DD
?end_date=YYYY-MM-DD

// API does NOT understand:
?dateRange=...
?date[from]=...
?date[to]=...
```

#### Current Spec Status
✅ ENDPOINTS-MAPPING.md correctly documents `start_date` and `end_date`  
✅ API-SERVICE-LAYER.md correctly maps to these parameters  
❌ HOOKS-SPECS.md could be clearer about parameter naming  
❌ COMPONENT-SPECS.md suggests state variable names but doesn't align them with hook parameters

#### Resolution Required
**HOOKS-SPECS.md** needs explicit parameter documentation:
```typescript
// Good ✅
useB2BMetrics({
  start_date: "2026-01-01",
  end_date: "2026-12-31",
  category: "sales",
  operation_type: "income"
})

// Bad ❌
useB2BMetrics({
  dateRange: { from: "...", to: "..." },
  ...
})
```

**COMPONENT-SPECS.md** needs to clarify:
- Component internal state can use `startDate` and `endDate` (camelCase)
- Hook call must map to `start_date` and `end_date` (snake_case)
- Show the mapping explicitly in code examples

#### Decision Made
✅ **Keep in specs**: Hook parameters use snake_case to match API: `start_date`, `end_date`  
✅ **Keep in specs**: Component state can use camelCase internally  
✅ **Update in specs**: Show explicit mapping in examples: `{ start_date: startDate, end_date: endDate }`

---

### 5. Category Values: Exact Enum Names

#### PM/Design Terminology
- **Mentioned as filters**: "category filtering"
- **Business categories**: suppliers, sales, operational, administrative, others

#### Actual API Category Values
```typescript
Category = Literal["suppliers", "sales", "operational", "administrative", "others"]

// EXACT VALUES REQUIRED:
✅ "suppliers"       (not "supplier" or "vendor")
✅ "sales"           (not "revenue" or "income")
✅ "operational"     (not "operations")
✅ "administrative"  (not "admin")
✅ "others"          (not "other" or "misc")
```

#### Current Spec Status
✅ All specs document the exact enum values correctly  
✅ No terminological discrepancy here  
⚠️ But developers need to know: These are EXACT strings, typos break queries

#### Resolution Required
**COMPONENT-SPECS.md** should add:
- Clear category value reference with exact strings
- Note about exact string matching (no typos)
- Example dropdown options

#### Decision Made
✅ **Keep in specs**: Document exact category enum values  
✅ **Update in specs**: Add a "Common Mistakes" section warning about exact strings

---

## 🟡 Minor Ambiguities (Not Blockers)

### A. "Metrics" Terminology

**What PM might mean**: Dashboard showing financial metrics/KPIs  
**What API actually does**: Returns raw FinancialMovement records (not aggregated metrics)  
**Status**: Well documented in ENDPOINTS-MAPPING.md, no action needed

### B. "Filter" vs "Query Parameters"

**What PM might say**: "Filter the dashboard"  
**What API actually does**: Query parameters in URL  
**Status**: Docs correctly explain this, good

### C. "Business Type" vs "Segment"

**What PM might say**: Market segment (B2B, B2C)  
**What API uses**: `business_type` field  
**Status**: Correctly documented, but inconsistent naming in some components

---

## ✅ Resolutions Summary Table

| Issue | Spec File | Required Change | Status |
|-------|-----------|-----------------|--------|
| "Outcome" vs "Expense" terminology | COMPONENT-SPECS.md | Clarify UI labels vs API names | 🔴 TODO |
| B2B/B2C business_type filtering | COMPONENT-SPECS.md, HOOKS-SPECS.md | Remove from B2B/B2C, keep only in Comparison | 🔴 TODO |
| Case conventions (snake vs camel) | API-SERVICE-LAYER.md | Document mapping strategy | 🔴 TODO |
| Parameter naming consistency | HOOKS-SPECS.md | Clarify start_date/end_date naming | 🔴 TODO |
| Category exact values | COMPONENT-SPECS.md | Add "exact string" warning | 🟡 NICE-TO-HAVE |

---

## 📝 Updated Specification Sections Needed

### For COMPONENT-SPECS.md:

```markdown
#### Field Name Conventions
- **API Response**: Uses snake_case (create_date, operation_type, business_type)
- **React State**: Can use camelCase (startDate, operationType) for readability
- **Hook Calls**: Must use snake_case to match API: { start_date, end_date, category, operation_type }
- **UI Labels**: Use business-friendly names (see mapping below)

#### Terminology Mapping

| Business Term | API Field | Query Param | TS Type | UI Label | Notes |
|---------------|-----------|------------|---------|----------|-------|
| Expense/Cost | `operation_type: "outcome"` | `operation_type=outcome` | `OperationType` | "Expenses" | API uses "outcome" |
| Revenue/Income | `operation_type: "income"` | `operation_type=income` | `OperationType` | "Income" | API uses "income" |
| Start Date | `create_date` (minimum) | `start_date=YYYY-MM-DD` | `string` | "Start Date" | Query format required |
| End Date | `create_date` (maximum) | `end_date=YYYY-MM-DD` | `string` | "End Date" | Query format required |
| Classification | `category` enum | `category=...` | `Category` | "Category" | Must use exact values |
| Market Type | `business_type` | N/A for B2B/B2C endpoints | `BusinessType` | "Business Type" | B2B/B2C endpoints lock this |

#### Category Exact Values (Copy-Paste Safe)
```
"suppliers"       - Supplier/vendor payments
"sales"           - Sales revenue
"operational"     - Operational expenses
"administrative"  - Administrative costs
"others"          - Other miscellaneous
```
**⚠️ IMPORTANT**: These strings are case-sensitive and must match exactly.
```

### For HOOKS-SPECS.md:

```markdown
#### Hook Parameter Conventions
All hook parameters use snake_case to match API query parameters:

**useB2BMetrics** (does NOT accept business_type):
```typescript
useB2BMetrics({
  start_date?: string,          // API param: start_date
  end_date?: string,            // API param: end_date
  category?: Category,          // API param: category
  operation_type?: OperationType // API param: operation_type
})
```

**useB2CMetrics** (does NOT accept business_type):
```typescript
useB2CMetrics({
  start_date?: string,
  end_date?: string,
  category?: Category,
  operation_type?: OperationType
})
```

**useMetricsComparison** (accepts business_type):
```typescript
useMetricsComparison({
  start_date: string,           // REQUIRED: ISO date
  end_date: string,             // REQUIRED: ISO date
  business_type?: BusinessType  // Optional: defaults to both B2B+B2C
})
```

#### Component State vs Hook Params
Components can use camelCase internally, but must map to snake_case for hook calls:
```typescript
// Component internal state (camelCase OK)
const [startDate, setStartDate] = useState("2026-01-01");
const [operationType, setOperationType] = useState<OperationType>("income");

// Hook call (must use snake_case)
const { data, loading, error } = useB2BMetrics({
  start_date: startDate,
  operation_type: operationType
});
```
```

### For API-SERVICE-LAYER.md:

```markdown
#### Case Convention Transformation
The API response always uses snake_case. The service layer should preserve this:

**Don't transform** (keep API response as-is):
```typescript
interface FinancialMovement {
  create_date: string;        // ✅ Keep as-is from API
  amount: number;
  operation_type: OperationType;
  category: Category;
  business_type: BusinessType;
}
```

**Do transform** (parameter objects to API query string):
```typescript
// Component/hook uses camelCase
{ startDate: "2026-01-01", operationType: "income" }

// Service layer transforms to API format
// ?start_date=2026-01-01&operation_type=income
```

**Example transform**:
```typescript
function buildQueryParams(filters: {
  start_date?: string;
  end_date?: string;
  category?: string;
  operation_type?: string;
}): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.start_date) params.append('start_date', filters.start_date);
  if (filters.end_date) params.append('end_date', filters.end_date);
  if (filters.category) params.append('category', filters.category);
  if (filters.operation_type) params.append('operation_type', filters.operation_type);
  return params;
}
```
```

---

## 🎓 Developer Checklist

When implementing, verify:

- [ ] API responses use snake_case (create_date, operation_type, etc.)
- [ ] Hook parameters use snake_case to match API
- [ ] Component state can use camelCase (startDate, operationType)
- [ ] Category values are EXACT strings: ["suppliers", "sales", "operational", "administrative", "others"]
- [ ] Operation type values are EXACT: "income" or "outcome"
- [ ] B2B/B2C endpoints do NOT accept business_type query parameter
- [ ] Only Comparison endpoint accepts business_type filtering
- [ ] Date format is always ISO 8601: YYYY-MM-DD
- [ ] UI labels can be "Income" and "Expenses" (friendly) but API uses "income" and "outcome"

---

## 🔗 Related Files

- **ENDPOINTS-MAPPING.md**: API contract (source of truth for field names)
- **API-SERVICE-LAYER.md**: Service layer implementation (transforms and validates)
- **HOOKS-SPECS.md**: Hook contracts (parameter naming)
- **COMPONENT-SPECS.md**: Component implementation (UI labels vs API fields)

---

**Status**: 🔴 This document identifies gaps; implementation team must address in referenced specs above.  
**Last Updated**: 2026-11-29  
**Branch**: `feature/frontend-specs`
