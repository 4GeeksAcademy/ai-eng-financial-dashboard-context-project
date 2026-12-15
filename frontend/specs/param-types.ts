// =============================================================================
// param-types.ts — Tipos de parámetros de query para las 3 funcionalidades
//
// Cada tipo representa los query params que se envían a un endpoint. Incluye
// un helper function `toSearchParams()` que serializa el tipo a URLSearchParams
// omitiendo los campos opcionales que están vacíos o undefined.
//
// Mapa de correspondencia:
//
//   DateRangeFilter     → GET /api/metrics (?start_date&end_date)
//                         GET /api/metrics/summary (?start_date&end_date)
//   AlertsParams        → GET /api/metrics/alerts
//   TopCategoriesParams → GET /api/metrics/categories/top
// =============================================================================

// ---------------------------------------------------------------------------
// Helpers de serialización
// ---------------------------------------------------------------------------

/**
 * Añade un par clave=valor a un URLSearchParams solo si el valor no está
 * vacío. Usado internamente por los toSearchParams() de cada interfaz.
 *
 * @param params - El URLSearchParams destino (se modifica in-place).
 * @param key    - Nombre del query param (ya en snake_case para la API).
 * @param value  - Valor opcional. Si es undefined, null o "", no se añade nada.
 *
 * @example
 *   const p = new URLSearchParams()
 *   appendIfPresent(p, "start_date", "2026-01-01")  // → p tiene start_date
 *   appendIfPresent(p, "end_date", undefined)        // → p NO tiene end_date
 *   appendIfPresent(p, "end_date", "")               // → p NO tiene end_date
 */
function appendIfPresent(params: URLSearchParams, key: string, value: string | undefined | null): void {
  if (value !== undefined && value !== null && value !== "") {
    params.set(key, value)
  }
}

// ---------------------------------------------------------------------------
// Funcionalidad 1 — Filtro de rango de fechas
//   GET /api/metrics
//   GET /api/metrics/summary
// ---------------------------------------------------------------------------

/**
 * DateRangeFilter
 * ===============
 * Parámetros de query para filtrar movimientos por rango de fechas.
 *
 * Se usa en:
 *   - GET /api/metrics         → movimientos crudos filtrados
 *   - GET /api/metrics/summary → agrupación filtrada
 *   - GET /api/metrics/alerts  → detección de anomalías acotada
 *   - GET /api/metrics/categories/top → top categorías acotado
 *
 * Serialización (query string):
 *   ?start_date=2026-01-01&end_date=2026-06-30
 *   ?start_date=2026-01-01               (solo inicio)
 *   ?end_date=2026-06-30                 (solo fin)
 *   (vacío)                              (sin filtro)
 *
 * Formato:
 *   YYYY-MM-DD (ISO 8601). Coincide con el formato nativo de
 *   <input type="date"> y con el formato date del backend.
 *
 * Edge cases:
 *   - Si startDate y endDate están vacíos/undefined, no se añade ningún
 *     parámetro → el backend devuelve todos los movimientos.
 *   - El backend espera string con format: date. Si se envía un string
 *     mal formado (ej: "01-01-2026"), el backend responde 422.
 *   - El frontend no valida coherencia (start > end). El backend tampoco,
 *     devuelve array vacío si no hay movimientos en ese rango.
 */
export interface DateRangeFilter {
  /**
   * Fecha de inicio inclusiva para el filtro.
   * Los movimientos con create_date >= startDate se incluyen en el resultado.
   *
   * Formato: YYYY-MM-DD (ISO 8601).
   * Valor opcional. Si se omite, el backend no aplica cota inferior.
   * Debe coincidir con el formato nativo de <input type="date">.
   *
   * @example "2026-01-01"
   */
  startDate?: string

  /**
   * Fecha de fin inclusiva para el filtro.
   * Los movimientos con create_date <= endDate se incluyen en el resultado.
   *
   * Formato: YYYY-MM-DD (ISO 8601).
   * Valor opcional. Si se omite, el backend no aplica cota superior.
   * Debe coincidir con el formato nativo de <input type="date">.
   *
   * @example "2026-06-30"
   */
  endDate?: string
}

/**
 * Serializa DateRangeFilter a URLSearchParams.
 * Convierte camelCase (startDate, endDate) a snake_case (start_date, end_date)
 * para la API. Omite los campos que están vacíos o undefined.
 *
 * @param filter - Objeto con startDate y/o endDate opcionales.
 * @returns URLSearchParams listo para usar en fetch(url + params).
 *
 * @example
 *   toDateRangeSearchParams({ startDate: "2026-01-01" })
 *   // → URLSearchParams("start_date=2026-01-01")
 *
 *   toDateRangeSearchParams({ startDate: "2026-01-01", endDate: "2026-06-30" })
 *   // → URLSearchParams("start_date=2026-01-01&end_date=2026-06-30")
 *
 *   toDateRangeSearchParams({})
 *   // → URLSearchParams("")  (sin parámetros)
 */
export function toDateRangeSearchParams(filter: DateRangeFilter): URLSearchParams {
  const params = new URLSearchParams()
  appendIfPresent(params, "start_date", filter.startDate)
  appendIfPresent(params, "end_date", filter.endDate)
  return params
}

// ---------------------------------------------------------------------------
// Funcionalidad 2 — Tabla de alertas de anomalías
//   GET /api/metrics/alerts
// ---------------------------------------------------------------------------

/**
 * AlertsParams
 * ============
 * Parámetros de query para GET /api/metrics/alerts.
 *
 * El backend calcula un baseline móvil sobre los outcomes mensuales y
 * devuelve los períodos donde el incremento supera el threshold.
 *
 * Serialización (query string):
 *   ?threshold=0.3                              (solo threshold)
 *   ?threshold=0.2&start_date=2026-01-01         (threshold + inicio)
 *   ?threshold=0.4&start_date=2026-01-01&end_date=2026-09-30
 *
 * Endpoint:
 *   GET /api/metrics/alerts
 *
 * Uso en frontend:
 *   App.tsx → fetchAlerts(threshold, startDate?, endDate?)
 *   Se llama en un useEffect que depende de alertsThreshold y
 *   startDate/endDate.
 *
 * Edge cases:
 *   - threshold por debajo de 0: el backend lo rechaza con 422
 *     (ge=0 en la validación de FastAPI).
 *   - threshold = 0: alerta para cualquier período con outcome > 0
 *     (prácticamente todos los meses con gastos).
 *   - threshold muy alto (>= 1.0): probablemente array vacío.
 *   - Sin fechas: analiza todos los meses disponibles.
 *   - group_by no se expone en el frontend; siempre se usa el default
 *     "month" del backend.
 */
export interface AlertsParams extends DateRangeFilter {
  /**
   * Umbral de incremento para detectar anomalías.
   * El backend emite una alerta cuando (outcome_total - baseline_average)
   * / baseline_average > threshold.
   *
   * Rango válido: 0.0 a infinito (backend valida ge=0).
   *   - 0.0   → alerta para cualquier desviación positiva
   *   - 0.3   → alerta cuando el incremento supera el 30% (default del backend)
   *   - 0.5   → alerta solo cuando el incremento supera el 50%
   *   - 1.0+  → alerta solo para incrementos extremos (>100%)
   * Default en backend: 0.3.
   * Default en frontend: 0.3 (estado alertsThreshold en App.tsx).
   *
   * Tipo: number (no string). Se serializa con String().
   *
   * @example 0.3
   */
  threshold: number
}

/**
 * Serializa AlertsParams a URLSearchParams.
 * Convierte camelCase a snake_case para la API.
 *
 * @param params - Objeto con threshold (requerido) y startDate/endDate (opcionales).
 * @returns URLSearchParams listo para GET /api/metrics/alerts.
 *
 * @example
 *   toAlertsSearchParams({ threshold: 0.3 })
 *   // → URLSearchParams("threshold=0.3")
 *
 *   toAlertsSearchParams({ threshold: 0.2, startDate: "2026-01-01" })
 *   // → URLSearchParams("threshold=0.2&start_date=2026-01-01")
 */
export function toAlertsSearchParams(params: AlertsParams): URLSearchParams {
  const searchParams = new URLSearchParams()
  searchParams.set("threshold", String(params.threshold))
  appendIfPresent(searchParams, "start_date", params.startDate)
  appendIfPresent(searchParams, "end_date", params.endDate)
  return searchParams
}

// ---------------------------------------------------------------------------
// Funcionalidad 3 — Vista comparativa B2B vs B2C
//   GET /api/metrics/categories/top
// ---------------------------------------------------------------------------

/**
 * TopCategoriesParams
 * ===================
 * Parámetros de query para GET /api/metrics/categories/top.
 *
 * Serialización (query string):
 *   ?operation_type=income&limit=5&business_type=B2B
 *   ?operation_type=income&limit=5&business_type=B2C&start_date=2026-01-01
 *   ?operation_type=outcome&limit=10&business_type=B2B
 *
 * Endpoint:
 *   GET /api/metrics/categories/top
 *
 * Uso en frontend:
 *   B2bB2cView → fetchTopCategories('B2B', startDate?, endDate?)
 *   Siempre usa operation_type=income, limit=5, business_type fijo.
 *   Los params startDate/endDate se añaden si están presentes.
 *
 * Edge cases:
 *   - operation_type es requerido (default "outcome" en backend). El
 *     frontend siempre envía "income".
 *   - limit debe estar entre 1 y 20 (backend valida ge=1, le=20).
 *     Frontend usa 5.
 *   - business_type es opcional. Si no se envía, el backend devuelve
 *     categorías de ambos segmentos mezclados.
 *   - startDate/endDate opcionales. Sin fechas, analiza todo el rango.
 */
export interface TopCategoriesParams extends DateRangeFilter {
  /**
   * Tipo de operación a filtrar.
   * El backend devuelve solo las categorías que tienen movimientos de este tipo.
   *
   * Valores posibles:
   *   - "income"  → solo ingresos
   *   - "outcome" → solo egresos
   *
   * Requerido. Default en backend: "outcome".
   * El frontend siempre usa "income" para la vista B2B vs B2C.
   *
   * @example "income"
   */
  operationType: "income" | "outcome"

  /**
   * Número máximo de categorías a devolver.
   * El backend ordena por total_amount descendente y trunca a este límite.
   *
   * Rango válido: 1–20 (backend valida ge=1, le=20).
   * Default en backend: 5.
   * Frontend usa 5.
   *
   * Tipo: number (no string). Se serializa con String().
   * OpenAPI lo define como integer (entero).
   *
   * @example 5
   */
  limit: number

  /**
   * Filtro opcional por tipo de negocio.
   * Si se especifica, el backend devuelve solo las categorías de ese segmento.
   * Si se omite, devuelve categorías de B2B y B2C combinados.
   *
   * Valores posibles:
   *   - "B2B" → solo Business-to-Business
   *   - "B2C" → solo Business-to-Consumer
   *
   * Opcional.
   *
   * @example "B2B"
   */
  businessType?: "B2B" | "B2C"
}

/**
 * Serializa TopCategoriesParams a URLSearchParams.
 * Convierte camelCase a snake_case para la API.
 *
 * @param params - Objeto con operationType, limit (requeridos) y
 *                 businessType/startDate/endDate (opcionales).
 * @returns URLSearchParams listo para GET /api/metrics/categories/top.
 *
 * @example
 *   toTopCategoriesSearchParams({ operationType: "income", limit: 5, businessType: "B2B" })
 *   // → URLSearchParams("operation_type=income&limit=5&business_type=B2B")
 *
 *   toTopCategoriesSearchParams({ operationType: "income", limit: 5, businessType: "B2C", startDate: "2026-01-01" })
 *   // → URLSearchParams("operation_type=income&limit=5&business_type=B2C&start_date=2026-01-01")
 */
export function toTopCategoriesSearchParams(params: TopCategoriesParams): URLSearchParams {
  const searchParams = new URLSearchParams()
  searchParams.set("operation_type", params.operationType)
  searchParams.set("limit", String(params.limit))
  appendIfPresent(searchParams, "business_type", params.businessType)
  appendIfPresent(searchParams, "start_date", params.startDate)
  appendIfPresent(searchParams, "end_date", params.endDate)
  return searchParams
}

// ---------------------------------------------------------------------------
// Bonus — SummaryParams (usado por B2B vs B2C para obtener totales)
//   GET /api/metrics/summary
// ---------------------------------------------------------------------------

/**
 * SummaryParams
 * =============
 * Parámetros de query para GET /api/metrics/summary.
 *
 * Serialización (query string):
 *   ?group_by=month&operation_type=income&business_type=B2B
 *   ?group_by=month&operation_type=income&business_type=B2C&start_date=2026-01-01
 *
 * Endpoint:
 *   GET /api/metrics/summary
 *
 * Uso en frontend:
 *   B2bB2cView → fetchBusinessTotalIncome('B2B', startDate?, endDate?)
 *   Siempre usa group_by=month, operation_type=income, business_type fijo.
 *   El frontend reduce el array resultante para obtener el total del segmento.
 *
 * Edge cases:
 *   - Sin fechas: analiza todos los meses disponibles.
 *   - Si no hay datos, devuelve array vacío → reduce da 0.
 */
export interface SummaryParams extends DateRangeFilter {
  /**
   * Agrupación temporal para el resumen.
   * Define cómo se agrupan los movimientos en el tiempo.
   *
   * Valores posibles:
   *   - "day"   → un entry por día (formato period: YYYY-MM-DD)
   *   - "week"  → un entry por semana (formato period: YYYY-Www)
   *   - "month" → un entry por mes (formato period: YYYY-MM)
   *
   * Requerido. Default en backend: "month".
   * Frontend siempre usa "month".
   *
   * @example "month"
   */
  groupBy: "day" | "week" | "month"

  /**
   * Filtro por tipo de operación.
   * Si se especifica, el backend solo incluye movimientos de ese tipo.
   *
   * Valores posibles:
   *   - "income"  → solo ingresos
   *   - "outcome" → solo egresos
   *
   * Opcional. Si se omite, incluye ambos tipos.
   * Frontend usa "income" para calcular totales de la vista B2B vs B2C.
   *
   * @example "income"
   */
  operationType?: "income" | "outcome"

  /**
   * Filtro opcional por tipo de negocio.
   * Si se especifica, el backend solo incluye movimientos de ese segmento.
   *
   * Valores posibles:
   *   - "B2B" → solo Business-to-Business
   *   - "B2C" → solo Business-to-Consumer
   *
   * Opcional. Si se omite, incluye ambos segmentos.
   *
   * @example "B2B"
   */
  businessType?: "B2B" | "B2C"
}

/**
 * Serializa SummaryParams a URLSearchParams.
 * Convierte camelCase (groupBy, operationType, businessType) a snake_case
 * (group_by, operation_type, business_type) para la API.
 *
 * @param params - Objeto con groupBy (requerido) y operationType/businessType/
 *                 startDate/endDate (opcionales).
 * @returns URLSearchParams listo para GET /api/metrics/summary.
 *
 * @example
 *   toSummarySearchParams({ groupBy: "month", operationType: "income", businessType: "B2B" })
 *   // → URLSearchParams("group_by=month&operation_type=income&business_type=B2B")
 *
 *   toSummarySearchParams({ groupBy: "month", operationType: "income" })
 *   // → URLSearchParams("group_by=month&operation_type=income")
 */
export function toSummarySearchParams(params: SummaryParams): URLSearchParams {
  const searchParams = new URLSearchParams()
  searchParams.set("group_by", params.groupBy)
  appendIfPresent(searchParams, "operation_type", params.operationType)
  appendIfPresent(searchParams, "business_type", params.businessType)
  appendIfPresent(searchParams, "start_date", params.startDate)
  appendIfPresent(searchParams, "end_date", params.endDate)
  return searchParams
}

// ---------------------------------------------------------------------------
// Mapa de correspondencia: spec types ↔ runtime en App.tsx / b2b-b2c-view.tsx
// ---------------------------------------------------------------------------
//
// spec/param-types.ts        | Runtime (App.tsx / b2b-b2c-view.tsx)       | Diferencia
// ---------------------------|--------------------------------------------|--------------------------
// DateRangeFilter            | startDate: string, endDate: string         | Igual. El runtime usa string
//                            | (estados individuales en App.tsx)          | planas, no un objeto.
// toDateRangeSearchParams()  | new URLSearchParams(); if(startDate)...    | El helper centraliza la
//                            | params.set("start_date", startDate)        | lógica de omitir vacíos.
// AlertsParams               | fetchAlerts(threshold, startDate?, endDate?)| El runtime pasa parámetros
//                            |                                            | sueltos, no un objeto.
// toAlertsSearchParams()     | new URLSearchParams(); params.set("threshold", | Idem.
//                            |   String(threshold)); if(startDate)...     |
// TopCategoriesParams        | fetchTopCategories(businessType,           | El runtime usa un arg
//                            |   startDate?, endDate?)                    | posicional para businessType.
// toTopCategoriesSearchParams() | new URLSearchParams({ operation_type:... | Idem.
// SummaryParams              | fetchBusinessTotalIncome(businessType,     | El runtime no tipa el objeto
// (bonus, no solicitado)     |   startDate?, endDate?)                    | summary, usa inline.
//
// NOTA: El runtime actual usa parámetros sueltos en las funciones fetch.
// Los tipos de este archivo proponen una interfaz unificada para cuando
// se refactorice a un objeto params único.
