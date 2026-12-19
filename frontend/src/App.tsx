import { useCallback, useEffect, useState } from "react";
import { AlertsTable } from "@/components/dashboard/alerts-table";
import { useDashboardRequest } from "@/lib/use-dashboard-request";
import { RequestError } from "@/components/dashboard/request-error";
import { B2bB2cView } from "@/components/dashboard/b2b-b2c-view";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { KPIRow } from "@/components/dashboard/kpi-row";
import { IncomeOutcomeChart } from "@/components/dashboard/income-outcome-chart";
import { ProfitPercentChart } from "@/components/dashboard/profit-percent-chart";
import {
  type FinancialMovement,
  type MetricsAlert,
  type MetricsFacets,
} from "@/lib/financial-types";
import { computeKPIs, computeMonthlyData, formatCurrency, formatPercent } from "@/lib/financial-utils";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

async function fetchFacets(): Promise<MetricsFacets> {
  const response = await fetch(`${API_BASE_URL}/api/metrics/facets`);
  if (!response.ok) {
    throw new Error(`Failed to fetch facets: ${response.status}`);
  }
  return response.json();
}

async function fetchFinancialData(
  signal: AbortSignal,
  startDate?: string,
  endDate?: string,
): Promise<FinancialMovement[]> {
  const params = new URLSearchParams();
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  const queryString = params.toString();
  const url = `${API_BASE_URL}/api/metrics${queryString ? `?${queryString}` : ""}`;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch financial data: ${response.status}`);
  }
  return response.json();
}

async function fetchAlerts(
  signal: AbortSignal,
  threshold: number,
  startDate?: string,
  endDate?: string,
): Promise<MetricsAlert[]> {
  const params = new URLSearchParams();
  params.set("threshold", String(threshold));
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);

  const response = await fetch(`${API_BASE_URL}/api/metrics/alerts?${params}`, { signal });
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
  const [facets, setFacets] = useState<MetricsFacets | null>(null);
  const [alertsThreshold, setAlertsThreshold] = useState(0.3);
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
  const loadData = useCallback(async (signal: AbortSignal) => {
    const movements = await fetchFinancialData(signal, startDate, endDate);
    return { metrics: computeKPIs(movements), monthlyData: computeMonthlyData(movements) };
  }, [startDate, endDate]);
  const financial = useDashboardRequest(loadData);

  // Fetch alerts whenever dates or threshold change
  const loadAlerts = useCallback(
    (signal: AbortSignal) => fetchAlerts(signal, alertsThreshold, startDate, endDate),
    [alertsThreshold, startDate, endDate],
  );
  const alerts = useDashboardRequest(loadAlerts);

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
                aria-pressed={view === 'dashboard'}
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
                aria-pressed={view === 'b2b-b2c'}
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

          {view === 'dashboard' ? (
            <>
              {financial.failed ? (
                <RequestError message="Could not load financial metrics." onRetry={financial.retry} />
              ) : (
                <>
                  <section aria-label="Key performance indicators">
                    <KPIRow metrics={financial.data?.metrics ?? null} loading={financial.loading} />
                  </section>
                  <section aria-label="Financial charts" className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    <IncomeOutcomeChart data={financial.data?.monthlyData ?? []} loading={financial.loading} />
                    <ProfitPercentChart data={financial.data?.monthlyData ?? []} loading={financial.loading} />
                    {financial.data && financial.data.monthlyData.length > 0 ? (
                      <details className="min-w-0 xl:col-span-2">
                        <summary className="cursor-pointer py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2">
                          Monthly chart data
                        </summary>
                        <div className="overflow-x-auto">
                          <table aria-label="Monthly chart data" className="w-full text-right text-sm tabular-nums">
                            <thead>
                              <tr className="border-b text-muted-foreground">
                                <th scope="col" className="py-2 text-left">Month</th>
                                <th scope="col">Income</th>
                                <th scope="col">Outcome</th>
                                <th scope="col">Profit margin</th>
                              </tr>
                            </thead>
                            <tbody>
                              {financial.data.monthlyData.map((row) => (
                                <tr key={row.month} className="border-b">
                                  <th scope="row" className="py-2 text-left font-medium">{row.month}</th>
                                  <td className="pl-2">{formatCurrency(row.income)}</td>
                                  <td className="pl-2">{formatCurrency(row.outcome)}</td>
                                  <td className="pl-2">{formatPercent(row.profitPercent)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    ) : null}
                  </section>
                </>
              )}

              <section aria-label="Anomaly alerts">
                <AlertsTable
                  alerts={alerts.data ?? []}
                  failed={alerts.failed}
                  onRetry={alerts.retry}
                  threshold={alertsThreshold}
                  onThresholdChange={setAlertsThreshold}
                  loading={alerts.loading}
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
