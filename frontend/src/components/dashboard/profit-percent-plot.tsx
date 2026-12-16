import { ChartTooltip } from './chart-tooltip'
import { CHART_HEIGHT, CHART_MARGIN, GRID_PROPS, X_AXIS_PROPS, Y_AXIS_PROPS, lineProps } from './chart-config'
import { type MonthlyDataPoint } from '@/lib/financial-types'
import { formatPercent } from '@/lib/financial-utils'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts'

interface ProfitPercentPlotProps {
  data: MonthlyDataPoint[]
}

export default function ProfitPercentPlot({ data }: ProfitPercentPlotProps) {
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <LineChart data={data} margin={CHART_MARGIN}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis {...X_AXIS_PROPS} />
        <YAxis
          {...Y_AXIS_PROPS}
          tickFormatter={(v) => `${v.toFixed(0)}%`}
          width={40}
          domain={['auto', 'auto']}
        />
        <ReferenceLine y={0} stroke="var(--color-border)" strokeDasharray="4 4" />
        <Tooltip content={<ChartTooltip formatValue={formatPercent} formatName={() => 'Profit margin'} />} />
        <Line dataKey="profitPercent" name="profitPercent" {...lineProps('var(--chart-profit)')} />
      </LineChart>
    </ResponsiveContainer>
  )
}
