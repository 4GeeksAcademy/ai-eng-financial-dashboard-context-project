/**
 * API Response Type Definitions
 *
 * This file defines TypeScript interfaces for all API responses used by the three main features:
 * 1. FacetsResponse - Date range and B2B/B2C view reference
 * 2. AlertsResponse - Anomalies table with AlertEntry items
 * 3. TopCategoriesResponse - Comparative B2B vs B2C categories table with CategoryEntry items
 *
 * All types match the actual API contracts from:
 * - GET /api/metrics/b2b
 * - GET /api/metrics/b2c
 * - GET /api/metrics/comparison
 */

/**
 * Operation type enumeration
 * - "income": Revenue or incoming transactions
 * - "outcome": Expenses or outgoing transactions
 */
export type OperationType = 'income' | 'outcome';

/**
 * Financial transaction category enumeration
 */
export type Category =
  | 'suppliers'      // Supplier/vendor payments
  | 'sales'          // Sales revenue
  | 'operational'    // Operational expenses
  | 'administrative' // Administrative costs
  | 'others';        // Miscellaneous

/**
 * Business type enumeration
 */
export type BusinessType = 'B2B' | 'B2C';

// ============================================================================
// 1. FACETS RESPONSE - Date Range and Business Type Reference
// ============================================================================

/**
 * FacetsResponse
 *
 * Provides reference metadata for dashboard views, including:
 * - Current date range (start_date, end_date)
 * - Selected business type view (B2B or B2C or both)
 * - Available filter options
 *
 * Used by: Dashboard filters, date range selectors, view toggles
 */
export interface FacetsResponse {
  /** Start date of current range (ISO 8601 format: YYYY-MM-DD) */
  start_date: string | null;

  /** End date of current range (ISO 8601 format: YYYY-MM-DD) */
  end_date: string | null;

  /** Currently selected business type view */
  business_type_view: BusinessType | null;

  /** Available categories for filtering */
  available_categories: Category[];

  /** Available operation types for filtering */
  available_operations: OperationType[];
}

// ============================================================================
// 2. ALERTS RESPONSE - Anomalies Table
// ============================================================================

/**
 * AlertEntry
 *
 * Represents a single anomaly/alert in the financial data.
 * Used in the anomalies dashboard table to highlight unusual transactions
 * or patterns that deviate from normal business operations.
 *
 * Fields:
 * - id: Unique identifier for the alert
 * - severity: Alert importance level (low, medium, high, critical)
 * - date: Date the anomaly was detected
 * - category: Transaction category
 * - business_type: B2B or B2C
 * - message: Human-readable description of the anomaly
 * - value: Amount involved in the anomalous transaction
 * - operation_type: Whether it's income or outcome
 * - reason: Technical reason for the alert (e.g., "outlier", "trend_break", "threshold_exceeded")
 */
export interface AlertEntry {
  /** Unique identifier */
  id: string;

  /** Alert severity level */
  severity: 'low' | 'medium' | 'high' | 'critical';

  /** Date of the anomalous transaction (ISO 8601: YYYY-MM-DD) */
  date: string;

  /** Transaction category */
  category: Category;

  /** Business type (B2B or B2C) */
  business_type: BusinessType;

  /** Human-readable alert message */
  message: string;

  /** Monetary value involved */
  value: number;

  /** Type of transaction */
  operation_type: OperationType;

  /** Technical reason for the alert */
  reason: 'outlier' | 'trend_break' | 'threshold_exceeded' | 'unusual_timing';

  /** Additional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * AlertsResponse
 *
 * Container for the anomalies/alerts table response.
 * Returned by an anomaly detection endpoint (not yet in current API, but planned).
 *
 * Usage:
 * - Display alerts in a sortable, filterable table
 * - Highlight unusual transactions requiring attention
 * - Track alert history over time
 */
export interface AlertsResponse {
  /** Array of detected anomalies */
  alerts: AlertEntry[];

  /** Total count of active alerts */
  total_count: number;

  /** Date range of data analyzed */
  date_range: {
    start_date: string;
    end_date: string;
  };

  /** Timestamp when analysis was performed */
  generated_at: string;
}

// ============================================================================
// 3. TOP CATEGORIES RESPONSE - Comparative B2B vs B2C Table
// ============================================================================

/**
 * CategoryEntry
 *
 * Represents a single row in the category comparison table, showing metrics
 * for a specific category broken down by B2B and B2C.
 *
 * Fields:
 * - category: The category name
 * - b2b_income: Total income in this category for B2B
 * - b2b_outcome: Total outcome in this category for B2B
 * - b2b_net: Net balance (B2B income - B2B outcome)
 * - b2c_income: Total income in this category for B2C
 * - b2c_outcome: Total outcome in this category for B2C
 * - b2c_net: Net balance (B2C income - B2C outcome)
 * - variance_pct: Percentage difference between B2B and B2C performance
 * - trend: Performance trend indicator
 */
export interface CategoryEntry {
  /** Category name */
  category: Category;

  /** B2B income transactions total */
  b2b_income: number;

  /** B2B outcome transactions total */
  b2b_outcome: number;

  /** B2B net balance (income - outcome) */
  b2b_net: number;

  /** B2C income transactions total */
  b2c_income: number;

  /** B2C outcome transactions total */
  b2c_outcome: number;

  /** B2C net balance (income - outcome) */
  b2c_net: number;

  /** Percentage variance between B2B and B2C */
  variance_pct: number | null;

  /** Performance trend indicator (up, down, neutral) */
  trend: 'up' | 'down' | 'neutral';

  /** Count of B2B transactions */
  b2b_transaction_count: number;

  /** Count of B2C transactions */
  b2c_transaction_count: number;
}

/**
 * TopCategoriesResponse
 *
 * Container for the category comparison table response.
 * Shows side-by-side comparison of each category's performance in B2B vs B2C.
 *
 * Usage:
 * - Display comparative analysis of categories
 * - Identify which categories perform better in B2B vs B2C
 * - Track category-level trends
 * - Sort and filter by various metrics
 */
export interface TopCategoriesResponse {
  /** Array of category comparisons */
  categories: CategoryEntry[];

  /** Date range of analysis */
  date_range: {
    start_date: string;
    end_date: string;
  };

  /** Summary statistics across all categories */
  summary: {
    total_b2b_net: number;
    total_b2c_net: number;
    total_net: number;
    top_performing_category: Category;
    bottom_performing_category: Category;
  };

  /** Timestamp when data was generated */
  generated_at: string;
}

// ============================================================================
// 4. SUPPORTING TYPES - Base API Responses
// ============================================================================

/**
 * FinancialMovement
 *
 * Represents a single financial transaction record from the API.
 * This is the base response format for B2B and B2C dashboards.
 *
 * Fields match the actual backend API contract:
 * - create_date: Transaction date (ISO 8601)
 * - amount: Transaction amount
 * - operation_type: "income" or "outcome"
 * - category: Transaction category
 * - business_type: "B2B" or "B2C"
 */
export interface FinancialMovement {
  /** Date of transaction (ISO 8601 format: YYYY-MM-DD) */
  create_date: string;

  /** Transaction amount in decimal currency */
  amount: number;

  /** Type of operation: income or outcome */
  operation_type: OperationType;

  /** Category classification */
  category: Category;

  /** Business type: B2B or B2C */
  business_type: BusinessType;
}

/**
 * MetricsComparison
 *
 * Represents period-over-period comparison metrics.
 * Response format for the comparison endpoint.
 *
 * Usage:
 * - Compare current period vs previous period
 * - Calculate growth/decline percentage
 * - Show performance trends
 */
export interface MetricsComparison {
  /** Net value for current period (income - outcome) */
  current_period: number;

  /** Net value for previous period (income - outcome) */
  previous_period: number;

  /** Absolute change (current - previous) */
  delta_abs: number;

  /** Percentage change; null if previous_period is 0 */
  delta_pct: number | null;
}

// ============================================================================
// 5. FILTER TYPES - Used by Hooks and Components
// ============================================================================

/**
 * MetricsFilters
 *
 * Query filter parameters used across hooks and components.
 * All fields are optional and correspond to API query parameters.
 *
 * Usage:
 * - Pass to useB2BMetrics, useB2CMetrics hooks
 * - Define dashboard filter state
 * - Build API query strings
 */
export interface MetricsFilters {
  /** Start date for range filter (ISO 8601: YYYY-MM-DD) */
  start_date?: string;

  /** End date for range filter (ISO 8601: YYYY-MM-DD) */
  end_date?: string;

  /** Filter by specific category */
  category?: Category;

  /** Filter by operation type */
  operation_type?: OperationType;
}

/**
 * ComparisonFilters
 *
 * Filters specific to the comparison endpoint.
 * start_date and end_date are REQUIRED.
 */
export interface ComparisonFilters {
  /** Start date of current period (REQUIRED, ISO 8601: YYYY-MM-DD) */
  start_date: string;

  /** End date of current period (REQUIRED, ISO 8601: YYYY-MM-DD) */
  end_date: string;

  /** Optional: Filter to specific business type */
  business_type?: BusinessType;
}
