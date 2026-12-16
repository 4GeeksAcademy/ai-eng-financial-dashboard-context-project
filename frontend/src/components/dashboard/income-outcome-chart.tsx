import { lazy } from 'react'
import { ChartCard } from './chart-card'
import { type MonthlyDataPoint } from '@/lib/financial-types'

// Recharts is only needed once there is data to plot, so it lives in its own chunk.
const IncomeOutcomePlot = lazy(() => import('./income-outcome-plot'))

interface IncomeOutcomeChartProps {
  data: MonthlyDataPoint[]
  loading?: boolean
}

export function IncomeOutcomeChart({ data, loading }: IncomeOutcomeChartProps) {
  const hasData = data.some((d) => d.income > 0 || d.outcome > 0)

  return (
    <ChartCard
      title="Income vs. Outcome"
      description="Monthly revenue and expenditure evolution"
      loading={loading}
      isEmpty={!hasData}
    >
      <IncomeOutcomePlot data={data} />
    </ChartCard>
  )
}
