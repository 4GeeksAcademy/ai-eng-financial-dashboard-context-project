import { type MonthlyDataPoint } from '@/lib/financial-types'
import { IncomeOutcomeChart } from './income-outcome-chart'
import { ProfitPercentChart } from './profit-percent-chart'

interface DashboardChartsProps {
  data: MonthlyDataPoint[]
  loading: boolean
}

// Entry point of the lazily loaded chart chunk. Recharts is only imported
// from here, so it stays out of the main bundle (App.tsx loads this with
// React.lazy).
export function DashboardCharts({ data, loading }: DashboardChartsProps) {
  return (
    <>
      <IncomeOutcomeChart data={data} loading={loading} />
      <ProfitPercentChart data={data} loading={loading} />
    </>
  )
}
