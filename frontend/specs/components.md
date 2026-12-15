# Especificación de Componentes — Financial Dashboard

> **Fase 3** — Alineación de props de componentes con tipos de spec (`api-types.ts`, `param-types.ts`).
>
> Cada sección documenta una funcionalidad, lista sus componentes, define las props
> alineadas con los tipos de spec, y resuelve ambigüedades entre el runtime actual
> y la especificación de tipos.

---

## Índice

1. [Funcionalidad 1 — Filtro de rango de fechas](#funcionalidad-1--filtro-de-rango-de-fechas)
   - `DashboardHeader`
   - `DateRange` (tipo compartido)
2. [Funcionalidad 2 — Tabla de alertas de anomalías](#funcionalidad-2--tabla-de-alertas-de-anomalías)
   - `AlertsTable`
   - `AlertEntry` / `AlertResponse` (tipos de spec)
3. [Funcionalidad 3 — Vista comparativa B2B vs B2C](#funcionalidad-3--vista-comparativa-b2b-vs-b2c)
   - `B2bB2cView`
   - `CategoryTable`
   - `ChartTooltip`
4. [Componentes comunes (no pertenecen a una funcionalidad específica)](#componentes-comunes)
   - `KPIRow`
   - `KPICard`
   - `IncomeOutcomeChart`
   - `ProfitPercentChart`
5. [Mapa de correspondencia: props ↔ spec types](#mapa-de-correspondencia)
6. [Ambigüedades resueltas](#ambigüedades-resueltas)

---

## Funcionalidad 1 — Filtro de rango de fechas

### DashboardHeader

```
Archivo: frontend/src/components/dashboard/dashboard-header.tsx
```

Header del dashboard con inputs de fecha, badge de período y slots para
navegación (tabs). Es el contenedor principal de la Funcionalidad 1.

#### Props

| Prop | Tipo (spec) | Tipo (runtime actual) | Requerido | Descripción |
|---|---|---|---|---|
| `period` | `string` | `string` | No | Etiqueta del período activo. Se genera con `buildPeriodLabel()`. Default: `"—"`. |
| `dateRange` | `DateRange \| undefined` | `{ min: string; max: string } \| undefined` | No | Rango de fechas disponible (de facets). Se pasa a los inputs como `min`/`max`. |
| `startDate` | `string` | `string` | No | Fecha de inicio del filtro. Formato: YYYY-MM-DD. |
| `endDate` | `string` | `string` | No | Fecha de fin del filtro. Formato: YYYY-MM-DD. |
| `onStartDateChange` | `(value: string) => void` | `(value: string) => void` | No | Callback al cambiar start date. Recibe el value del input date. |
| `onEndDateChange` | `(value: string) => void` | `(value: string) => void` | No | Callback al cambiar end date. Recibe el value del input date. |
| `children` | `ReactNode` | `ReactNode` | No | Slot para tabs de navegación (Dashboard / B2B vs B2C). |

#### Resolución de ambigüedades

1. **`dateRange` debe usar `DateRange` de api-types.ts**
   - Runtime actual: `{ min: string; max: string }` (inline)
   - Spec: `import { DateRange } from "@/specs/api-types"` (o copia local)
   - **Decisión**: El runtime puede mantener el tipo inline porque es idéntico,
     pero la referencia de spec debe apuntar a `DateRange`. Si se refactoriza,
     importar desde `api-types.ts`.

2. **Los inputs date no tienen `min`/`max` vinculados**
   - Runtime actual: Los inputs no usan `dateRange.min` / `dateRange.max`
     como atributos HTML `min`/`max`.
   - **Recomendación**: Añadir `min={dateRange?.min}` y `max={dateRange?.max}`
     a los `<input type="date">` para evitar selecciones fuera de rango.

#### Estados

| Estado | Condición | Comportamiento |
|---|---|---|
| Normal | `period`, `startDate`, `endDate` con valores | Muestra badge con período, inputs editables, hint de rango disponible |
| Sin período | `period = "—"` (default) | Badge muestra "—" |
| Sin dateRange | `dateRange = undefined` | No muestra hint "Available range" |
| Sin children | `children` no provisto | No renderiza el contenedor de tabs |

---

### DateRange (tipo compartido)

```
Definido en: frontend/specs/api-types.ts
```

```typescript
export interface DateRange {
  /** Fecha mínima (inicio del rango disponible). Formato: YYYY-MM-DD */
  min: string
  /** Fecha máxima (fin del rango disponible). Formato: YYYY-MM-DD */
  max: string
}
```

Se usa en:
- `DashboardHeaderProps.dateRange`
- `buildPeriodLabel()` en App.tsx (derivado de `facets.min_date`/`max_date`)

---

## Funcionalidad 2 — Tabla de alertas de anomalías

### AlertsTable

```
Archivo: frontend/src/components/dashboard/alerts-table.tsx
```

Tabla que lista los períodos donde el outcome superó el baseline según el
threshold configurable. Incluye loading state (skeleton), empty state con
icono, y data state con tabla responsiva.

#### Props

| Prop | Tipo (spec) | Tipo (runtime actual) | Requerido | Descripción |
|---|---|---|---|---|
| `alerts` | `AlertResponse` (= `AlertEntry[]`) | `MetricsAlert[]` | Sí | Array de alertas detectadas. Vacío → empty state. |
| `threshold` | `number` | `number` | Sí | Umbral actual. Se muestra en UI y en el empty state message. |
| `onThresholdChange` | `(value: number) => void` | `(value: number) => void` | Sí | Callback al cambiar threshold. Recibe el número parseado. |
| `loading` | `boolean` | `boolean` | No | Si es true, muestra skeletons. Default: `false`. |

#### Resolución de ambigüedades

1. **`MetricsAlert` (runtime) vs `AlertEntry` (spec)**
   - Son estructuralmente idénticos: `{ period: string; outcome_total: number; baseline_average: number; increase_ratio: number }`.
   - **Decisión**: El runtime puede mantener `MetricsAlert` (evita refactor).
     La spec referencia `AlertEntry` como el contrato de API.
   - Mapa: `MetricsAlert` ≡ `AlertEntry`, `MetricsAlert[]` ≡ `AlertResponse`.

2. **`threshold` validation en el input**
   - Runtime actual: `min={0.01} max={1.0} step={0.05}` en el HTML.
   - Backend valida `ge=0` (sin cota superior).
   - **Decisión**: El frontend puede mantener su propio rango (0.01–1.0) como
     constraint de UI, independiente de la validación del backend.
   - **Ambigüedad**: Si el usuario escribe 0.001 a mano, el onChange lo rechaza
     porque `v >= 0.01`. Considerar si permitir 0 (alertas para cualquier desviación).

3. **`increase_ratio` formatting**
   - Runtime: `(value * 100).toFixed(1) + "%"` → ej: `+46.9%`.
   - Spec: Documentado como `(increase_ratio * 100).toFixed(1) + "%"`.
   - **Decisión**: ✅ Alineado. Usar helper `formatRatio()` ya existente.

#### Estados

| Estado | Condición | Comportamiento |
|---|---|---|
| Loading | `loading = true` | 4 filas de Skeleton |
| Empty | `alerts.length === 0 && !loading` | Icono AlertTriangle + mensaje "No anomalies detected" con threshold actual |
| Data | `alerts.length > 0` | Tabla con columnas: Period, Outcome total, Baseline avg., Increase |
| Error | (no manejado internamente) | El padre (App.tsx) captura error y setea alerts=[] |

---

## Funcionalidad 3 — Vista comparativa B2B vs B2C

### B2bB2cView

```
Archivo: frontend/src/components/dashboard/b2b-b2c-view.tsx
```

Vista completa de comparativa B2B vs B2C. Contiene:
- Filtros de fecha locales (se sincronizan con los globales del dashboard)
- Dos `CategoryTable` paralelas (B2B / B2C)
- Un `BarChart` de comparación de ingresos totales
- 4 llamadas API paralelas: 2x `/categories/top` + 2x `/summary`

#### Props

| Prop | Tipo (spec) | Tipo (runtime actual) | Requerido | Descripción |
|---|---|---|---|---|
| `globalStartDate` | `string` (DateRangeFilter.startDate) | `string` | No | Fecha de inicio heredada del dashboard. Se sincroniza con estado local. |
| `globalEndDate` | `string` (DateRangeFilter.endDate) | `string` | No | Fecha de fin heredada del dashboard. Se sincroniza con estado local. |

#### Resolución de ambigüedades

1. **Duplicación de serialización de query params**
   - Runtime actual: `fetchTopCategories()` y `fetchBusinessTotalIncome()` construyen
     `URLSearchParams` manualmente con `new URLSearchParams({...})` y condicionales.
   - Spec: `param-types.ts` provee `toTopCategoriesSearchParams()` y
     `toSummarySearchParams()` que hacen exactamente lo mismo.
   - **Decisión**: Refactorizar para usar los helpers de `param-types.ts`.
     - `fetchTopCategories` → usar `toTopCategoriesSearchParams()`
     - `fetchBusinessTotalIncome` → usar `toSummarySearchParams()`

2. **Sincronización de fechas globales ↔ locales**
   - Runtime actual: `useEffect` que copia `globalStartDate` → `startDate` cuando
     la prop cambia. Lo mismo para `endDate`.
   - **Problema**: Si el usuario cambia la fecha local en la vista B2B, luego
     cambiar la fecha global sobreescribe la local. Esto puede ser confuso.
   - **Decisión**: Mantener la sincronización actual (global override), pero
     documentarlo como comportamiento esperado. Si se desea independencia total,
     convertir `globalStartDate`/`globalEndDate` en valores iniciales (no reactivos).

3. **Estados de carga combinados**
   - Runtime actual: Un solo `loading` para las 4 llamadas API paralelas.
   - **Decisión**: Aceptable para esta funcionalidad. Si se requiere refinamiento,
     separar `loadingCategories` y `loadingTotals`.

#### Estados

| Estado | Condición | Comportamiento |
|---|---|---|
| Loading | `loading = true` | Skeletons en ambas CategoryTable + skeleton en bar chart |
| Empty (sin datos) | `b2bTotal === 0 && b2cTotal === 0 && !loading` | Tablas vacías muestran "No income data available", bar chart muestra "No data available" |
| Data parcial | Una tabla con datos, otra vacía | Cada tabla maneja su propio empty state independientemente |
| Data completa | Ambas tablas con datos + bar chart | Renderizado completo |

---

### CategoryTable

```
Definido en: frontend/src/components/dashboard/b2b-b2c-view.tsx (subcomponente privado)
```

Tabla que muestra el top N de categorías de ingreso para un segmento (B2B o B2C).
Incluye columna calculada "% of group".

#### Props

| Prop | Tipo (spec) | Tipo (runtime actual) | Requerido | Descripción |
|---|---|---|---|---|
| `title` | `string` | `string` | Sí | Título de la tarjeta (ej: "B2B Income Categories") |
| `items` | `TopCategoriesResponse` (= `CategoryEntry[]`) | `TopCategoryItem[]` | Sí | Array de categorías del segmento |
| `totalIncome` | `number` | `number` | Sí | Suma total de ingresos del segmento (de /summary) |
| `loading` | `boolean` | `boolean` | No | Si es true, muestra skeletons |

#### Resolución de ambigüedades

1. **`TopCategoryItem` (runtime) vs `CategoryEntry` (spec)**
   - Runtime: `{ category: string; operation_type: string; total_amount: number }`
   - Spec: `{ category: ApiCategory; operation_type: ApiOperationType; total_amount: number }`
   - **Diferencia**: El spec usa literales estrictos (`"suppliers" | "sales" | ...`).
     El runtime usa `string` genérico.
   - **Decisión**: El runtime puede mantener `string` por flexibilidad (los datos
     vienen de API y son validados por el backend). La spec es más estricta para
     documentación. No refactorizar el runtime.

2. **Cálculo de "% of group"**
   - Runtime: `totalIncome > 0 ? (item.total_amount / totalIncome) * 100 : 0`
   - **Decisión**: ✅ Correcto. Si `totalIncome` es 0, el porcentaje es 0 (evita
     división por cero).

#### Estados

| Estado | Condición | Comportamiento |
|---|---|---|
| Loading | `loading = true` | 5 filas de Skeleton |
| Empty | `items.length === 0 && !loading` | "No income data available for this period." |
| Data | `items.length > 0` | Tabla con columnas: Category, Total, % of group + fila de Total |

---

### ChartTooltip

```
Definido en: frontend/src/components/dashboard/b2b-b2c-view.tsx (subcomponente privado)
```

Tooltip personalizado para el Recharts BarChart de comparación B2B vs B2C.

#### Props

| Prop | Tipo | Requerido | Descripción |
|---|---|---|---|
| `active` | `boolean` | No | Lo pasa Recharts automáticamente. `true` cuando el tooltip está visible. |
| `payload` | `{ name: string; value: number; color: string }[]` | No | Datos de la serie en el punto del hover. Lo pasa Recharts. |
| `label` | `string` | No | Etiqueta del punto (nombre del segmento: "B2B" o "B2C"). Lo pasa Recharts. |

**Nota**: No hay ambigüedad con tipos de spec porque `ChartTooltip` es un
componente puramente de presentación que recibe datos de Recharts, no de la API.

---

## Componentes comunes

Estos componentes no pertenecen a ninguna funcionalidad específica. Son
compartidos por el dashboard general.

### KPIRow

```
Archivo: frontend/src/components/dashboard/kpi-row.tsx
```

Fila de 4 KPICards: Total Income, Total Outcome, Profit, Profit Margin.

#### Props

| Prop | Tipo (spec) | Tipo (runtime actual) | Requerido | Descripción |
|---|---|---|---|---|
| `metrics` | (no hay spec — es dato computado) | `KPIMetrics \| null` | Sí | Métricas calculadas por `computeKPIs()`. `null` → muestra valores "—" |
| `loading` | `boolean` | `boolean` | No | Si es true, todos los KPICards muestran skeleton |

**Nota**: `KPIMetrics` no es una respuesta directa de API, es un cómputo
client-side (`computeKPIs()` en `financial-utils.ts`). No tiene tipo
correspondiente en `api-types.ts`.

---

### KPICard

```
Archivo: frontend/src/components/dashboard/kpi-card.tsx
```

Tarjeta individual de KPI con label, valor, helper text, icono y variante
de color.

#### Props

| Prop | Tipo | Requerido | Descripción |
|---|---|---|---|
| `label` | `string` | Sí | Texto del KPI (ej: "Total Income") |
| `value` | `string` | Sí | Valor formateado (ej: "$1,234,567"). Se pasa ya formateado. |
| `helperText` | `string` | Sí | Texto explicativo debajo del valor |
| `icon` | `LucideIcon` | Sí | Icono de Lucide (TrendingUp, TrendingDown, DollarSign, BarChart2) |
| `variant` | `"income" \| "outcome" \| "profit" \| "profitPercent"` | Sí | Define los colores del badge e icono |
| `loading` | `boolean` | No | Si es true, muestra skeleton |

---

### IncomeOutcomeChart

```
Archivo: frontend/src/components/dashboard/income-outcome-chart.tsx
```

Gráfico de líneas (Recharts LineChart) que muestra la evolución mensual de
ingresos vs egresos.

#### Props

| Prop | Tipo (spec) | Tipo (runtime actual) | Requerido | Descripción |
|---|---|---|---|---|
| `data` | (no hay spec directo) | `MonthlyDataPoint[]` | Sí | Datos mensuales computados por `computeMonthlyData()` |
| `loading` | `boolean` | `boolean` | No | Si es true, muestra skeleton |

**Nota**: `MonthlyDataPoint` es dato computado (no viene directo de API).
Tiene `{ month: string; income: number; outcome: number; profitPercent: number }`.
No hay tipo correspondiente en `api-types.ts`.

---

### ProfitPercentChart

```
Archivo: frontend/src/components/dashboard/profit-percent-chart.tsx
```

Gráfico de líneas (Recharts LineChart) que muestra el margen de beneficio
mensual como porcentaje.

#### Props

| Prop | Tipo (spec) | Tipo (runtime actual) | Requerido | Descripción |
|---|---|---|---|---|
| `data` | (no hay spec directo) | `MonthlyDataPoint[]` | Sí | Datos mensuales (usa `profitPercent`) |
| `loading` | `boolean` | `boolean` | No | Si es true, muestra skeleton |

---

## Mapa de correspondencia: props ↔ spec types

### Por tipo de spec

| Spec type (`api-types.ts` / `param-types.ts`) | Se usa en componente | Prop |
|---|---|---|
| `DateRange` | `DashboardHeader` | `dateRange` |
| `AlertEntry` | `AlertsTable` | `alerts[]` (cada elemento) |
| `AlertResponse` (= `AlertEntry[]`) | `AlertsTable` | `alerts` |
| `CategoryEntry` | `CategoryTable` | `items[]` (cada elemento) |
| `TopCategoriesResponse` (= `CategoryEntry[]`) | `CategoryTable` | `items` |
| `DateRangeFilter` | `B2bB2cView` | `globalStartDate`, `globalEndDate` (parcial) |
| `DateRangeFilter` | `DashboardHeader` | `startDate`, `endDate` (parcial) |
| `AlertsParams` | `App.tsx → fetchAlerts` | (serialización de query params) |
| `TopCategoriesParams` | `b2b-b2c-view.tsx → fetchTopCategories` | (serialización de query params) |
| `SummaryParams` | `b2b-b2c-view.tsx → fetchBusinessTotalIncome` | (serialización de query params) |

### Por funcionalidad

| Funcionalidad | Componentes | Spec types involucrados |
|---|---|---|
| 1 — Filtro de rango de fechas | `DashboardHeader` | `DateRange`, `DateRangeFilter`, `FacetsResponse` (min_date/max_date) |
| 2 — Tabla de alertas | `AlertsTable` | `AlertEntry`, `AlertResponse`, `AlertsParams` |
| 3 — B2B vs B2C | `B2bB2cView`, `CategoryTable`, `ChartTooltip` | `CategoryEntry`, `TopCategoriesResponse`, `TopCategoriesParams`, `SummaryParams`, `SummaryEntry` |

---

## Ambigüedades resueltas

### A1. `DashboardHeaderProps.dateRange` — tipo inline vs `DateRange`

- **Problema**: El runtime define `dateRange?: { min: string; max: string }` inline.
  El spec define `DateRange` con exactamente la misma forma.
- **Resolución**: Son equivalentes. Si se refactoriza, importar `DateRange` desde
  `api-types.ts`. Por ahora se mantiene el tipo inline para evitar acoplar el
  componente de UI a los tipos de spec.

### A2. `MetricsAlert` (runtime) vs `AlertEntry` (spec)

- **Problema**: Nombres diferentes para la misma estructura.
- **Resolución**: Mantener ambos. `MetricsAlert` es el tipo runtime en
  `financial-types.ts`. `AlertEntry` es el tipo spec en `api-types.ts`.
  El mapa de correspondencia documenta la equivalencia.

### A3. `TopCategoryItem` (runtime) vs `CategoryEntry` (spec)

- **Problema**: `TopCategoryItem.category` es `string` genérico, mientras que
  `CategoryEntry.category` es `ApiCategory` literal.
- **Resolución**: El runtime usa `string` por flexibilidad (validación delegada
  al backend). La spec es más estricta para documentación y verificación de tipos.
  No se refactoriza el runtime.

### A4. Duplicación de serialización de query params

- **Problema**: `App.tsx` y `b2b-b2c-view.tsx` construyen `URLSearchParams`
  manualmente, duplicando la lógica de `param-types.ts`.
- **Resolución**: Se recomienda refactorizar los fetch helpers para usar los
  `toXxxSearchParams()` de `param-types.ts`. Esto centraliza la lógica de
  serialización y evita errores de conversión camelCase ↔ snake_case.

  ```typescript
  // En lugar de:
  const params = new URLSearchParams();
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  // Usar:
  import { toDateRangeSearchParams } from "@/specs/param-types"
  const params = toDateRangeSearchParams({ startDate, endDate })
  ```

### A5. Threshold validation: frontend vs backend

- **Problema**: El frontend limita threshold a `[0.01, 1.0]`, el backend valida
  `ge=0` (sin cota superior).
- **Resolución**: El frontend puede mantener su propio rango de UI. El contrato
  entre frontend y backend es que el backend acepta cualquier `>= 0`. Si el
  frontend decide limitar a 1.0, es una decisión de UX, no de contrato.

### A6. Sincronización de fechas globales ↔ locales en B2bB2cView

- **Problema**: `useEffect` copia `globalStartDate` → `startDate` reactivamente.
  Si el usuario cambia la fecha local y luego cambia la global, la local se
  sobreescribe.
- **Resolución**: Se documenta como comportamiento esperado. El estado local
  de fechas en B2bB2cView es un "reflejo" del estado global, no independiente.

### A7. Componentes sin tipo spec correspondiente

- **Problema**: `KPIMetrics`, `MonthlyDataPoint` son datos computados
  client-side, no vienen de la API. No tienen tipo en `api-types.ts`.
- **Resolución**: No crear tipos spec para ellos. `api-types.ts` documenta
  solo respuestas de API. Los tipos computados pertenecen a `financial-types.ts`
  (runtime) y no necesitan especificación aparte.
