// =============================================================================
// api-types.ts — Referencia de tipos para respuestas de la API
//
// Las interfaces reflejan la forma EXACTA que devuelve el backend (snake_case,
// tipos literales, opcionales). No son necesariamente las mismas que se usan
// en el runtime del frontend (camelCase, transformadas).
//
// Endpoints documentados (3 funcionalidades):
//   GET /api/metrics/facets           → FacetsResponse
//   GET /api/metrics/alerts           → AlertResponse
//   GET /api/metrics/categories/top   → TopCategoriesResponse
//   GET /api/metrics/summary          → SummaryResponse
// =============================================================================

// ---------------------------------------------------------------------------
// Tipos literales compartidos (coinciden con los enum del backend)
// ---------------------------------------------------------------------------

/**
 * Tipo de operación financiera.
 *
 * Valores válidos:
 *   - "income"  → ingreso (dinero que entra)
 *   - "outcome" → egreso (dinero que sale)
 *
 * Se usa en: FinancialMovement.operation_type, TopCategoryItem.operation_type,
 * query params operation_type.
 *
 * Origen: OpenAPI schema FinancialMovement → property operation_type (enum).
 */
export type ApiOperationType =
  /** Ingreso: dinero que entra a la organización */
  | "income"
  /** Egreso: dinero que sale de la organización */
  | "outcome"

/**
 * Categoría de movimiento financiero.
 *
 * Valores válidos (5 categorías):
 *   - "suppliers"      → proveedores
 *   - "sales"          → ventas
 *   - "operational"    → gastos operativos
 *   - "administrative" → gastos administrativos
 *   - "others"         → otros
 *
 * Se usa en: FinancialMovement.category, TopCategoryItem.category,
 * query params category, FacetsResponse.categories.
 *
 * Origen: OpenAPI schema FinancialMovement → property category (enum).
 */
export type ApiCategory =
  /** Proveedores */
  | "suppliers"
  /** Ventas */
  | "sales"
  /** Gastos operativos */
  | "operational"
  /** Gastos administrativos */
  | "administrative"
  /** Otros (categoría comodín) */
  | "others"

/**
 * Tipo de negocio (segmento de cliente).
 *
 * Valores válidos:
 *   - "B2B" → Business-to-Business (venta a empresas)
 *   - "B2C" → Business-to-Consumer (venta a consumidores)
 *
 * Se usa en: FinancialMovement.business_type, query params business_type.
 *
 * Origen: OpenAPI schema FinancialMovement → property business_type (enum).
 */
export type ApiBusinessType =
  /** Business-to-Business: venta a empresas */
  | "B2B"
  /** Business-to-Consumer: venta a consumidores finales */
  | "B2C"

/**
 * Agrupación temporal para endpoints de serie de tiempo.
 *
 * Valores válidos:
 *   - "day"   → agrupa por día (formato YYYY-MM-DD)
 *   - "week"  → agrupa por semana (formato YYYY-Www, ej: "2026-W14")
 *   - "month" → agrupa por mes (formato YYYY-MM, ej: "2026-03")
 *
 * Se usa en: query param group_by de GET /api/metrics/summary y
 * GET /api/metrics/alerts.
 *
 * Origen: OpenAPI spec → query parameter group_by (enum).
 */
export type ApiGroupBy =
  /** Agrupación diaria. Período con formato YYYY-MM-DD */
  | "day"
  /** Agrupación semanal. Período con formato YYYY-Www */
  | "week"
  /** Agrupación mensual. Período con formato YYYY-MM. Es el default del backend */
  | "month"

// ---------------------------------------------------------------------------
// Funcionalidad 1 — Filtro de rango de fechas
//   GET /api/metrics/facets
// ---------------------------------------------------------------------------

/**
 * FacetsResponse
 * ==============
 * Endpoint: GET /api/metrics/facets (sin parámetros)
 *
 * Propósito:
 *   - Conocer el rango completo de fechas disponible (min_date / max_date)
 *     para mostrarlo como hint en los inputs de fecha.
 *   - Conocer los valores posibles de los filtros (operation_types,
 *     business_types, categories) para construir selects dinámicos si
 *     hiciera falta en el futuro.
 *
 * Uso en frontend:
 *   - Se llama una vez al montar App. El resultado se guarda en el estado
 *     `facets` y se pasa a `buildPeriodLabel()` y a `DashboardHeader` como
 *     `dateRange`.
 *   - buildPeriodLabel usa `min_date` y `max_date` para etiquetar el período
 *     activo ("YYYY-MM-DD — YYYY-MM-DD").
 *   - DashboardHeader usa `dateRange` como atributo `min`/`max` en los inputs
 *     date para evitar seleccionar fechas fuera del rango disponible.
 *
 * Edge cases:
 *   - Si el fetch falla, el frontend no muestra el hint de rango ni el badge
 *     de período, pero el dashboard sigue funcionando (non-critical).
 *
 * @example
 *   {
 *     "operation_types": ["income", "outcome"],
 *     "business_types": ["B2B", "B2C"],
 *     "categories": ["administrative", "operational", "others", "sales", "suppliers"],
 *     "min_date": "2025-12-02",
 *     "max_date": "2026-11-27"
 *   }
 */
export interface FacetsResponse {
  /**
   * Tipos de operación disponibles en los datos.
   * Array con los valores de operation_type que existen al menos en un movimiento.
   *
   * Valores posibles: "income", "outcome".
   * Longitud típica: 2 (siempre ambos con seed=42).
   * Array vacío solo si no hay movimientos en absoluto.
   *
   * @example ["income", "outcome"]
   */
  operation_types: ApiOperationType[]

  /**
   * Tipos de negocio disponibles en los datos.
   * Array con los valores de business_type que existen al menos en un movimiento.
   *
   * Valores posibles: "B2B", "B2C".
   * Longitud típica: 2 (siempre ambos con seed=42).
   *
   * @example ["B2B", "B2C"]
   */
  business_types: ApiBusinessType[]

  /**
   * Categorías disponibles en los datos.
   * Array con los valores de category que existen al menos en un movimiento.
   * Ordenado alfabéticamente por el backend.
   *
   * Valores posibles: "administrative", "operational", "others", "sales", "suppliers".
   * Longitud típica: 5 (siempre todas con seed=42).
   *
   * @example ["administrative", "operational", "others", "sales", "suppliers"]
   */
  categories: ApiCategory[]

  /**
   * Fecha más antigua entre todos los movimientos.
   * Usada como valor `min` en <input type="date"> para evitar
   * que el usuario seleccione fechas anteriores a los datos disponibles.
   *
   * Formato: ISO 8601 → YYYY-MM-DD.
   * Valor típico con seed=42: "2025-12-02".
   * Puede ser cualquier fecha >= "2025-01-01" (dependiendo del seed).
   *
   * @example "2025-12-02"
   */
  min_date: string

  /**
   * Fecha más reciente entre todos los movimientos.
   * Usada como valor `max` en <input type="date"> para evitar
   * que el usuario seleccione fechas posteriores a los datos disponibles.
   *
   * Formato: ISO 8601 → YYYY-MM-DD.
   * Valor típico con seed=42: "2026-11-27".
   *
   * @example "2026-11-27"
   */
  max_date: string
}

/**
 * DateRange — subtipo útil para props de componentes.
 *
 * Representa un par (min, max) de fechas, derivado de FacetsResponse
 * o de los estados locales startDate/endDate.
 *
 * Uso:
 *   dateRange: { min: facets.min_date, max: facets.max_date }
 *   se pasa a DashboardHeader para limitar los inputs <input type="date">.
 *
 * Formato: ambas propiedades son strings ISO 8601 (YYYY-MM-DD).
 *
 * @example { min: "2025-12-02", max: "2026-11-27" }
 */
export interface DateRange {
  /**
   * Fecha mínima (inicio del rango).
   * Coincide con FacetsResponse.min_date cuando se deriva de facets,
   * o con startDate cuando se deriva del filtro activo.
   *
   * Formato: YYYY-MM-DD.
   *
   * @example "2025-12-02"
   */
  min: string

  /**
   * Fecha máxima (fin del rango).
   * Coincide con FacetsResponse.max_date cuando se deriva de facets,
   * o con endDate cuando se deriva del filtro activo.
   *
   * Formato: YYYY-MM-DD.
   *
   * @example "2026-11-27"
   */
  max: string
}

// ---------------------------------------------------------------------------
// Funcionalidad 2 — Tabla de alertas de anomalías
//   GET /api/metrics/alerts
// ---------------------------------------------------------------------------

/**
 * AlertEntry
 * ==========
 * Cada elemento del array que devuelve GET /api/metrics/alerts.
 *
 * El backend detecta anomalías comparando el outcome de cada período contra
 * el promedio móvil de los 3 períodos anteriores (baseline_average). Si el
 * incremento supera el threshold, se emite una alerta.
 *
 * Uso en frontend:
 *   - AlertEntry se asigna directamente al estado `alerts: MetricsAlert[]`
 *     (en App.tsx). La interfaz MetricsAlert de financial-types.ts tiene los
 *     mismos campos con los mismos nombres.
 *   - AlertsTable renderiza una fila por entry con:
 *       Period   → period
 *       Outcome  → outcome_total (formateado con formatCurrency)
 *       Baseline → baseline_average (formateado con formatCurrency)
 *       Increase → increase_ratio (formateado como porcentaje: +46.9%)
 *
 * Edge cases:
 *   - increase_ratio puede ser cualquier número positivo > threshold.
 *   - Si threshold es muy alto (ej: 0.5) el array puede estar vacío.
 *   - El frontend muestra un empty state con icono AlertTriangle cuando
 *     alerts.length === 0.
 *
 * @example
 *   { "period": "2026-03", "outcome_total": 88076.9, "baseline_average": 59977.58, "increase_ratio": 0.4685 }
 */
export interface AlertEntry {
  /**
   * Período en que se detectó la anomalía.
   *
   * Formato: YYYY-MM (ISO mensual).
   * Coincide con la agrupación por defecto del backend (group_by=month).
   * Si el backend cambiara a group_by=day o week, el formato sería
   * YYYY-MM-DD o YYYY-Www respectivamente.
   *
   * @example "2026-03"
   */
  period: string

  /**
   * Suma total de outcome (expensas) en el período de la alerta.
   * Es el valor real que se compara contra la línea de base para
   * determinar si hay una anomalía.
   *
   * Rango típico con seed=42: ~40,000 a ~100,000 (dependiendo del mes).
   * Siempre >= 0.
   * Precisión: hasta 2 decimales (devuelto por el backend como float64).
   *
   * @example 88076.9
   */
  outcome_total: number

  /**
   * Promedio de outcome de los 3 períodos anteriores (baseline móvil).
   * Sirve como referencia para determinar si el valor actual es anómalo.
   * El backend calcula: (suma de outcomes de los 3 períodos previos) / 3.
   *
   * Rango típico con seed=42: ~55,000 a ~65,000.
   * Siempre >= 0.
   * Precisión: hasta 2 decimales.
   *
   * @example 59977.58
   */
  baseline_average: number

  /**
   * Proporción de incremento respecto a la línea de base.
   * Indica cuánto se desvió el outcome real respecto al promedio histórico.
   *
   * Fórmula: (outcome_total - baseline_average) / baseline_average.
   * Un valor de 0.4685 significa que el outcome fue un 46.85% superior
   * al promedio de los 3 meses anteriores.
   *
   * Rango: cualquier número positivo (no hay cota superior).
   * Siempre > threshold (si no, el backend no emite la alerta).
   * Para mostrarlo en UI: (increase_ratio * 100).toFixed(1) + "%".
   *
   * @example 0.4685
   */
  increase_ratio: number
}

/**
 * AlertResponse
 * =============
 * Respuesta completa del endpoint GET /api/metrics/alerts.
 *
 * Es un array de AlertEntry, ordenado por period ascendente.
 * Si ningún período supera el threshold, el array está vacío ([]).
 *
 * @example
 *   [
 *     { "period": "2026-03", "outcome_total": 88076.9, "baseline_average": 59977.58, "increase_ratio": 0.4685 },
 *     { "period": "2026-06", "outcome_total": 80212.01, "baseline_average": 60085.17, "increase_ratio": 0.335 }
 *   ]
 */
export type AlertResponse = AlertEntry[]

// ---------------------------------------------------------------------------
// Funcionalidad 3 — Vista comparativa B2B vs B2C
//   GET /api/metrics/categories/top
//   GET /api/metrics/summary
// ---------------------------------------------------------------------------

/**
 * CategoryEntry
 * =============
 * Cada elemento del array que devuelve GET /api/metrics/categories/top.
 *
 * Uso en frontend:
 *   - Se asigna directamente al estado como `TopCategoryItem[]`.
 *   - B2bB2cView renderiza dos tablas paralelas (B2B / B2C), cada una con
 *     columnas: Category, Total (formatCurrency), % of group (calculado).
 *   - El porcentaje del grupo se calcula client-side dividiendo
 *     `total_amount` del item por el total del segmento (obtenido de
 *     SummaryResponse).
 *
 * Edge cases:
 *   - El backend puede devolver 0, 1 o hasta `limit` items.
 *   - Con `operation_type=income` y datos mock, solo aparecen categorías
 *     "sales" y "others" (el mock da 90% sales, 10% others para income).
 *
 * @example
 *   { "category": "sales", "operation_type": "income", "total_amount": 557903.97 }
 */
export interface CategoryEntry {
  /**
   * Nombre de la categoría.
   *
   * Valores posibles: "suppliers", "sales", "operational", "administrative", "others".
   * Coincide exactamente con los valores del enum ApiCategory.
   * El backend filtra por operation_type antes de agrupar, así que para
   * income solo aparecen "sales" y "others" (con seed=42).
   *
   * @example "sales"
   */
  category: ApiCategory

  /**
   * Tipo de operación.
   * Coincide con el valor del query param operation_type enviado en la
   * solicitud. Si se pidió income, todas las entries tienen "income".
   *
   * Valores posibles: "income", "outcome".
   *
   * @example "income"
   */
  operation_type: ApiOperationType

  /**
   * Suma total de montos para esa categoría.
   * Es el agregado de todos los movimientos que pertenecen a la categoría,
   * filtrados por operation_type y business_type si se especificaron.
   *
   * Rango típico con seed=42 y B2B income:
   *   - sales: ~557,903.97
   *   - others: ~57,636.75
   * Siempre >= 0.
   * Precisión: redondeado a 2 decimales (float64).
   *
   * @example 557903.97
   */
  total_amount: number
}

/**
 * TopCategoriesResponse
 * =====================
 * Respuesta completa del endpoint GET /api/metrics/categories/top.
 *
 * Es un array de CategoryEntry, ordenado por total_amount descendente
 * (de mayor a menor). Limitado por el query param `limit` (default: 5,
 * máximo: 20).
 *
 * @example
 *   [
 *     { "category": "sales", "operation_type": "income", "total_amount": 557903.97 },
 *     { "category": "others", "operation_type": "income", "total_amount": 57636.75 }
 *   ]
 */
export type TopCategoriesResponse = CategoryEntry[]

/**
 * SummaryEntry
 * ============
 * Cada elemento del array que devuelve GET /api/metrics/summary.
 *
 * Uso en frontend:
 *   - B2bB2cView usa este endpoint para obtener el ingreso total de un
 *     segmento (B2B o B2C). Hace fetch con:
 *       group_by=month&operation_type=income&business_type=B2B
 *   - Luego reduce el array: `data.reduce((sum, item) => sum + item.income, 0)`
 *     para obtener el total del segmento.
 *   - Solo usa `income`; `outcome` y `net` se ignoran (porque el filtro
 *     `operation_type=income` hace que outcome sea siempre 0).
 *
 * Edge cases:
 *   - Si no hay datos para el período, el array está vacío → total = 0.
 *   - El backend filtra por business_type ANTES de agrupar, así que cada
 *     entry contiene datos de un solo segmento.
 *
 * @example
 *   { "period": "2026-01", "income": 99747.17, "outcome": 0.0, "net": 99747.17 }
 */
export interface SummaryEntry {
  /**
   * Período al que corresponde el resumen.
   *
   * Formato según el group_by solicitado:
   *   - "month" → "YYYY-MM" (ej: "2026-01")
   *   - "day"   → "YYYY-MM-DD" (ej: "2026-01-15")
   *   - "week"  → "YYYY-Www" (ej: "2026-W03")
   * El frontend siempre usa "month".
   *
   * @example "2026-01"
   */
  period: string

  /**
   * Total de ingresos en el período.
   * Suma de todos los movimientos con operation_type="income" en el período.
   *
   * Rango típico con seed=42: ~30,000 a ~170,000 por mes.
   * Siempre >= 0.
   * Si se filtró por operation_type=outcome, este valor es 0.
   * Precisión: redondeado a 2 decimales (float64).
   *
   * @example 99747.17
   */
  income: number

  /**
   * Total de egresos en el período.
   * Suma de todos los movimientos con operation_type="outcome" en el período.
   *
   * Rango típico con seed=42: ~40,000 a ~100,000 por mes.
   * Siempre >= 0.
   * Si se filtró por operation_type=income, este valor es 0.
   * Precisión: redondeado a 2 decimales (float64).
   *
   * @example 0.0
   */
  outcome: number

  /**
   * Diferencia neta: income - outcome.
   *
   * Representa el resultado financiero del período.
   * Positivo → superávit (ingresos > egresos).
   * Negativo → déficit (ingresos < egresos).
   * Cero → equilibrio.
   *
   * Siempre es igual a income - outcome (puede ser negativo).
   * Precisión: redondeado a 2 decimales (float64).
   *
   * @example 99747.17
   */
  net: number
}

/**
 * SummaryResponse
 * ===============
 * Respuesta completa del endpoint GET /api/metrics/summary.
 *
 * Es un array de SummaryEntry, ordenado por period ascendente.
 * Agrupado según el query param group_by (default: "month").
 * Filtrado por business_type y operation_type si se especifican.
 *
 * @example
 *   [
 *     { "period": "2026-01", "income": 99747.17, "outcome": 0.0, "net": 99747.17 },
 *     { "period": "2026-02", "income": 161924.67, "outcome": 0.0, "net": 161924.67 }
 *   ]
 */
export type SummaryResponse = SummaryEntry[]

// ---------------------------------------------------------------------------
// Mapa de correspondencia: spec types ↔ runtime types en financial-types.ts
// ---------------------------------------------------------------------------
//
// spec/api-types.ts              | financial-types.ts (runtime)     | Diferencia
// -------------------------------|----------------------------------|--------------------------
// FacetsResponse                 | MetricsFacets                    | Mismos campos
// AlertEntry / AlertResponse     | MetricsAlert / MetricsAlert[]    | Mismos campos
// CategoryEntry                  | TopCategoryItem                  | category usa ApiCategory (no string)
// TopCategoriesResponse          | TopCategoryItem[]                | Mismos campos
// SummaryEntry / SummaryResponse | (no existe, tipado inline)       | Solo se usa en B2bB2cView
//
// Nota: En el runtime, financial-types.ts usa nombres más genéricos porque
//   también sirven como tipos de estado interno (ej: KPIMetrics no es una
//   respuesta directa de la API, es un cómputo client-side).
