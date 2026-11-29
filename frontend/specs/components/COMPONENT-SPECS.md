# Component Specifications

**Date**: 2026-11-29  
**Technology Stack**: React 18+ with TypeScript + Vite  
**UI Framework**: Custom (Recharts for charts, Tailwind CSS for styling)  
**State Management**: React hooks + Custom hooks  
**Reference**: See [TERMINOLOGY-MAPPINGS-AND-GAPS.md](../TERMINOLOGY-MAPPINGS-AND-GAPS.md) for field name conventions

---

## ⚠️ Important: Field Name Conventions

**For all components in this spec:**

| Concept | API Returns | Query Param | Component State | UI Label | Notes |
|---------|-------------|-------------|-----------------|----------|-------|
| Expense/Cost | `"outcome"` | `operation_type=outcome` | `operationType` | "Expenses" or "Outcomes" | API uses "outcome", UI can be friendly |
| Revenue/Income | `"income"` | `operation_type=income` | `operationType` | "Income" or "Revenue" | API uses "income" |
| Start Date | (minimum of `create_date`) | `start_date=YYYY-MM-DD` | `startDate` | "Start Date" | Query format required |
| End Date | (maximum of `create_date`) | `end_date=YYYY-MM-DD` | `endDate` | "End Date" | Query format required |
| Category | enum value | `category=...` | `category` | "Category" | Use exact values only |
| Business Type | `"B2B"` or `"B2C"` | **Not available for B2B/B2C endpoints** | N/A | "Business Type" | Only for Comparison Widget |

**Category Exact Values** (must match exactly - case sensitive):
```
"suppliers"       - Supplier/vendor payments
"sales"           - Sales revenue
"operational"     - Operational expenses
"administrative"  - Administrative costs
"others"          - Other miscellaneous items
```

---

## Overview

Three main components implement the financial metrics dashboard functionality:

1. **B2B Dashboard** - Displays B2B financial transactions with filtering
   - **Important**: Does NOT have business_type filter (endpoint is B2B-locked)
2. **B2C Dashboard** - Displays B2C financial transactions with filtering
   - **Important**: Does NOT have business_type filter (endpoint is B2C-locked)
3. **Comparison Widget** - Shows period-over-period performance metrics
   - **Important**: HAS optional business_type filter

---

## 1️⃣ B2B Dashboard Component

### Purpose
Display B2B financial metrics with optional filtering by date range, category, and operation type.

### Location
`src/components/dashboards/B2BDashboard.tsx`

### Component Props

```typescript
interface B2BDashboardProps {
  defaultStartDate?: string;      // ISO date YYYY-MM-DD, optional
  defaultEndDate?: string;        // ISO date YYYY-MM-DD, optional
  defaultCategory?: Category;     // Optional filter
  defaultOperationType?: OperationType; // Optional filter
  onFilterChange?: (filters: MetricsFilters) => void; // Optional callback
}
```

### State Management

**Using custom hook `useB2BMetrics`**:

```typescript
const { data, loading, error } = useB2BMetrics({
  start_date: startDate,
  end_date: endDate,
  category,
  operation_type: operationType,
});
```

### Internal State

```typescript
const [startDate, setStartDate] = useState<string | undefined>(
  defaultStartDate
);
const [endDate, setEndDate] = useState<string | undefined>(
  defaultEndDate
);
const [category, setCategory] = useState<Category | undefined>(
  defaultCategory
);
const [operationType, setOperationType] = useState<OperationType | undefined>(
  defaultOperationType
);
```

### UI Structure

```
┌─────────────────────────────────────────────┐
│          B2B Dashboard                      │
├─────────────────────────────────────────────┤
│  [Filter Controls]                          │
│  ├─ Start Date Picker                       │
│  ├─ End Date Picker                         │
│  ├─ Category Dropdown                       │
│  └─ Operation Type: "Income" / "Expenses"   │ ⚠️ See API mapping above
├─────────────────────────────────────────────┤
│  [Stats Summary] (if data)                  │
│  ├─ Total Transactions                      │
│  ├─ Total Income                            │
│  ├─ Total Expenses                          │ ⚠️ UI says "Expenses", API says "outcome"
│  └─ Net Profit                              │
├─────────────────────────────────────────────┤
│  [Data Table/List]                          │
│  ├─ Date | Category | Type | Amount        │
│  ├─ Row 1                                   │
│  ├─ Row 2                                   │
│  └─ ... (paginated if needed)               │
│                                             │
│  [Loading State - Skeleton]                 │
│  [Empty State - No data message]            │
│  [Error State - Error banner]               │
└─────────────────────────────────────────────┘
```

**⚠️ CRITICAL**: B2B Dashboard does NOT have a business_type filter because the API endpoint `/api/metrics/b2b` always returns B2B-only data.

### Component Features

**Filter Panel**:
- Date range picker (optional, independent) - sends as `start_date` and `end_date`
- Category dropdown (optional): must use exact values: ["suppliers", "sales", "operational", "administrative", "others"]
- Operation type selector (optional): sends `income` or `outcome` as `operation_type` parameter
- Reset filters button
- Auto-fetch on filter change
- **NO business_type selector** (this endpoint is B2B-locked)

**Data Display**:
- Table with columns: Date | Category | Type | Amount
- Format amount as currency ($X,XXX.XX)
- Color coding: income (green), outcome/expense (red)
- Sortable columns (by date, amount)
- Pagination if >50 items

**States**:
- Loading: Show skeleton loaders
- Empty: "No transactions found"
- Error: Red banner with error message + retry button
- Success: Show data table

### Key Methods

```typescript
// Called when user changes filters
const handleFilterChange = (newFilters: Partial<MetricsFilters>) => {
  // Update component state (can use camelCase)
  if (newFilters.start_date !== undefined) setStartDate(newFilters.start_date);
  if (newFilters.end_date !== undefined) setEndDate(newFilters.end_date);
  if (newFilters.category !== undefined) setCategory(newFilters.category);
  if (newFilters.operation_type !== undefined) 
    setOperationType(newFilters.operation_type);
  
  // Notify parent if callback provided
  onFilterChange?.(currentFilters);
  // useB2BMetrics hook re-fetches automatically via useEffect
  // Hook will send: start_date, end_date, category, operation_type to API
};

// Reset all filters
const handleResetFilters = () => {
  setStartDate(undefined);
  setEndDate(undefined);
  setCategory(undefined);
  setOperationType(undefined);
};

// Sort table data
const handleSort = (column: 'date' | 'amount') => {
  setSortColumn(column);
  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
};

// Map UI operation_type display to API value
const displayOperationType = (type: OperationType): string => {
  if (type === 'income') return 'Income';
  if (type === 'outcome') return 'Expenses'; // Friendly UI label
  return type;
};
```

### Data Transformation

```typescript
// Compute summary stats from data
const stats = useMemo(() => {
  if (!data) return null;
  
  return {
    totalTransactions: data.length,
    totalIncome: data
      .filter(t => t.operation_type === 'income')
      .reduce((sum, t) => sum + t.amount, 0),
    totalOutcome: data
      .filter(t => t.operation_type === 'outcome')
      .reduce((sum, t) => sum + t.amount, 0),
  };
}, [data]);

stats.netProfit = (stats?.totalIncome ?? 0) - (stats?.totalOutcome ?? 0);
```

### Error Handling

```typescript
// Error scenarios
if (error) {
  return (
    <Card className="border-destructive/30 bg-destructive/10">
      <CardContent className="pt-6">
        <div className="flex justify-between items-center">
          <span className="text-sm text-destructive-foreground">{error}</span>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => refetch()}
          >
            Retry
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Empty state
if (!loading && !data?.length) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="text-center text-muted-foreground">
          No transactions found. Try adjusting your filters.
        </div>
      </CardContent>
    </Card>
  );
}
```

### Example Usage

```typescript
<B2BDashboard
  defaultStartDate="2026-01-01"
  defaultEndDate="2026-01-31"
  defaultCategory="sales"
  onFilterChange={(filters) => console.log('Filters:', filters)}
/>
```

---

## 2️⃣ B2C Dashboard Component

### Purpose
Display B2C financial metrics with optional filtering. **Identical to B2B Dashboard except for endpoint**.

### Location
`src/components/dashboards/B2CDashboard.tsx`

### Component Props

```typescript
interface B2CDashboardProps {
  defaultStartDate?: string;
  defaultEndDate?: string;
  defaultCategory?: Category;
  defaultOperationType?: OperationType;
  onFilterChange?: (filters: MetricsFilters) => void;
}
```

### Key Differences from B2B

| Aspect | B2B | B2C |
|--------|-----|-----|
| **Hook** | `useB2BMetrics` | `useB2CMetrics` |
| **API Endpoint** | `/api/metrics/b2b` | `/api/metrics/b2c` |
| **Data Filtered** | B2B only | B2C only |
| **UI/UX** | Identical | Identical |
| **Props** | Identical | Identical |

### Component Implementation

Same structure as B2B Dashboard (copy-paste with different hook):

```typescript
export function B2CDashboard(props: B2CDashboardProps) {
  // ... identical to B2BDashboard except:
  const { data, loading, error } = useB2CMetrics({
    start_date,
    end_date,
    category,
    operation_type: operationType,
  });
  
  // ... rest identical
}
```

---

## 3️⃣ Comparison Widget Component

### Purpose
Display period-over-period financial comparison with automatic previous period calculation.

### Location
`src/components/widgets/ComparisonWidget.tsx`

### Component Props

```typescript
interface ComparisonWidgetProps {
  startDate: string;              // Required: ISO date YYYY-MM-DD
  endDate: string;                // Required: ISO date YYYY-MM-DD
  businessType?: 'B2B' | 'B2C';   // Optional: filter to specific type (sent as query param)
  title?: string;                 // Optional: custom widget title
  variant?: 'compact' | 'full';   // Optional: display variant
}
```

**Note**: Unlike dashboards, `startDate` and `endDate` are **REQUIRED**.

**⚠️ IMPORTANT**: The `businessType` parameter is specific to this widget. It's sent to the API's `/api/metrics/comparison` endpoint as an optional query parameter. The B2B and B2C dashboards do NOT have this parameter because their endpoints are business-type-locked.

### State Management

**Using custom hook `useMetricsComparison`** *(to be created)*:

```typescript
// Without business_type filter: compares all data (B2B + B2C)
const { data, loading, error } = useMetricsComparison(
  startDate,
  endDate
);

// With business_type filter: compares only that type
const { data, loading, error } = useMetricsComparison(
  startDate,
  endDate,
  businessType  // "B2B" or "B2C", optional
);
```

### UI Structure

**Variant: 'full' (Default)**

```
┌──────────────────────────────────────────────┐
│  Performance Comparison                      │
│  Jan 1 - Jan 31, 2026 vs Previous Period    │
├──────────────────────────────────────────────┤
│                                              │
│  Current Period          Previous Period     │
│  ┌────────────────┐      ┌────────────────┐ │
│  │                │      │                │ │
│  │  $461,409.77   │      │  $34,604.84    │ │
│  │  (Net Profit)  │      │  (Net Profit)  │ │
│  └────────────────┘      └────────────────┘ │
│                                              │
│  Change: +$426,804.93 (+1,233.37%)          │
│          ✅ Strong Growth                    │
│                                              │
└──────────────────────────────────────────────┘
```

**Variant: 'compact'**

```
┌──────────────────────────────────┐
│ Current: $461,409.77             │
│ vs Prev: $34,604.84              │
│ Δ: +$426,804.93 (+1,233.37%) ✅  │
└──────────────────────────────────┘
```

### Component Features

**Data Display**:
- Current period value (net profit from API: `current_period`)
- Previous period value (net profit from API: `previous_period`)
- Absolute change (from API: `delta_abs`)
- Percentage change (from API: `delta_pct`, can be null)
- Trend indicator (↑ for growth, ↓ for decline)

**Formatting**:
- Amounts: currency format ($X,XXX.XX)
- Percentages: 2 decimal places with % sign (from API as number)
- Trend colors: green for positive, red for negative
- Status: "Strong Growth", "Slight Growth", "No Change", "Decline", "Strong Decline"

**Edge Cases**:
- If `delta_pct` is `null`: Show "No previous data for comparison" (API returns null when previous_period is 0)
- If both periods are 0: Show "No transactions"
- If current > previous by >50%: "Strong Growth" ✅
- If current < previous by >50%: "Strong Decline" ⚠️

### Key Methods

```typescript
// Determine trend status
const getTrendStatus = (deltaPct: number | null): string => {
  if (deltaPct === null) return "insufficient-data";
  if (deltaPct > 50) return "strong-growth";
  if (deltaPct > 0) return "slight-growth";
  if (deltaPct === 0) return "no-change";
  if (deltaPct > -50) return "slight-decline";
  return "strong-decline";
};

// Get color based on trend
const getTrendColor = (status: string): string => {
  const colors: Record<string, string> = {
    "strong-growth": "text-green-600",
    "slight-growth": "text-green-500",
    "no-change": "text-gray-500",
    "slight-decline": "text-orange-500",
    "strong-decline": "text-red-600",
    "insufficient-data": "text-gray-400",
  };
  return colors[status];
};

// Get trend icon
const getTrendIcon = (status: string): string => {
  if (status.includes("growth")) return "↑";
  if (status.includes("decline")) return "↓";
  return "→";
};
```

### Error Handling

```typescript
if (error) {
  return (
    <Card className="border-destructive/30 bg-destructive/10">
      <CardContent className="pt-6">
        <div className="text-center">
          <p className="text-sm text-destructive-foreground mb-3">{error}</p>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => refetch()}
          >
            Try Again
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

if (loading) {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-48" />
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      </CardContent>
    </Card>
  );
}
```

### Example Usage

```typescript
// Full variant (default)
<ComparisonWidget
  startDate="2026-09-01"
  endDate="2026-10-31"
  businessType="B2B"
  title="Q3 vs Q2 Performance"
/>

// Compact variant
<ComparisonWidget
  startDate="2026-10-01"
  endDate="2026-10-31"
  variant="compact"
/>
```

---

## 📁 File Organization

```
frontend/src/
├── components/
│   ├── dashboards/
│   │   ├── B2BDashboard.tsx      # 300-400 lines
│   │   ├── B2CDashboard.tsx      # 300-400 lines (similar to B2B)
│   │   └── DashboardFilters.tsx  # 150-200 lines (shared filter UI)
│   │
│   ├── widgets/
│   │   └── ComparisonWidget.tsx  # 200-300 lines
│   │
│   └── ui/
│       ├── card.tsx              # (existing)
│       └── skeleton.tsx           # (existing)
│
├── hooks/
│   ├── useB2BMetrics.ts          # 30-50 lines
│   ├── useB2CMetrics.ts          # 30-50 lines
│   └── useMetricsComparison.ts   # 30-50 lines (to be created)
│
├── api/
│   ├── client.ts                 # 50-80 lines (to be created)
│   └── services/
│       └── metrics.ts            # 50-80 lines (to be created)
│
└── lib/
    ├── financial-types.ts        # (extend existing)
    └── financial-utils.ts        # (existing)
```

---

## 🎨 Styling Considerations

**Theme/Colors**:
- Income (positive): `--chart-income` (green)
- Outcome (negative): `--chart-outcome` (red)
- Neutral/borders: `--border`, `--muted-foreground`
- Use Tailwind's existing dark mode classes

**Responsive Behavior**:
- **Mobile** (< 640px): Stack vertically, hide non-essential columns
- **Tablet** (640-1024px): Side-by-side layout, condensed
- **Desktop** (> 1024px): Full layout with all columns

**Component Spacing**:
- Gaps: Use Tailwind `gap-4`, `gap-6`, `gap-8`
- Padding: Use `px-4`, `py-6`
- Max-width: `max-w-6xl` for dashboard content

---

## 📋 Implementation Order

1. **Create API layer** (`api/client.ts`, `api/services/metrics.ts`)
2. **Create custom hooks** (`hooks/useB2BMetrics.ts`, etc.)
3. **Create shared filter component** (`DashboardFilters.tsx`)
4. **Create B2B Dashboard** (`B2BDashboard.tsx`)
5. **Create B2C Dashboard** (`B2CDashboard.tsx`)
6. **Create Comparison Widget** (`ComparisonWidget.tsx`)
7. **Integrate into main layout** (update `App.tsx`)
8. **Add tests** (`.test.tsx` files)

---

## 🧪 Testing Strategy

**For Each Component**:
- Unit tests for filter changes
- Snapshot tests for rendering
- Integration tests with mocked API
- Error state tests
- Loading state tests
- Empty state tests

**Mock Data Pattern**:
```typescript
const mockB2BMetrics: FinancialMovement[] = [
  {
    create_date: "2026-01-05",
    amount: 5260.11,
    operation_type: "income",
    category: "sales",
    business_type: "B2B",
  },
  // ... more items
];
```

---

## 📚 Related Documentation

- **Endpoints Mapping**: [ENDPOINTS-MAPPING.md](../api/ENDPOINTS-MAPPING.md)
- **Fetch Patterns**: [FETCH-PATTERNS-GUIDE.md](../FETCH-PATTERNS-GUIDE.md)
- **State Management**: [state-management/PINIA-STORE.md](../state-management/PINIA-STORE.md) *(optional future)*

---

**Status**: ✅ Ready for implementation  
**Next Steps**: Create API layer, then implement components in order
