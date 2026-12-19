import { useCallback, useEffect, useState } from "react"
import { useDashboardRequest } from '@/lib/use-dashboard-request'
import { RequestError } from './request-error'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { type TopCategoryItem } from '@/lib/financial-types'
import { formatCurrency } from '@/lib/financial-utils'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ""

/* ────────────── helpers ────────────── */

async function fetchTopCategories(
  signal: AbortSignal,
  businessType: 'B2B' | 'B2C',
  startDate?: string,
  endDate?: string,
): Promise<TopCategoryItem[]> {
  const params = new URLSearchParams({
    operation_type: 'income',
    limit: '5',
    business_type: businessType,
  })
  if (startDate) params.set('start_date', startDate)
  if (endDate) params.set('end_date', endDate)

  const res = await fetch(`${API_BASE_URL}/api/metrics/categories/top?${params}`, { signal })
  if (!res.ok) throw new Error(`Failed to fetch top categories: ${res.status}`)
  return res.json()
}

/** Fetch monthly income summary for a business type and compute the grand total. */
async function fetchBusinessTotalIncome(
  signal: AbortSignal,
  businessType: 'B2B' | 'B2C',
  startDate?: string,
  endDate?: string,
): Promise<number> {
  const params = new URLSearchParams({
    group_by: 'month',
    operation_type: 'income',
    business_type: businessType,
  })
  if (startDate) params.set('start_date', startDate)
  if (endDate) params.set('end_date', endDate)

  const res = await fetch(`${API_BASE_URL}/api/metrics/summary?${params}`, { signal })
  if (!res.ok) throw new Error(`Failed to fetch summary: ${res.status}`)

  const data: { income: number }[] = await res.json()
  return data.reduce((sum, item) => sum + item.income, 0)
}

/* ────────────── sub-components ────────────── */

interface CategoryTableProps {
  title: string
  items: TopCategoryItem[]
  totalIncome: number
  loading: boolean
}

function CategoryTable({ title, items, totalIncome, loading }: CategoryTableProps) {
  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <CardDescription>Top 5 income categories</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-full rounded-md" />
            <Skeleton className="h-6 w-full rounded-md" />
            <Skeleton className="h-6 w-full rounded-md" />
            <Skeleton className="h-6 w-full rounded-md" />
            <Skeleton className="h-6 w-full rounded-md" />
          </div>
        ) : items.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No income data available for this period.
          </p>
        ) : (
          <table aria-label={title} className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left font-medium text-muted-foreground pb-2 pr-4">Category</th>
                <th className="text-right font-medium text-muted-foreground pb-2 pr-4">Total</th>
                <th className="text-right font-medium text-muted-foreground pb-2">% of group</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const pct = totalIncome > 0 ? (item.total_amount / totalIncome) * 100 : 0
                return (
                  <tr key={item.category} className="border-b border-border/50 last:border-b-0">
                    <td className="py-2.5 pr-4 font-medium text-foreground capitalize">{item.category}</td>
                    <td className="py-2.5 pr-4 text-right text-foreground">{formatCurrency(item.total_amount)}</td>
                    <td className="py-2.5 text-right text-muted-foreground">{pct.toFixed(1)}%</td>
                  </tr>
                )
              })}
              {/* Total row */}
              <tr className="border-t border-border">
                <td className="py-2.5 pr-4 font-semibold text-foreground">Total</td>
                <td className="py-2.5 pr-4 text-right font-semibold text-foreground">
                  {formatCurrency(totalIncome)}
                </td>
                <td className="py-2.5 text-right font-semibold text-foreground">100%</td>
              </tr>
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  )
}

interface TooltipPayload {
  name: string
  value: number
  color: string
}

interface ChartTooltipProps {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
}

function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3 shadow-lg text-sm">
      <p className="font-semibold text-foreground mb-2">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 py-0.5">
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-medium text-foreground ml-auto pl-4">{formatCurrency(entry.value)}</span>
        </div>
      ))}
    </div>
  )
}

/* ────────────── main view ────────────── */

interface B2bB2cViewProps {
  /** Optional date range inherited from the parent dashboard */
  globalStartDate?: string
  globalEndDate?: string
}

export function B2bB2cView({ globalStartDate, globalEndDate }: B2bB2cViewProps) {
  const [startDate, setStartDate] = useState(globalStartDate ?? "")
  const [endDate, setEndDate] = useState(globalEndDate ?? "")


  // Sync with global dates when they change (but allow local override)
  useEffect(() => {
    if (globalStartDate !== undefined) setStartDate(globalStartDate)
  }, [globalStartDate])

  useEffect(() => {
    if (globalEndDate !== undefined) setEndDate(globalEndDate)
  }, [globalEndDate])

  const loadData = useCallback(async (signal: AbortSignal) => {
    const [b2bCategories, b2cCategories, b2bTotal, b2cTotal] = await Promise.all([
      fetchTopCategories(signal, 'B2B', startDate, endDate),
      fetchTopCategories(signal, 'B2C', startDate, endDate),
      fetchBusinessTotalIncome(signal, 'B2B', startDate, endDate),
      fetchBusinessTotalIncome(signal, 'B2C', startDate, endDate),
    ])
    return { b2bCategories, b2cCategories, b2bTotal, b2cTotal }
  }, [startDate, endDate])
  const { data, loading, failed, retry } = useDashboardRequest(loadData)
  const { b2bCategories = [], b2cCategories = [], b2bTotal = 0, b2cTotal = 0 } = data ?? {}

  const chartData = [
    { name: 'B2B', income: b2bTotal },
    { name: 'B2C', income: b2cTotal },
  ]

  return (
    <div className="flex flex-col gap-6">
      {/* Date filters */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="b2b-start-date" className="text-xs font-medium text-muted-foreground">
            Start date
          </label>
          <input
            id="b2b-start-date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground shadow-sm focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="b2b-end-date" className="text-xs font-medium text-muted-foreground">
            End date
          </label>
          <input
            id="b2b-end-date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground shadow-sm focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
      </div>

      {failed ? (
        <RequestError message="Could not load the B2B vs B2C comparison." onRetry={retry} />
      ) : (
      <>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <CategoryTable
          title="B2B Income Categories"
          items={b2bCategories}
          totalIncome={b2bTotal}
          loading={loading}
        />
        <CategoryTable
          title="B2C Income Categories"
          items={b2cCategories}
          totalIncome={b2cTotal}
          loading={loading}
        />
      </div>

      {/* Comparison bar chart */}
      <Card className="border-border/60">
        <CardHeader className="pb-4">
          <CardTitle id="comparison-title" className="text-base font-semibold">B2B vs B2C — Total Income</CardTitle>
          <CardDescription id="comparison-description">Comparison of total revenue by business line</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-[260px] w-full rounded-lg" />
          ) : b2bTotal === 0 && b2cTotal === 0 ? (
            <div className="flex h-[260px] items-center justify-center text-muted-foreground text-sm">
              No data available for the selected period.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                aria-labelledby="comparison-title"
                aria-describedby="comparison-description"
                data={chartData}
                margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.6} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 13, fill: 'var(--color-muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                  width={48}
                />
                <Tooltip content={<ChartTooltip />} />
                <Legend
                  formatter={(value) => (
                    <span className="text-xs text-muted-foreground">{value}</span>
                  )}
                />
                <Bar
                  dataKey="income"
                  name="Total Income"
                  fill="var(--chart-income)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={80}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
      </>
      )}
    </div>
  )
}
