import { useCallback, useEffect, useState } from "react";
import { AlertsTable } from "@/components/dashboard/alerts-table";
import { B2bB2cView } from "@/components/dashboard/b2b-b2c-view";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { KPIRow } from "@/components/dashboard/kpi-row";
import { IncomeOutcomeChart } from "@/components/dashboard/income-outcome-chart";
import { ProfitPercentChart } from "@/components/dashboard/profit-percent-chart";
import {
  type FinancialMovement,
  type KPIMetrics,
  type MetricsAlert,
  type MetricsFacets,
  type MonthlyDataPoint,
} from "@/lib/financial-types";
import { computeKPIs, computeMonthlyData } from "@/lib/financial-utils";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

async function fetchFacets(): Promise<MetricsFacets> {
  const response = await fetch(`${API_BASE_URL}/api/metrics/facets`);
  if (!response.ok) {
    throw new Error(`Failed to fetch facets: ${response.status}`);
  }
  return response.json();
}

async function fetchFinancialData(
  startDate?: string,
  endDate?: string,
): Promise<FinancialMovement[]> {
  const params = new URLSearchParams();
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  const queryString = params.toString();
  const url = `${API_BASE_URL}/api/metrics${queryString ? `?${queryString}` : ""}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch financial data: ${response.status}`);
  }
  return response.json();
}

async function fetchAlerts(
  threshold: number,
  startDate?: string,
  endDate?: string,
): Promise<MetricsAlert[]> {
  const params = new URLSearchParams();
  params.set("threshold", String(threshold));
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  const response = await fetch(`${API_BASE_URL}/api/metrics/alerts?${params}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch alerts: ${response.status}`);
  }
  return response.json();
}

function buildPeriodLabel(
  startDate: string,
  endDate: string,
  facets: MetricsFacets | null,
): string {
  if (startDate && endDate) {
    return `${startDate} — ${endDate}`;
  }
  if (startDate) {
    return `From ${startDate}`;
  }
  if (endDate) {
    return `Until ${endDate}`;
  }
  // No filter active — show full range from facets
  if (facets) {
    return `${facets.min_date} — ${facets.max_date}`;
  }
  return "Loading...";
}

type View = 'dashboard' | 'b2b-b2c'

function App() {
  const [view, setView] = useState<View>('dashboard')
  const [metrics, setMetrics] = useState<KPIMetrics | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyDataPoint[]>([]);
  const [facets, setFacets] = useState<MetricsFacets | null>(null);
  const [alerts, setAlerts] = useState<MetricsAlert[]>([]);
  const [alertsThreshold, setAlertsThreshold] = useState(0.3);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Load facets on mount to get the available date range
  useEffect(() => {
    fetchFacets()
      .then((data) => setFacets(data))
      .catch(() => {
        // Non-critical — the dashboard still works without facets
      });
  }, []);

  // Fetch financial data whenever dates change
  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);

    fetchFinancialData(
      startDate || undefined,
      endDate || undefined,
    )
      .then((movements) => {
        setMetrics(computeKPIs(movements));
        setMonthlyData(computeMonthlyData(movements));
      })
      .catch(() => {
        setError(
          "No se pudo cargar la informacion financiera. Revisa la API de backend.",
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [startDate, endDate]);

  // Fetch alerts whenever dates or threshold change
  const loadAlerts = useCallback(() => {
    setAlertsLoading(true);
    fetchAlerts(
      alertsThreshold,
      startDate || undefined,
      endDate || undefined,
    )
      .then((data) => setAlerts(data))
      .catch(() => {
        // Non-critical — silently fail, alerts table will show empty
        setAlerts([]);
      })
      .finally(() => {
        setAlertsLoading(false);
      });
  }, [alertsThreshold, startDate, endDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const period = buildPeriodLabel(startDate, endDate, facets);
  const dateRange = facets
    ? { min: facets.min_date, max: facets.max_date }
    : undefined;

  return (
    <main className="dark min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8">
          <DashboardHeader
            period={period}
            dateRange={dateRange}
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
          >
            {/* Navigation tabs */}
            <div className="flex items-center gap-1 rounded-lg border border-border bg-secondary p-0.5">
              <button
                type="button"
                onClick={() => setView('dashboard')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  view === 'dashboard'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => setView('b2b-b2c')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  view === 'b2b-b2c'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                B2B vs B2C
              </button>
            </div>
          </DashboardHeader>

          {error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive-foreground">
              {error}
            </div>
          ) : null}

          {view === 'dashboard' ? (
            <>
              <section aria-label="Key performance indicators">
                <KPIRow metrics={metrics} loading={loading} />
              </section>

              <section
                aria-label="Financial charts"
                className="grid grid-cols-1 gap-4 xl:grid-cols-2"
              >
                <IncomeOutcomeChart data={monthlyData} loading={loading} />
                <ProfitPercentChart data={monthlyData} loading={loading} />
              </section>

              <section aria-label="Anomaly alerts">
                <AlertsTable
                  alerts={alerts}
                  threshold={alertsThreshold}
                  onThresholdChange={setAlertsThreshold}
                  loading={alertsLoading}
                />
              </section>
            </>
          ) : (
            <section aria-label="B2B vs B2C comparison">
              <B2bB2cView
                globalStartDate={startDate}
                globalEndDate={endDate}
              />
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

export default App;
