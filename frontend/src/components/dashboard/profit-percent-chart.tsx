import { lazy } from 'react'
import { ChartCard } from './chart-card'
import { type MonthlyDataPoint } from '@/lib/financial-types'

// Recharts is only needed once there is data to plot, so it lives in its own chunk.
const ProfitPercentPlot = lazy(() => import('./profit-percent-plot'))

interface ProfitPercentChartProps {
  data: MonthlyDataPoint[]
  loading?: boolean
}

export function ProfitPercentChart({ data, loading }: ProfitPercentChartProps) {
  const hasData = data.some((d) => d.profitPercent !== 0)

  return (
    <ChartCard
      title="Profit Margin %"
      description="Monthly profit as a percentage of total income"
      loading={loading}
      isEmpty={!hasData}
    >
      <ProfitPercentPlot data={data} />
    </ChartCard>
  )
}
