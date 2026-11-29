/**
 * Query Parameter Type Definitions
 *
 * This file defines TypeScript interfaces for all query parameters used by API endpoints
 * and frontend hooks. These types are used to build query strings, validate inputs,
 * and provide type-safe parameter passing throughout the application.
 *
 * Key features:
 * - All date parameters use ISO 8601 format (YYYY-MM-DD)
 * - Optional parameters are marked with ?
 * - Enums match API specifications exactly
 * - Includes validation helpers and documentation for each parameter
 */

import type { OperationType, Category, BusinessType } from './api-types';

// ============================================================================
// 1. DATE RANGE FILTER - Base Filter for Dates
// ============================================================================

/**
 * DateRangeFilter
 *
 * Represents optional start and end date parameters for filtering financial data.
 * Both parameters are completely optional - if omitted, no date filtering is applied.
 *
 * Usage contexts:
 * - Dashboard date range selection
 * - Historical data filtering
 * - Period comparison setup
 *
 * Format:
 * - ISO 8601 string: "YYYY-MM-DD"
 * - Example: "2026-01-15"
 *
 * Validation rules:
 * - Must be valid dates
 * - start_date should be <= end_date (if both provided)
 * - Format must be exact: YYYY-MM-DD (no other separators)
 *
 * @example
 * // All valid variations:
 * const filter1: DateRangeFilter = {};
 * const filter2: DateRangeFilter = { start_date: "2026-01-01" };
 * const filter3: DateRangeFilter = { end_date: "2026-12-31" };
 * const filter4: DateRangeFilter = {
 *   start_date: "2026-01-01",
 *   end_date: "2026-12-31"
 * };
 */
export interface DateRangeFilter {
  /**
   * Start date (inclusive) for filtering data
   *
   * @description Marks the beginning of the date range. All transactions on or after this date are included.
   * @format ISO 8601 date string (YYYY-MM-DD)
   * @example "2026-01-01"
   * @valid Must be a valid date, optionally paired with end_date
   * @required No (completely optional)
   */
  start_date?: string;

  /**
   * End date (inclusive) for filtering data
   *
   * @description Marks the end of the date range. All transactions on or before this date are included.
   * @format ISO 8601 date string (YYYY-MM-DD)
   * @example "2026-12-31"
   * @valid Must be a valid date, optionally paired with start_date
   * @required No (completely optional)
   * @note If both start_date and end_date are provided, start_date should be <= end_date
   */
  end_date?: string;
}

// ============================================================================
// 2. B2B METRICS PARAMS - B2B Dashboard Filters
// ============================================================================

/**
 * B2BMetricsParams
 *
 * Query parameters for GET /api/metrics/b2b endpoint.
 * Includes date range filtering plus optional category and operation type filters.
 * Business type is locked to "B2B" - no business_type parameter needed.
 *
 * Usage:
 * - B2B Dashboard component
 * - useB2BMetrics hook
 *
 * @example
 * const params: B2BMetricsParams = {
 *   start_date: "2026-01-01",
 *   end_date: "2026-01-31",
 *   category: "sales",
 *   operation_type: "income"
 * };
 */
export interface B2BMetricsParams extends DateRangeFilter {
  /**
   * Financial transaction category filter
   *
   * @description Narrows results to transactions in a specific category. When omitted, all categories are included.
   * @format String enum - must match exactly
   * @valid "suppliers" | "sales" | "operational" | "administrative" | "others"
   * @example "sales"
   * @required No (optional)
   * @note Case-sensitive: "Sales" or "SALES" will not match "sales"
   */
  category?: Category;

  /**
   * Operation type filter (income vs outcome)
   *
   * @description Filters transactions by direction - either income (revenue) or outcome (expenses).
   * @format String enum - must match exactly
   * @valid "income" (revenue/incoming) | "outcome" (expenses/outgoing)
   * @example "income"
   * @required No (optional)
   * @note If omitted, both income and outcome transactions are included
   * @note In UI, "outcome" is typically labeled as "Expenses" for business users
   */
  operation_type?: OperationType;
}

// ============================================================================
// 3. B2C METRICS PARAMS - B2C Dashboard Filters
// ============================================================================

/**
 * B2CMetricsParams
 *
 * Query parameters for GET /api/metrics/b2c endpoint.
 * Includes date range filtering plus optional category and operation type filters.
 * Business type is locked to "B2C" - no business_type parameter needed.
 *
 * Usage:
 * - B2C Dashboard component
 * - useB2CMetrics hook
 *
 * @example
 * const params: B2CMetricsParams = {
 *   start_date: "2026-01-01",
 *   end_date: "2026-01-31",
 *   category: "sales"
 * };
 */
export interface B2CMetricsParams extends DateRangeFilter {
  /**
   * Financial transaction category filter
   *
   * @description Narrows results to transactions in a specific category. When omitted, all categories are included.
   * @format String enum - must match exactly
   * @valid "suppliers" | "sales" | "operational" | "administrative" | "others"
   * @example "sales"
   * @required No (optional)
   * @note Case-sensitive: "Sales" or "SALES" will not match "sales"
   */
  category?: Category;

  /**
   * Operation type filter (income vs outcome)
   *
   * @description Filters transactions by direction - either income (revenue) or outcome (expenses).
   * @format String enum - must match exactly
   * @valid "income" (revenue/incoming) | "outcome" (expenses/outgoing)
   * @example "income"
   * @required No (optional)
   * @note If omitted, both income and outcome transactions are included
   * @note In UI, "outcome" is typically labeled as "Expenses" for business users
   */
  operation_type?: OperationType;
}

// ============================================================================
// 4. COMPARISON PARAMS - Period Comparison Filters
// ============================================================================

/**
 * ComparisonParams
 *
 * Query parameters for GET /api/metrics/comparison endpoint.
 * Both start_date and end_date are REQUIRED.
 * Optionally filter to a specific business type.
 *
 * The endpoint automatically calculates the previous period by mirroring
 * the duration of the current period backwards in time.
 *
 * Usage:
 * - Comparison Widget
 * - useMetricsComparison hook
 * - Period-over-period analysis
 *
 * Comparison Logic:
 * If current period is 61 days (Sep 1 - Oct 31), previous period is auto-calculated
 * as the 61 days immediately before the start date (Jul 1 - Aug 31).
 *
 * @example
 * // Compare Q3 2026 vs Q2 2026
 * const params: ComparisonParams = {
 *   start_date: "2026-07-01",    // Current: Q3
 *   end_date: "2026-09-30",
 *   // Previous: Q2 is auto-calculated (90 days back)
 * };
 *
 * @example
 * // Compare B2B performance last 30 days vs previous 30 days
 * const params: ComparisonParams = {
 *   start_date: "2026-10-01",
 *   end_date: "2026-10-31",
 *   business_type: "B2B"
 * };
 */
export interface ComparisonParams {
  /**
   * Start date of the current analysis period
   *
   * @description Marks the beginning of the period to analyze. The endpoint automatically calculates
   * the previous period by mirroring this period's duration backwards in time.
   * @format ISO 8601 date string (YYYY-MM-DD)
   * @example "2026-07-01"
   * @valid Must be a valid date, should be <= end_date
   * @required Yes (REQUIRED - will return 422 error if missing)
   * @note If period is 90 days, previous period will also be 90 days (auto-calculated)
   */
  start_date: string;

  /**
   * End date of the current analysis period
   *
   * @description Marks the end of the period to analyze. Combined with start_date to calculate
   * the period duration for automatic previous period calculation.
   * @format ISO 8601 date string (YYYY-MM-DD)
   * @example "2026-09-30"
   * @valid Must be a valid date, should be >= start_date
   * @required Yes (REQUIRED - will return 422 error if missing)
   * @note The difference between end_date and start_date determines the previous period length
   */
  end_date: string;

  /**
   * Filter comparison results to a specific business type
   *
   * @description Optionally restrict the analysis to either B2B or B2C transactions.
   * When omitted, the comparison includes all business types combined.
   * @format String enum - must match exactly
   * @valid "B2B" | "B2C"
   * @example "B2B"
   * @required No (optional)
   * @note Case-sensitive: "b2b" or "b2b" will not match "B2B"
   * @note If omitted, results include both B2B and B2C transactions
   */
  business_type?: BusinessType;
}

// ============================================================================
// 5. ALERTS PARAMS - Anomaly Detection Filters
// ============================================================================

/**
 * AlertsParams
 *
 * Query parameters for anomaly detection and alerting systems.
 * Includes severity threshold and optional date range filtering.
 *
 * Usage:
 * - Anomalies dashboard table
 * - Alert filtering and sorting
 * - Threshold-based alert configuration
 *
 * Severity levels (from least to most critical):
 * - "low": Minor anomalies, informational
 * - "medium": Moderate issues requiring attention
 * - "high": Significant anomalies, action recommended
 * - "critical": Severe issues requiring immediate action
 *
 * Threshold behavior:
 * - If threshold is "high", only "high" and "critical" alerts are returned
 * - If threshold is "low", all alerts are returned (no filtering by severity)
 * - null threshold means no severity filtering
 *
 * @example
 * // Show all critical and high severity alerts
 * const params: AlertsParams = {
 *   severity_threshold: "high"
 * };
 *
 * @example
 * // Show medium+ severity alerts from last month
 * const params: AlertsParams = {
 *   severity_threshold: "medium",
 *   start_date: "2026-10-01",
 *   end_date: "2026-10-31"
 * };
 *
 * @example
 * // Show all alerts regardless of severity for specific date
 * const params: AlertsParams = {
 *   start_date: "2026-10-15",
 *   end_date: "2026-10-15"
 * };
 */
export interface AlertsParams extends DateRangeFilter {
  /**
   * Minimum severity level threshold for alerts
   *
   * @description Filters alerts to show only those at or above the specified severity level.
   * Acts as a minimum threshold - higher levels are always included.
   * @format String enum - must match exactly
   * @valid "low" | "medium" | "high" | "critical"
   * @example "high"
   * @required No (optional)
   * @mapping
   *   - "low": includes all alerts (low, medium, high, critical)
   *   - "medium": includes medium, high, critical (excludes low)
   *   - "high": includes high, critical (excludes low, medium)
   *   - "critical": includes only critical alerts
   *   - undefined: no severity filtering applied
   * @note Case-sensitive: "High" or "HIGH" will not match "high"
   * @default undefined (no severity filtering)
   */
  severity_threshold?: 'low' | 'medium' | 'high' | 'critical';

  /**
   * Financial transaction category filter
   *
   * @description Narrows alert results to a specific category. When omitted, all categories are included.
   * @format String enum - must match exactly
   * @valid "suppliers" | "sales" | "operational" | "administrative" | "others"
   * @example "suppliers"
   * @required No (optional)
   * @note Case-sensitive: "Sales" or "SALES" will not match "sales"
   * @note If omitted, alerts from all categories are returned
   */
  category?: Category;

  /**
   * Filter alerts to a specific business type
   *
   * @description Optionally restrict alerts to either B2B or B2C transactions.
   * When omitted, alerts from all business types are included.
   * @format String enum - must match exactly
   * @valid "B2B" | "B2C"
   * @example "B2C"
   * @required No (optional)
   * @note Case-sensitive: "b2b" or "b2c" will not match "B2B" or "B2C"
   * @note If omitted, alerts from both B2B and B2C are returned
   */
  business_type?: BusinessType;

  /**
   * Maximum number of alerts to return in response
   *
   * @description Limits the result set to a maximum number of records. Used for pagination
   * and preventing excessively large responses.
   * @format Positive integer
   * @valid 1 to 1000 (depends on API configuration)
   * @example 50
   * @required No (optional)
   * @default 50 (server-side default if omitted)
   * @note Must be used with offset for pagination: skip offset records, return limit records
   * @note If set to 0, server behavior is undefined (should be validated on client)
   */
  limit?: number;

  /**
   * Number of records to skip before returning results (pagination offset)
   *
   * @description Implements zero-based pagination. Combined with limit for paginating large result sets.
   * @format Non-negative integer
   * @valid 0 to unlimited (depending on total alert count)
   * @example 100
   * @required No (optional)
   * @default 0 (no skipping, return from first record)
   * @note Zero-indexed: offset=0 starts at first record, offset=20 skips first 20 and starts at record 21
   * @note Must be >= 0
   * @formula Page calculation: pageNumber = (offset / limit) + 1
   */
  offset?: number;
}

// ============================================================================
// 6. TOP CATEGORIES PARAMS - Category Comparison Filters
// ============================================================================

/**
 * TopCategoriesParams
 *
 * Query parameters for category comparison analysis.
 * Shows performance metrics for each category broken down by B2B vs B2C.
 *
 * Usage:
 * - Category comparison table/widget
 * - Category performance analysis
 * - Trend tracking by category
 *
 * Sorting:
 * - "b2b_net": Sort by B2B net value (highest to lowest)
 * - "b2c_net": Sort by B2C net value (highest to lowest)
 * - "total_net": Sort by combined B2B + B2C net
 * - "variance_pct": Sort by B2B vs B2C variance
 * - "category": Sort alphabetically by category name
 *
 * Operation type filter:
 * - "income": Show only income metrics
 * - "outcome": Show only outcome metrics
 * - undefined: Show both income and outcome combined
 *
 * @example
 * // Compare all categories for January, sorted by B2B performance
 * const params: TopCategoriesParams = {
 *   start_date: "2026-01-01",
 *   end_date: "2026-01-31",
 *   sort_by: "b2b_net",
 *   limit: 10
 * };
 *
 * @example
 * // Show top 5 categories by B2C income only
 * const params: TopCategoriesParams = {
 *   start_date: "2026-10-01",
 *   end_date: "2026-10-31",
 *   operation_type: "income",
 *   sort_by: "b2c_net",
 *   limit: 5
 * };
 *
 * @example
 * // Find categories with highest variance between B2B and B2C
 * const params: TopCategoriesParams = {
 *   start_date: "2026-07-01",
 *   end_date: "2026-09-30",
 *   sort_by: "variance_pct",
 *   limit: 10
 * };
 */
export interface TopCategoriesParams extends DateRangeFilter {
  /**
   * Filter by operation type (income vs outcome)
   *
   * @description Narrows category metrics to show only income or only outcome transactions.
   * When omitted, both income and outcome are combined in results.
   * @format String enum - must match exactly
   * @valid "income" | "outcome"
   * @example "income"
   * @required No (optional)
   * @mapping
   *   - "income": show only income-related metrics
   *   - "outcome": show only outcome-related metrics
   *   - undefined: show both combined
   * @note Case-sensitive: "Income" or "INCOME" will not match "income"
   * @default undefined (both income and outcome included)
   */
  operation_type?: OperationType;

  /**
   * Maximum number of category rows to return
   *
   * @description Limits the result set to top N categories. Used to focus on most important
   * categories and prevent returning all categories at once.
   * @format Positive integer
   * @valid 1 to 100
   * @example 10
   * @required No (optional)
   * @default 10 (if omitted, default is 10 categories)
   * @note Must be used with sort_by to control which categories appear at top
   * @note If set higher than available categories, returns all available categories
   * @note Must be >= 1 (0 or negative values should be validated on client)
   */
  limit?: number;

  /**
   * Field to sort results by
   *
   * @description Determines the ranking order when returning top categories.
   * Different sort fields highlight different insights (B2B performance, B2C performance, variance, etc.)
   * @format String enum - must match exactly
   * @valid "b2b_net" | "b2c_net" | "total_net" | "variance_pct" | "category"
   * @example "b2b_net"
   * @required No (optional)
   * @default "total_net" (if omitted, sorted by combined B2B+B2C)
   * @mapping
   *   - "b2b_net": sort by B2B net value (descending - highest first)
   *   - "b2c_net": sort by B2C net value (descending - highest first)
   *   - "total_net": sort by combined B2B+B2C net (descending - highest first)
   *   - "variance_pct": sort by B2B/B2C variance percentage (descending - largest difference first)
   *   - "category": sort alphabetically by category name (ascending)
   * @note Case-sensitive: "B2B_NET" will not match "b2b_net"
   * @note Descending order (highest to lowest) for numeric fields except "category" which is alphabetical
   */
  sort_by?: 'b2b_net' | 'b2c_net' | 'total_net' | 'variance_pct' | 'category';

  /**
   * Number of records to skip before returning results (pagination offset)
   *
   * @description Implements zero-based pagination for category results. Combined with limit
   * for paginating through large category result sets.
   * @format Non-negative integer
   * @valid 0 to unlimited (depending on total category count)
   * @example 20
   * @required No (optional)
   * @default 0 (no skipping, return from first category)
   * @note Zero-indexed: offset=0 starts at first result, offset=20 skips first 20
   * @note Must be >= 0
   * @formula Page calculation: pageNumber = Math.floor(offset / limit) + 1
   * @example With limit=10: offset=0 is page 1, offset=10 is page 2, offset=20 is page 3
   */
  offset?: number;
}

// ============================================================================
// 7. GENERIC HOOK FILTER PARAMS
// ============================================================================

/**
 * GenericMetricsParams
 *
 * Union type for generic metrics parameters.
 * Used when a function/hook needs to accept any of the standard metric parameters.
 *
 * Usage:
 * - Generic parameter validation
 * - API service layer query builder
 */
export type GenericMetricsParams =
  | B2BMetricsParams
  | B2CMetricsParams
  | ComparisonParams
  | AlertsParams
  | TopCategoriesParams;

// ============================================================================
// 8. PAGINATION PARAMS - For Large Result Sets
// ============================================================================

/**
 * PaginationParams
 *
 * Standard pagination parameters for endpoints returning large datasets.
 *
 * Usage:
 * - Table pagination
 * - Large result set handling
 * - API service layer pagination logic
 *
 * @example
 * const params: PaginationParams = {
 *   limit: 20,
 *   offset: 40  // Page 3: 40-59 (zero-indexed)
 * };
 */
export interface PaginationParams {
  /**
   * Maximum number of results to return in a single response
   *
   * @description Caps the size of the result set. Used to prevent excessively large responses
   * and implement pagination on large datasets.
   * @format Positive integer
   * @valid 1 to 100 (depends on endpoint configuration)
   * @example 20
   * @required No (optional)
   * @default 20 (server-side default if omitted)
   * @note Must be used with offset for multi-page pagination
   * @note Server may impose maximum limit (typically 100); higher values may be capped
   * @note If set to 0, server behavior is undefined (should be validated on client)
   */
  limit?: number;

  /**
   * Number of results to skip before returning results (zero-indexed pagination)
   *
   * @description Implements standard pagination by skipping N records. Combined with limit
   * to retrieve specific pages of results.
   * @format Non-negative integer
   * @valid 0 to unlimited (depending on total result count)
   * @example 40
   * @required No (optional)
   * @default 0 (no skipping, return from first result)
   * @note Zero-indexed: offset=0 is first record, offset=20 skips first 20 records
   * @note Must be >= 0
   * @formula Page number: pageNumber = Math.floor(offset / limit) + 1
   * @example With limit=20: offset=0 (page 1), offset=20 (page 2), offset=40 (page 3)
   */
  offset?: number;
}

// ============================================================================
// 9. SORTING PARAMS - For Result Ordering
// ============================================================================

/**
 * SortParams
 *
 * Standard sorting parameters for endpoints returning sortable data.
 *
 * Usage:
 * - Table sorting
 * - Ranked results
 * - API service layer sorting
 *
 * @example
 * const params: SortParams = {
 *   sort_by: "amount",
 *   sort_order: "descending"
 * };
 */
export interface SortParams {
  /**
   * Field to sort results by
   *
   * @description Specifies which column/field to use for ordering results.
   * Valid field names depend on the endpoint and data type being returned.
   * @format String (endpoint-specific)
   * @valid Depends on endpoint (e.g., "amount", "date", "category", "net_value")
   * @example "amount"
   * @required No (optional)
   * @note Must be paired with sort_order for meaningful sorting
   * @note If sort_order is provided but sort_by is omitted, sort_by should default to primary field
   * @note Server may ignore unknown field names
   */
  sort_by?: string;

  /**
   * Direction for sorting results
   *
   * @description Specifies whether results should be sorted in ascending or descending order.
   * @format String enum - must match exactly
   * @valid "ascending" | "descending"
   * @example "descending"
   * @required No (optional)
   * @default undefined (server-defined default, typically "ascending")
   * @mapping
   *   - "ascending": smallest to largest, A to Z, oldest to newest
   *   - "descending": largest to smallest, Z to A, newest to oldest
   * @note Case-sensitive: "Ascending" or "ASCENDING" will not match "ascending"
   * @note Only meaningful when paired with sort_by field
   */
  sort_order?: 'ascending' | 'descending';
}

// ============================================================================
// 10. COMBINED ADVANCED PARAMS
// ============================================================================

/**
 * AdvancedMetricsParams
 *
 * Extended parameters combining filters, pagination, and sorting.
 * Used for advanced dashboard features with complex filtering.
 *
 * Usage:
 * - Advanced search/filter dashboards
 * - Paginated table components
 * - Multi-criteria sorting
 */
export interface AdvancedMetricsParams extends DateRangeFilter, PaginationParams, SortParams {
  /**
   * Financial transaction category filter
   *
   * @description Narrows results to transactions in a specific category. When omitted, all categories are included.
   * @format String enum - must match exactly
   * @valid "suppliers" | "sales" | "operational" | "administrative" | "others"
   * @example "sales"
   * @required No (optional)
   * @note Case-sensitive: "Sales" or "SALES" will not match "sales"
   * @note If omitted, results from all categories are included
   */
  category?: Category;

  /**
   * Operation type filter (income vs outcome)
   *
   * @description Filters transactions by direction - either income (revenue) or outcome (expenses).
   * @format String enum - must match exactly
   * @valid "income" (revenue/incoming) | "outcome" (expenses/outgoing)
   * @example "income"
   * @required No (optional)
   * @note If omitted, both income and outcome transactions are included
   * @note In UI, "outcome" is typically labeled as "Expenses" for business users
   * @note Case-sensitive: "Income" or "INCOME" will not match "income"
   */
  operation_type?: OperationType;

  /**
   * Filter results to a specific business type
   *
   * @description Optionally restrict results to either B2B or B2C transactions.
   * When omitted, results from both business types are included.
   * @format String enum - must match exactly
   * @valid "B2B" | "B2C"
   * @example "B2B"
   * @required No (optional)
   * @note Case-sensitive: "b2b" or "b2c" will not match "B2B" or "B2C"
   * @note If omitted, results from both B2B and B2C are included
   */
  business_type?: BusinessType;

  /**
   * Minimum severity level threshold (for alerts)
   *
   * @description When filtering alerts, specifies the minimum severity level to include.
   * Acts as a threshold - higher severity levels are always included.
   * @format String enum - must match exactly
   * @valid "low" | "medium" | "high" | "critical"
   * @example "high"
   * @required No (optional, only used for alert queries)
   * @mapping
   *   - "low": includes all alerts
   *   - "medium": includes medium, high, critical
   *   - "high": includes high, critical
   *   - "critical": includes only critical
   *   - undefined: no severity filtering
   * @note Case-sensitive: "High" or "HIGH" will not match "high"
   * @default undefined (no severity filtering)
   */
  severity_threshold?: 'low' | 'medium' | 'high' | 'critical';
}

// ============================================================================
// 11. TYPE GUARDS & VALIDATION HELPERS
// ============================================================================

/**
 * Type guard to check if params are ComparisonParams (requires both dates)
 *
 * @example
 * if (isComparisonParams(params)) {
 *   // Both start_date and end_date are guaranteed to exist
 *   const comparison = await fetchComparison(params);
 * }
 */
export function isComparisonParams(params: unknown): params is ComparisonParams {
  if (typeof params !== 'object' || params === null) return false;
  const p = params as Record<string, unknown>;
  return (
    typeof p.start_date === 'string' &&
    typeof p.end_date === 'string' &&
    p.start_date.length > 0 &&
    p.end_date.length > 0
  );
}

/**
 * Type guard to check if params are AlertsParams
 *
 * @example
 * if (isAlertsParams(params)) {
 *   const alerts = await fetchAlerts(params);
 * }
 */
export function isAlertsParams(params: unknown): params is AlertsParams {
  if (typeof params !== 'object' || params === null) return false;
  const p = params as Record<string, unknown>;
  return (
    typeof p.severity_threshold === 'string' ||
    typeof p.start_date === 'string' ||
    typeof p.end_date === 'string'
  );
}

/**
 * Type guard to check if params are TopCategoriesParams
 *
 * @example
 * if (isTopCategoriesParams(params)) {
 *   const categories = await fetchTopCategories(params);
 * }
 */
export function isTopCategoriesParams(params: unknown): params is TopCategoriesParams {
  if (typeof params !== 'object' || params === null) return false;
  const p = params as Record<string, unknown>;
  return (
    typeof p.limit === 'number' ||
    typeof p.sort_by === 'string' ||
    typeof p.start_date === 'string' ||
    typeof p.end_date === 'string'
  );
}

// ============================================================================
// 12. DATE VALIDATION HELPERS
// ============================================================================

/**
 * Validates if a string is a valid ISO 8601 date (YYYY-MM-DD)
 *
 * @example
 * isValidDateString("2026-01-15") // true
 * isValidDateString("2026-13-01") // false
 * isValidDateString("01/15/2026") // false
 */
export function isValidDateString(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }
  const d = new Date(date);
  return d instanceof Date && !isNaN(d.getTime());
}

/**
 * Validates if start_date <= end_date when both are provided
 *
 * @example
 * isValidDateRange({
 *   start_date: "2026-01-01",
 *   end_date: "2026-12-31"
 * }) // true
 */
export function isValidDateRange(filter: DateRangeFilter): boolean {
  if (!filter.start_date || !filter.end_date) {
    return true; // Both optional
  }
  return filter.start_date <= filter.end_date;
}
