# Contrato de Datos — Financial Dashboard

> **Fase 4** — Documentación del contrato de datos entre frontend y backend.
>
> Cubre las 3 funcionalidades implementadas, los endpoints que consume cada una,
> los tipos TypeScript de petición y respuesta, los valores válidos y restricciones
> de cada parámetro, y al menos 2 casos límite por funcionalidad con el
> comportamiento esperado de la UI.

---

## Índice

- [Convenciones generales](#convenciones-generales)
- [Funcionalidad 1 — Filtro de rango de fechas](#funcionalidad-1--filtro-de-rango-de-fechas)
- [Funcionalidad 2 — Tabla de alertas de anomalías](#funcionalidad-2--tabla-de-alertas-de-anomalías)
- [Funcionalidad 3 — Vista comparativa B2B vs B2C](#funcionalidad-3--vista-comparativa-b2b-vs-b2c)
- [Resumen de endpoints](#resumen-de-endpoints)
- [Glosario de tipos](#glosario-de-tipos)

---

## Convenciones generales

| Aspecto | Convención |
|---|---|
| **Base URL** | `http://backend:8000` (proxy `/api` en Vite) |
| **Formato fechas** | ISO 8601: `YYYY-MM-DD` (coincide con `<input type="date">`) |
| **Formato montos** | `number` (float64), 2 decimales de precisión, siempre >= 0 |
| **Snake case en API** | El backend recibe y devuelve snake_case (`start_date`, `operation_type`) |
| **CamelCase en frontend** | El frontend trabaja en camelCase (`startDate`, `operationType`) |
| **Serialización** | `param-types.ts` provee helpers `toXxxSearchParams()` que convierten camelCase → snake_case |
| **CORS** | Abierto (`CORSMiddleware(allow_origins=["*"])`) |
| **Autenticación** | No requiere (API pública con datos mock) |
| **Seed datos** | `seed=42` → 360 movimientos, 12 meses × 30 movimientos/mes |

---

## Funcionalidad 1 — Filtro de rango de fechas

### Endpoints que consume

| Endpoint | Método | Propósito | Se llama |
|---|---|---|---|
| `GET /api/metrics/facets` | GET | Obtener `min_date` / `max_date` del dataset completo | Una vez al montar App |
| `GET /api/metrics` | GET | Obtener movimientos filtrados por rango de fechas | Cada vez que cambian las fechas |
| `GET /api/metrics/alerts` | GET | Obtener alertas de anomalías (también filtrado por fecha) | Cada vez que cambian las fechas o threshold |

### Endpoint: `GET /api/metrics/facets`

**Ruta verificada en `/docs`:** ✅ `GET /api/metrics/facets`

#### Request

No requiere parámetros.

```typescript
// Sin tipo específico — no se envía query string
```

#### Response

```typescript
// frontend/specs/api-types.ts → FacetsResponse
export interface FacetsResponse {
  /** Tipos de operación disponibles. Siempre: ["income", "outcome"] */
  operation_types: ApiOperationType[]       // "income" | "outcome"
  /** Tipos de negocio disponibles. Siempre: ["B2B", "B2C"] */
  business_types: ApiBusinessType[]         // "B2B" | "B2C"
  /** Categorías disponibles. Ordenadas alfabéticamente. */
  categories: ApiCategory[]                 // "administrative" | "operational" | "others" | "sales" | "suppliers"
  /** Fecha más antigua del dataset. Formato: YYYY-MM-DD */
  min_date: string                          // ej: "2025-12-02"
  /** Fecha más reciente del dataset. Formato: YYYY-MM-DD */
  max_date: string                          // ej: "2026-11-27"
}
```

**Runtime equivalente en `financial-types.ts`:**

```typescript
export interface MetricsFacets {
  operation_types: string[]
  business_types: string[]
  categories: string[]
  min_date: string
  max_date: string
}
```

#### Valores válidos y restricciones

| Campo | Valores válidos | Restricciones |
|---|---|---|
| `operation_types` | `"income"`, `"outcome"` | Array con 1 o 2 elementos. Vacío solo si no hay movimientos. |
| `business_types` | `"B2B"`, `"B2C"` | Array con 1 o 2 elementos. |
| `categories` | `"administrative"`, `"operational"`, `"others"`, `"sales"`, `"suppliers"` | Array de 1 a 5 elementos. Ordenado alfabéticamente. |
| `min_date` | Cualquier fecha ISO 8601 | Siempre <= `max_date`. |
| `max_date` | Cualquier fecha ISO 8601 | Siempre >= `min_date`. |

#### Casos límite (edge cases)

| # | Caso | Comportamiento UI esperado |
|---|---|---|
| EC1.1 | **Facets fetch falla** (red, servidor caído) | El dashboard se carga sin el hint "Available range" y sin el badge de período. Los inputs date no tienen atributos `min`/`max`. El resto del dashboard funciona normalmente. El error se silencia (no hay error banner). |
| EC1.2 | **No hay movimientos en el rango seleccionado** (ej: fechas futuras) | `GET /api/metrics` devuelve `[]`. `computeKPIs([])` retorna ceros: `{ totalIncome: 0, totalOutcome: 0, profit: 0, profitPercent: 0 }`. KPIs muestran `$0`, charts están vacíos, alerts devuelven `[]`. No hay error banner. |

### Endpoint: `GET /api/metrics`

**Ruta verificada en `/docs`:** ✅ `GET /api/metrics`

#### Request

```typescript
// frontend/specs/param-types.ts → DateRangeFilter
export interface DateRangeFilter {
  /** Fecha de inicio inclusiva. Opcional. Formato: YYYY-MM-DD */
  startDate?: string
  /** Fecha de fin inclusiva. Opcional. Formato: YYYY-MM-DD */
  endDate?: string
}
```

**Serialización:**

```
?start_date=2026-01-01&end_date=2026-06-30    (ambas fechas)
?start_date=2026-01-01                         (solo inicio)
?end_date=2026-06-30                           (solo fin)
(vacío)                                        (sin filtro → todos los datos)
```

**Helper de serialización:**

```typescript
// param-types.ts
toDateRangeSearchParams({ startDate: "2026-01-01", endDate: "2026-06-30" })
// → URLSearchParams("start_date=2026-01-01&end_date=2026-06-30")
```

#### Response

```typescript
// La respuesta de GET /api/metrics es un array de FinancialMovement
// (definido en el backend, no en api-types.ts porque no se usa directamente
// en el frontend — se transforma a KPIMetrics y MonthlyDataPoint)

// Estructura (Pydantic model del backend):
interface FinancialMovement {
  create_date: string    // YYYY-MM-DD
  amount: number         // float64, 2 decimales
  operation_type: string // "income" | "outcome"
  category: string       // ver ApiCategory
  business_type: string  // "B2B" | "B2C"
}
```

#### Valores válidos y restricciones de query params

| Parámetro | Tipo OpenAPI | Valores válidos | Default | Restricciones |
|---|---|---|---|---|
| `start_date` | `date` (string) | Cualquier fecha ISO 8601 | `null` (sin filtro) | Si se envía malformado → 422 |
| `end_date` | `date` (string) | Cualquier fecha ISO 8601 | `null` (sin filtro) | Si se envía malformado → 422 |
| `category` | `Category` (enum) | `suppliers`, `sales`, `operational`, `administrative`, `others` | `null` | No usado por Funcionalidad 1 |
| `operation_type` | `OperationType` (enum) | `income`, `outcome` | `null` | No usado por Funcionalidad 1 |

#### Casos límite (edge cases)

| # | Caso | Comportamiento UI esperado |
|---|---|---|
| EC1.3 | **start_date > end_date** (rango invertido) | El backend no valida coherencia. Devuelve `[]` porque ningún movimiento cumple ambas condiciones simultáneamente. KPIs en cero, charts vacíos, alerts vacías. Sin error banner. |
| EC1.4 | **El usuario cambia las fechas rápidamente** (3 cambios en 1 segundo) | Cada cambio dispara `loadData`. Como `fetchFinancialData` es asíncrono, puede haber race conditions. El estado final refleja la última fecha seleccionada. Las transiciones intermedias pueden mostrar datos inconsistentes brevemente (aceptable). |

---

## Funcionalidad 2 — Tabla de alertas de anomalías

### Endpoints que consume

| Endpoint | Método | Propósito | Se llama |
|---|---|---|---|
| `GET /api/metrics/alerts` | GET | Obtener alertas de anomalías según threshold y rango de fechas | Cada vez que cambia threshold, startDate o endDate |

### Endpoint: `GET /api/metrics/alerts`

**Ruta verificada en `/docs`:** ✅ `GET /api/metrics/alerts`

#### Request

```typescript
// frontend/specs/param-types.ts → AlertsParams
export interface AlertsParams extends DateRangeFilter {
  /** Umbral de incremento para detectar anomalías. Rango: >= 0. Default: 0.3 */
  threshold: number
  // Hereda:
  // startDate?: string
  // endDate?: string
}
```

**Serialización:**

```
?threshold=0.3                                              (solo threshold)
?threshold=0.2&start_date=2026-01-01                         (threshold + inicio)
?threshold=0.4&start_date=2026-01-01&end_date=2026-09-30    (threshold + rango completo)
```

**Helper de serialización:**

```typescript
// param-types.ts
toAlertsSearchParams({ threshold: 0.3, startDate: "2026-01-01" })
// → URLSearchParams("threshold=0.3&start_date=2026-01-01")
```

#### Response

```typescript
// frontend/specs/api-types.ts → AlertResponse = AlertEntry[]

export interface AlertEntry {
  /** Período de la anomalía. Formato: YYYY-MM (agrupación mensual). */
  period: string               // ej: "2026-03"
  /** Total de outcome en el período. >= 0. */
  outcome_total: number        // ej: 88076.9
  /** Promedio de outcome de los 3 períodos anteriores. >= 0. */
  baseline_average: number     // ej: 59977.58
  /** Proporción de incremento: (outcome_total - baseline_average) / baseline_average */
  increase_ratio: number       // ej: 0.4685 → 46.85%
}

export type AlertResponse = AlertEntry[]
```

**Runtime equivalente en `financial-types.ts`:**

```typescript
export interface MetricsAlert {
  period: string
  outcome_total: number
  baseline_average: number
  increase_ratio: number
}
```

#### Valores válidos y restricciones

| Parámetro | Tipo OpenAPI | Valores válidos | Default | Restricciones |
|---|---|---|---|---|
| `threshold` | `number` (float) | `>= 0` (valida `ge=0`) | `0.3` | Sin cota superior. Frontend limita UI a `[0.01, 1.0]` |
| `group_by` | `GroupBy` (enum) | `day`, `week`, `month` | `month` | No expuesto al usuario. Frontend usa `month` siempre |
| `start_date` | `date` (string) | ISO 8601 | `null` | Opcional |
| `end_date` | `date` (string) | ISO 8601 | `null` | Opcional |
| `business_type` | `BusinessType` (enum) | `B2B`, `B2C` | `null` | No usado por Funcionalidad 2 |

| Campo response | Valores válidos | Restricciones |
|---|---|---|
| `period` | String con formato `YYYY-MM` | Coincide con `group_by=month` |
| `outcome_total` | `number`, `>= 0` | Precisión 2 decimales |
| `baseline_average` | `number`, `>= 0` | Precisión 2 decimales |
| `increase_ratio` | `number`, `> threshold` | Sin cota superior |

#### Algoritmo de detección (backend)

```
Por cada período (ordenado cronológicamente):
  1. Si hay al menos 1 período anterior:
     baseline = promedio(outcome de los 3 períodos anteriores)
     increase_ratio = (outcome_actual - baseline) / baseline
     Si increase_ratio > threshold → emitir alerta
  2. El primer período NUNCA es alerta (no hay baseline)
```

#### Casos límite (edge cases)

| # | Caso | Comportamiento UI esperado |
|---|---|---|
| EC2.1 | **threshold = 0** (detectar cualquier desviación positiva) | Casi todos los períodos con gastos emiten alerta porque cualquier outcome > baseline dispara la condición. La tabla puede llenarse de alertas. El usuario puede subir el threshold para reducir el ruido. |
| EC2.2 | **threshold muy alto (>= 1.0)** | Ningún período supera el umbral → `alerts = []`. La UI muestra el **empty state**: icono `AlertTriangle` + "No anomalies detected" + hint "All periods are within the {threshold} threshold. Try lowering the threshold or expanding the date range." |
| EC2.3 | **API de alerts falla** (error de red, 500) | El catch block setea `alerts = []`. La tabla muestra el empty state **sin error banner**. El usuario puede no notar que hay un error — podría pensar que no hay anomalías. **Riesgo de UX**: considerar añadir un toast o indicador sutil. |
| EC2.4 | **Solo 1 período en el rango** (ej: fecha inicio = fecha fin, un solo mes) | El primer período nunca es alerta (no hay baseline). `alerts = []`. La UI muestra empty state. Esto es correcto: no se puede calcular baseline con un solo dato. |

---

## Funcionalidad 3 — Vista comparativa B2B vs B2C

### Endpoints que consume

| Endpoint | Método | Propósito | Se llama |
|---|---|---|---|
| `GET /api/metrics/categories/top` | GET | Top 5 categorías de ingreso por segmento (B2B y B2C) | 2 llamadas paralelas al montar B2bB2cView o cambiar fechas |
| `GET /api/metrics/summary` | GET | Resumen mensual de ingresos por segmento (para calcular total) | 2 llamadas paralelas al montar B2bB2cView o cambiar fechas |

### Endpoint: `GET /api/metrics/categories/top`

**Ruta verificada en `/docs`:** ✅ `GET /api/metrics/categories/top`

#### Request

```typescript
// frontend/specs/param-types.ts → TopCategoriesParams
export interface TopCategoriesParams extends DateRangeFilter {
  /** Tipo de operación. Frontend siempre usa "income". */
  operationType: "income" | "outcome"
  /** Máximo de categorías a devolver. Rango: 1-20. Frontend usa 5. */
  limit: number
  /** Segmento de negocio. Opcional. */
  businessType?: "B2B" | "B2C"
  // Hereda:
  // startDate?: string
  // endDate?: string
}
```

**Serialización (2 llamadas paralelas):**

```
# Llamada 1 — B2B
GET /api/metrics/categories/top?operation_type=income&limit=5&business_type=B2B&start_date=2026-01-01&end_date=2026-06-30

# Llamada 2 — B2C
GET /api/metrics/categories/top?operation_type=income&limit=5&business_type=B2C&start_date=2026-01-01&end_date=2026-06-30
```

**Helper de serialización:**

```typescript
// param-types.ts
toTopCategoriesSearchParams({
  operationType: "income",
  limit: 5,
  businessType: "B2B",
  startDate: "2026-01-01",
  endDate: "2026-06-30",
})
// → URLSearchParams("operation_type=income&limit=5&business_type=B2B&start_date=2026-01-01&end_date=2026-06-30")
```

#### Response

```typescript
// frontend/specs/api-types.ts → TopCategoriesResponse = CategoryEntry[]

export interface CategoryEntry {
  /** Nombre de la categoría. Coincide con ApiCategory. */
  category: ApiCategory          // "sales" | "others" (para income con seed=42)
  /** Tipo de operación (coincide con el solicitado). */
  operation_type: ApiOperationType  // "income"
  /** Suma total de montos para esa categoría. >= 0. */
  total_amount: number           // ej: 557903.97
}

export type TopCategoriesResponse = CategoryEntry[]
```

**Runtime equivalente en `financial-types.ts`:**

```typescript
export interface TopCategoryItem {
  category: string       // Nota: runtime usa string, spec usa ApiCategory literal
  operation_type: string // Nota: runtime usa string, spec usa ApiOperationType literal
  total_amount: number
}
```

#### Valores válidos y restricciones

| Parámetro | Tipo OpenAPI | Valores válidos | Default | Restricciones |
|---|---|---|---|---|
| `operation_type` | `OperationType` (enum) | `income`, `outcome` | `outcome` | **Requerido**. Frontend siempre envía `income` |
| `limit` | `integer` | `1` a `20` | `5` | `ge=1, le=20`. Frontend usa 5 |
| `business_type` | `BusinessType` (enum) | `B2B`, `B2C` | `null` | Opcional. Sin él, mezcla ambos segmentos |
| `start_date` | `date` (string) | ISO 8601 | `null` | Opcional |
| `end_date` | `date` (string) | ISO 8601 | `null` | Opcional |

| Campo response | Valores válidos | Restricciones |
|---|---|---|
| `category` | `"suppliers"`, `"sales"`, `"operational"`, `"administrative"`, `"others"` | Para income con seed=42: solo `"sales"` y `"others"` |
| `operation_type` | `"income"`, `"outcome"` | Coincide con el query param enviado |
| `total_amount` | `number`, `>= 0` | Precisión 2 decimales |

### Endpoint: `GET /api/metrics/summary`

**Ruta verificada en `/docs`:** ✅ `GET /api/metrics/summary`

#### Request

```typescript
// frontend/specs/param-types.ts → SummaryParams
export interface SummaryParams extends DateRangeFilter {
  /** Agrupación temporal. Frontend siempre usa "month". */
  groupBy: "day" | "week" | "month"
  /** Filtro por tipo de operación. Frontend usa "income". */
  operationType?: "income" | "outcome"
  /** Filtro por segmento de negocio. */
  businessType?: "B2B" | "B2C"
  // Hereda:
  // startDate?: string
  // endDate?: string
}
```

**Serialización (2 llamadas paralelas):**

```
# Llamada 1 — B2B
GET /api/metrics/summary?group_by=month&operation_type=income&business_type=B2B&start_date=2026-01-01&end_date=2026-06-30

# Llamada 2 — B2C
GET /api/metrics/summary?group_by=month&operation_type=income&business_type=B2C&start_date=2026-01-01&end_date=2026-06-30
```

**Helper de serialización:**

```typescript
// param-types.ts
toSummarySearchParams({
  groupBy: "month",
  operationType: "income",
  businessType: "B2B",
  startDate: "2026-01-01",
  endDate: "2026-06-30",
})
// → URLSearchParams("group_by=month&operation_type=income&business_type=B2B&start_date=2026-01-01&end_date=2026-06-30")
```

#### Response

```typescript
// frontend/specs/api-types.ts → SummaryResponse = SummaryEntry[]

export interface SummaryEntry {
  /** Período del resumen. Formato según group_by. Frontend usa month → YYYY-MM. */
  period: string                // ej: "2026-01"
  /** Total de ingresos en el período. >= 0. */
  income: number                // ej: 99747.17
  /** Total de egresos en el período. >= 0. Con filtro income, es 0. */
  outcome: number               // ej: 0.0
  /** Diferencia neta: income - outcome. Puede ser negativo. */
  net: number                   // ej: 99747.17
}

export type SummaryResponse = SummaryEntry[]
```

#### Valores válidos y restricciones

| Parámetro | Tipo OpenAPI | Valores válidos | Default | Restricciones |
|---|---|---|---|---|
| `group_by` | `GroupBy` (enum) | `day`, `week`, `month` | `month` | Frontend siempre usa `month` |
| `operation_type` | `OperationType` (enum) | `income`, `outcome` | `null` (ambos) | Opcional. Frontend usa `income` |
| `business_type` | `BusinessType` (enum) | `B2B`, `B2C` | `null` (ambos) | Opcional |
| `category` | `Category` (enum) | Ver ApiCategory | `null` | No usado por Funcionalidad 3 |
| `start_date` | `date` (string) | ISO 8601 | `null` | Opcional |
| `end_date` | `date` (string) | ISO 8601 | `null` | Opcional |

| Campo response | Valores válidos | Restricciones |
|---|---|---|
| `period` | String con formato según `group_by` | `YYYY-MM` para `group_by=month` |
| `income` | `number`, `>= 0` | 2 decimales |
| `outcome` | `number`, `>= 0` | 2 decimales. Con filtro `income`, es 0 |
| `net` | `number` (puede ser negativo) | `= income - outcome`. 2 decimales |

#### Uso en frontend

```typescript
// B2bB2cView reduce el array para obtener el total del segmento:
const totalIncome = summaryData.reduce((sum, item) => sum + item.income, 0)
// Luego se pasa a CategoryTable como totalIncome para calcular % of group
```

#### Casos límite (edge cases)

| # | Caso | Comportamiento UI esperado |
|---|---|---|
| EC3.1 | **Una o más de las 4 llamadas API fallan** | El `Promise.all().catch()` silencia el error y setea los 4 estados a vacío. Ambas tablas muestran empty state "No income data available for this period." El bar chart muestra "No data available for the selected period." **No hay error banner** — el usuario no sabe que ocurrió un error. |
| EC3.2 | **Un segmento no tiene ingresos en el período** (ej: B2C = 0, B2B tiene datos) | La tabla de B2C muestra empty state "No income data available for this period." La tabla de B2B muestra datos normalmente. El bar chart renderiza la barra de B2B a altura completa y la de B2C a 0. No hay error. |
| EC3.3 | **Ambos segmentos sin ingresos** (período sin movimientos o fecha futura) | Ambas tablas muestran empty state. El bar chart muestra mensaje centrado "No data available for the selected period." (no un gráfico vacío). |
| EC3.4 | **El usuario cambia las fechas locales en B2B view, luego cambia las globales en el dashboard y vuelve a la pestaña** | Las fechas locales se sobrescriben con las globales al cambiar de pestaña (el `useEffect` se dispara porque `globalStartDate`/`globalEndDate` cambiaron). El usuario pierde su filtro local. Esto está documentado como comportamiento esperado. |

---

## Resumen de endpoints

| # | Endpoint | Método | Query params requeridos | Query params opcionales | Lo usa |
|---|---|---|---|---|---|
| 1 | `/api/metrics/facets` | GET | *(ninguno)* | — | Funcionalidad 1 |
| 2 | `/api/metrics` | GET | — | `start_date`, `end_date`, `category`, `operation_type` | Funcionalidad 1 |
| 3 | `/api/metrics/alerts` | GET | `threshold` | `start_date`, `end_date`, `group_by`, `business_type` | Funcionalidad 2 |
| 4 | `/api/metrics/categories/top` | GET | `operation_type`, `limit` | `start_date`, `end_date`, `business_type` | Funcionalidad 3 |
| 5 | `/api/metrics/summary` | GET | `group_by` | `start_date`, `end_date`, `operation_type`, `business_type`, `category` | Funcionalidad 3 |
| 6 | `/api/metrics/comparison` | GET | `start_date`, `end_date` | `business_type` | *(no usado)* |
| 7 | `/api/metrics/b2b` | GET | — | `start_date`, `end_date`, `category`, `operation_type` | *(no usado)* |
| 8 | `/api/metrics/b2c` | GET | — | `start_date`, `end_date`, `category`, `operation_type` | *(no usado)* |
| 9 | `/api/health` | GET | — | — | *(no usado)* |

---

## Glosario de tipos

### Tipos literales compartidos (`api-types.ts`)

```typescript
type ApiOperationType = "income" | "outcome"
type ApiCategory = "suppliers" | "sales" | "operational" | "administrative" | "others"
type ApiBusinessType = "B2B" | "B2C"
type ApiGroupBy = "day" | "week" | "month"
```

### Tipos de request (`param-types.ts`)

```typescript
interface DateRangeFilter {
  startDate?: string
  endDate?: string
}

interface AlertsParams extends DateRangeFilter {
  threshold: number
}

interface TopCategoriesParams extends DateRangeFilter {
  operationType: "income" | "outcome"
  limit: number
  businessType?: "B2B" | "B2C"
}

interface SummaryParams extends DateRangeFilter {
  groupBy: "day" | "week" | "month"
  operationType?: "income" | "outcome"
  businessType?: "B2B" | "B2C"
}
```

### Tipos de response (`api-types.ts`)

```typescript
interface FacetsResponse {
  operation_types: ApiOperationType[]
  business_types: ApiBusinessType[]
  categories: ApiCategory[]
  min_date: string
  max_date: string
}

interface AlertEntry {
  period: string
  outcome_total: number
  baseline_average: number
  increase_ratio: number
}
type AlertResponse = AlertEntry[]

interface CategoryEntry {
  category: ApiCategory
  operation_type: ApiOperationType
  total_amount: number
}
type TopCategoriesResponse = CategoryEntry[]

interface SummaryEntry {
  period: string
  income: number
  outcome: number
  net: number
}
type SummaryResponse = SummaryEntry[]

interface DateRange {
  min: string
  max: string
}
```

### Helpers de serialización (`param-types.ts`)

```typescript
function toDateRangeSearchParams(filter: DateRangeFilter): URLSearchParams
function toAlertsSearchParams(params: AlertsParams): URLSearchParams
function toTopCategoriesSearchParams(params: TopCategoriesParams): URLSearchParams
function toSummarySearchParams(params: SummaryParams): URLSearchParams
```

### Tipos runtime (`financial-types.ts`)

```typescript
// Computados client-side (no son respuesta directa de API)
interface KPIMetrics {
  totalIncome: number
  totalOutcome: number
  profit: number
  profitPercent: number
}

interface MonthlyDataPoint {
  month: string
  income: number
  outcome: number
  profitPercent: number
}

// Equivalentes a tipos de API (mismos campos, nombres menos estrictos)
interface MetricsFacets {
  operation_types: string[]      // spec: ApiOperationType[]
  business_types: string[]       // spec: ApiBusinessType[]
  categories: string[]           // spec: ApiCategory[]
  min_date: string
  max_date: string
}

interface MetricsAlert {
  period: string
  outcome_total: number
  baseline_average: number
  increase_ratio: number
}
// Equivale a AlertEntry

interface TopCategoryItem {
  category: string               // spec: ApiCategory (literal)
  operation_type: string         // spec: ApiOperationType (literal)
  total_amount: number
}
// Equivale a CategoryEntry
```
