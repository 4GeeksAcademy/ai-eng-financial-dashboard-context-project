import {
  Activity,
  lazy,
  startTransition,
  Suspense,
  useEffect,
  useState,
  type KeyboardEvent,
} from "react";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DateRangeFilter } from "@/components/dashboard/date-range-filter";
import { OutcomeAlerts } from "@/components/dashboard/outcome-alerts";
import { KPIRow } from "@/components/dashboard/kpi-row";
import {
  type FinancialMovement,
  type DateRange,
  type KPIMetrics,
  type MetricsAlert,
  type MetricsFacets,
  type MonthlyDataPoint,
} from "@/lib/financial-types";
import { computeKPIs, computeMonthlyData } from "@/lib/financial-utils";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";
const BusinessComparison = lazy(() =>
  import("@/components/dashboard/business-comparison").then((module) => ({
    default: module.BusinessComparison,
  })),
);
const IncomeOutcomeChart = lazy(() =>
  import("@/components/dashboard/income-outcome-chart").then((module) => ({
    default: module.IncomeOutcomeChart,
  })),
);
const ProfitPercentChart = lazy(() =>
  import("@/components/dashboard/profit-percent-chart").then((module) => ({
    default: module.ProfitPercentChart,
  })),
);

async function fetchFinancialData(
  range: DateRange,
  signal: AbortSignal,
): Promise<FinancialMovement[]> {
  const params = new URLSearchParams();
  if (range.startDate) params.set("start_date", range.startDate);
  if (range.endDate) params.set("end_date", range.endDate);
  const query = params.size > 0 ? `?${params.toString()}` : "";
  const response = await fetch(`${API_BASE_URL}/api/metrics${query}`, { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch financial data: ${response.status}`);
  }
  return response.json();
}

async function fetchMetricsFacets(signal: AbortSignal): Promise<MetricsFacets> {
  const response = await fetch(`${API_BASE_URL}/api/metrics/facets`, { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch date range: ${response.status}`);
  }
  return response.json();
}

async function fetchOutcomeAlerts(
  range: DateRange,
  threshold: number,
  signal: AbortSignal,
): Promise<MetricsAlert[]> {
  const params = new URLSearchParams({
    threshold: String(threshold),
    group_by: "month",
  });
  if (range.startDate) params.set("start_date", range.startDate);
  if (range.endDate) params.set("end_date", range.endDate);
  const response = await fetch(`${API_BASE_URL}/api/metrics/alerts?${params}`, {
    signal,
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch alerts: ${response.status}`);
  }
  return response.json();
}

function App() {
  const [activeView, setActiveView] = useState<"dashboard" | "comparison">("dashboard");
  const [comparisonVisited, setComparisonVisited] = useState(false);
  const [metrics, setMetrics] = useState<KPIMetrics | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyDataPoint[]>([]);
  const [dateRange, setDateRange] = useState<DateRange>({});
  const [facets, setFacets] = useState<MetricsFacets | null>(null);
  const [facetsLoading, setFacetsLoading] = useState(true);
  const [facetsError, setFacetsError] = useState<string | null>(null);
  const [thresholdInput, setThresholdInput] = useState("0.3");
  const [alerts, setAlerts] = useState<MetricsAlert[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [alertsError, setAlertsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const startDate = dateRange.startDate;
  const endDate = dateRange.endDate;

  function changeView(view: "dashboard" | "comparison") {
    if (view === "comparison") setComparisonVisited(true);
    startTransition(() => setActiveView(view));
  }

  useEffect(() => {
    const controller = new AbortController();
    fetchMetricsFacets(controller.signal)
      .then(setFacets)
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setFacetsError("Could not load the available date range.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setFacetsLoading(false);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (
      startDate &&
      endDate &&
      startDate > endDate
    ) return;

    const controller = new AbortController();

    fetchFinancialData({ startDate, endDate }, controller.signal)
      .then((movements) => {
        setMetrics(computeKPIs(movements));
        setMonthlyData(computeMonthlyData(movements));
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setError(
          "No se pudo cargar la informacion financiera. Revisa la API de backend.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [startDate, endDate]);

  useEffect(() => {
    const threshold = Number(thresholdInput);
    if (
      startDate &&
      endDate &&
      startDate > endDate
    ) return;
    if (
      thresholdInput === "" ||
      threshold < 0.01 ||
      threshold > 1
    ) return;

    const controller = new AbortController();
    fetchOutcomeAlerts({ startDate, endDate }, threshold, controller.signal)
      .then(setAlerts)
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setAlertsError("Could not load outcome alerts.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setAlertsLoading(false);
      });

    return () => controller.abort();
  }, [startDate, endDate, thresholdInput]);

  const periodStart = dateRange.startDate ?? facets?.min_date;
  const periodEnd = dateRange.endDate ?? facets?.max_date;
  const dateRangeInvalid = Boolean(
    startDate &&
      endDate &&
      startDate > endDate,
  );
  const period = periodStart && periodEnd
    ? `${periodStart} - ${periodEnd}`
    : "All available dates";
  const parsedThreshold = Number(thresholdInput);
  const thresholdInvalid =
    thresholdInput === "" || parsedThreshold < 0.01 || parsedThreshold > 1;

  function handleViewTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const tabs = Array.from(
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
        '[role="tab"]',
      ) ?? [],
    );
    if (tabs.length === 0) return;
    const currentIndex = tabs.indexOf(event.currentTarget);
    let nextIndex: number;

    switch (event.key) {
      case "ArrowRight":
        nextIndex = (currentIndex + 1) % tabs.length;
        break;
      case "ArrowLeft":
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    nextTab.focus();
    changeView(nextTab.dataset.view === "comparison" ? "comparison" : "dashboard");
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:p-3 focus:text-foreground"
      >
        Skip to main content
      </a>
      <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8">
          <DashboardHeader period={period} />

          <DateRangeFilter
            range={dateRange}
            facets={facets}
            facetsLoading={facetsLoading}
            facetsError={facetsError}
            onChange={(range) => {
              setDateRange(range);
              setLoading(true);
              setError(null);
              setAlertsLoading(true);
              setAlertsError(null);
            }}
          />

          <nav
            role="tablist"
            aria-label="Dashboard views"
            className="flex gap-2 border-b border-border"
          >
            <button
              type="button"
              role="tab"
              id="dashboard-tab"
              data-view="dashboard"
              aria-controls="view-panel"
              aria-selected={activeView === "dashboard"}
              tabIndex={activeView === "dashboard" ? 0 : -1}
              onKeyDown={handleViewTabKeyDown}
              onClick={() => changeView("dashboard")}
              className={`border-b-2 px-3 py-2 text-sm font-medium ${activeView === "dashboard" ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}
            >
              Overview
            </button>
            <button
              type="button"
              role="tab"
              id="comparison-tab"
              data-view="comparison"
              aria-controls="view-panel"
              aria-selected={activeView === "comparison"}
              tabIndex={activeView === "comparison" ? 0 : -1}
              onKeyDown={handleViewTabKeyDown}
              onClick={() => changeView("comparison")}
              className={`border-b-2 px-3 py-2 text-sm font-medium ${activeView === "comparison" ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}
            >
              B2B vs B2C
            </button>
          </nav>

          <section
            id="view-panel"
            role="tabpanel"
            aria-labelledby={`${activeView}-tab`}
            tabIndex={0}
          >
          <Activity mode={activeView === "dashboard" ? "visible" : "hidden"}>
            <>
              {error ? (
                <div lang="es" role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive-foreground">
                  {error}
                </div>
              ) : null}

              <section aria-label="Key performance indicators">
                <KPIRow
                  metrics={dateRangeInvalid ? null : metrics}
                  loading={loading && !dateRangeInvalid}
                />
              </section>

              <Suspense fallback={<p role="status" className="sr-only">Loading financial charts</p>}>
                <section
                  aria-label="Financial charts"
                  className="grid grid-cols-1 gap-4 xl:grid-cols-2"
                >
                  <IncomeOutcomeChart
                    data={dateRangeInvalid ? [] : monthlyData}
                    loading={loading && !dateRangeInvalid}
                  />
                  <ProfitPercentChart
                    data={dateRangeInvalid ? [] : monthlyData}
                    loading={loading && !dateRangeInvalid}
                  />
                </section>
              </Suspense>

              <OutcomeAlerts
                threshold={thresholdInput}
                alerts={alerts}
                loading={alertsLoading && !dateRangeInvalid && !thresholdInvalid}
                error={dateRangeInvalid || thresholdInvalid ? null : alertsError}
                rangeInvalid={dateRangeInvalid}
                onThresholdChange={(value) => {
                  setThresholdInput(value);
                  setAlertsLoading(true);
                  setAlertsError(null);
                }}
              />
            </>
          </Activity>
          {comparisonVisited ? (
            <Activity mode={activeView === "comparison" ? "visible" : "hidden"}>
              <Suspense fallback={<p role="status" className="py-8 text-center text-sm text-muted-foreground">Loading comparison...</p>}>
                <BusinessComparison
                  range={dateRange}
                  facets={facets}
                  facetsLoading={facetsLoading}
                  facetsError={facetsError}
                  rangeInvalid={dateRangeInvalid}
                />
              </Suspense>
            </Activity>
          ) : null}
          </section>
        </div>
      </div>
      </main>
    </>
  );
}

export default App;
