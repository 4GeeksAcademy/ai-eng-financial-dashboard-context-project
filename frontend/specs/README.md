# Frontend Specifications

**Repository**: 4GeeksAcademy/financial-dashboard-context-project-Cristian87-tech  
**Branch**: `feature/frontend-specs`  
**Status**: ✅ Complete and ready for implementation  

This directory contains comprehensive specifications for the Financial Dashboard frontend.

---

## 📖 Quick Start

**New here?** Follow this order:

1. 📋 **[TERMINOLOGY-MAPPINGS-AND-GAPS.md](./TERMINOLOGY-MAPPINGS-AND-GAPS.md)** - Understand field name conventions ⭐ **READ FIRST**
2. 📄 **[ENDPOINTS-MAPPING.md](./api/ENDPOINTS-MAPPING.md)** - Understand the 3 API endpoints
3. 📄 **[FETCH-PATTERNS-GUIDE.md](./FETCH-PATTERNS-GUIDE.md)** - Understand the architecture
4. 🛠️ **Implementation** (in this order):
   - [API-SERVICE-LAYER.md](./api/API-SERVICE-LAYER.md)
   - [HOOKS-SPECS.md](./hooks/HOOKS-SPECS.md)
   - [COMPONENT-SPECS.md](./components/COMPONENT-SPECS.md)

---

## 📚 Documentation by Layer

### ⚠️ IMPORTANT: Terminology & Field Name Mapping
**Before implementation, read this first:**
- **[TERMINOLOGY-MAPPINGS-AND-GAPS.md](./TERMINOLOGY-MAPPINGS-AND-GAPS.md)** ⭐ **START HERE**
  - Resolves all wording/terminology differences between PM specs and actual API field names
  - Documents exact field names, parameter conventions, and common gotchas
  - Prevents implementation bugs due to naming mismatches

### 🌐 API & Backend Integration
- **[ENDPOINTS-MAPPING.md](./api/ENDPOINTS-MAPPING.md)** - All 3 endpoints with examples
  - `GET /api/metrics/b2b` - B2B transactions (business_type locked)
  - `GET /api/metrics/b2c` - B2C transactions (business_type locked)
  - `GET /api/metrics/comparison` - Period comparison (optional business_type filter)

### 🔧 Frontend Architecture
- **[FETCH-PATTERNS-GUIDE.md](./FETCH-PATTERNS-GUIDE.md)** - Existing vs. recommended patterns
  - Current implementation analysis
  - Proposed service + hooks architecture
  - Testing patterns

### 🛠️ Implementation Layers

#### Layer 1: API Service
- **[API-SERVICE-LAYER.md](./api/API-SERVICE-LAYER.md)**
  - Base API client (fetch wrapper)
  - Metrics service (typed endpoints)
  - Configuration & testing

#### Layer 2: Custom Hooks
- **[HOOKS-SPECS.md](./hooks/HOOKS-SPECS.md)**
  - `useB2BMetrics(filters?)`
  - `useB2CMetrics(filters?)`
  - `useMetricsComparison(startDate, endDate, businessType?)`

#### Layer 3: Components
- **[COMPONENT-SPECS.md](./components/COMPONENT-SPECS.md)**
  - B2B Dashboard
  - B2C Dashboard
  - Comparison Widget

---

## 🎯 Three Main Features

| Feature | Endpoint | Component | Hook |
|---------|----------|-----------|------|
| **B2B Dashboard** | `GET /api/metrics/b2b` | `B2BDashboard.tsx` | `useB2BMetrics` |
| **B2C Dashboard** | `GET /api/metrics/b2c` | `B2CDashboard.tsx` | `useB2CMetrics` |
| **Comparison** | `GET /api/metrics/comparison` | `ComparisonWidget.tsx` | `useMetricsComparison` |

---

## 🗂️ Directory Structure

```
frontend/specs/
├── README.md                           ← You are here
├── FETCH-PATTERNS-GUIDE.md             # Architecture analysis
│
├── api/
│   ├── ENDPOINTS-MAPPING.md            # API documentation
│   └── API-SERVICE-LAYER.md            # Fetch implementation
│
├── components/
│   └── COMPONENT-SPECS.md              # UI components
│
├── hooks/
│   └── HOOKS-SPECS.md                  # React hooks
│
└── state-management/
    └── (optional future Pinia integration)
```

---

## 🚀 Implementation Roadmap

### Phase 1: Foundation (Weeks 1-2)
```
1. Create API layer (src/api/client.ts + services/metrics.ts)
2. Create .env.local with VITE_API_BASE_URL
3. Test with live backend
```

### Phase 2: State (Weeks 1-2)
```
1. Create custom hooks (useB2BMetrics, useB2CMetrics, useMetricsComparison)
2. Add hook tests
3. Test with live backend
```

### Phase 3: UI (Weeks 2-3)
```
1. Create dashboard filters component
2. Create B2B and B2C dashboards
3. Create comparison widget
4. Add component tests
```

### Phase 4: Integration (Weeks 3-4)
```
1. Update App.tsx to use new components
2. Create dashboard layout
3. E2E testing
4. Deploy
```

---

## 📋 Type Definitions

**Existing** (in `src/lib/financial-types.ts`):
```typescript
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
```

**Add to `src/lib/financial-types.ts`**:
```typescript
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

## ✅ Verification Checklist

**Before implementation, verify:**
- [ ] Backend is running (`npm run dev` in backend directory)
- [ ] API docs available at http://localhost:8000/docs
- [ ] All endpoints responding correctly
- [ ] Example curl commands work (from ENDPOINTS-MAPPING.md)
- [ ] Types are complete and correct

---

## 🧪 Testing

Each layer has tests:
- **API Layer**: Mock fetch, test parameter formatting
- **Hooks**: Mock service, test state transitions
- **Components**: Mock hooks, test rendering & interactions

See specific spec files for test examples.

---

## 🔗 Related Resources

### This Project
- Backend Docs: http://localhost:8000/docs (when running)
- Memory Bank: [/memory-bank/](/memory-bank/)
- Agent Rules: [/.agents/rules/](/.agents/rules/)
- Main README: [/README.md](/README.md)

### External
- [React Hooks](https://react.dev/reference/react)
- [Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API)
- [TypeScript](https://www.typescriptlang.org/docs/)

---

## 📞 Troubleshooting

**Backend not connecting?**
- Check `.env.local` has correct `VITE_API_BASE_URL`
- Verify backend is running: `curl http://localhost:8000/docs`

**404 on API calls?**
- Verify endpoint path in service layer
- Check backend logs for errors

**Type errors?**
- Ensure types are added to `financial-types.ts`
- Run `npm run type-check` to validate

---

## 📝 Guidelines

✅ **Do:**
- Follow the three-layer architecture (API → Hooks → Components)
- Use TypeScript for all code
- Test each layer independently
- Update specs if implementation diverges
- Document decisions in memory bank

❌ **Don't:**
- Skip the API layer (centralizes logic)
- Put fetch calls in components (use hooks)
- Hardcode API URLs (use env variables)
- Skip error handling
- Duplicate code across components

---

## 🎓 Learning Path

1. **Understand the API**: Read [ENDPOINTS-MAPPING.md](./api/ENDPOINTS-MAPPING.md)
2. **Understand the patterns**: Read [FETCH-PATTERNS-GUIDE.md](./FETCH-PATTERNS-GUIDE.md)
3. **Build the API layer**: Follow [API-SERVICE-LAYER.md](./api/API-SERVICE-LAYER.md)
4. **Build the hooks**: Follow [HOOKS-SPECS.md](./hooks/HOOKS-SPECS.md)
5. **Build the components**: Follow [COMPONENT-SPECS.md](./components/COMPONENT-SPECS.md)

---

**Status**: ✅ All specifications complete  
**Last Updated**: 2026-11-29  
**Branch**: `feature/frontend-specs`  
**Ready for**: Team implementation
