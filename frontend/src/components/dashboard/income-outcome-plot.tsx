import { ChartTooltip } from './chart-tooltip'
import { CHART_HEIGHT, CHART_MARGIN, GRID_PROPS, X_AXIS_PROPS, Y_AXIS_PROPS, lineProps } from './chart-config'
import { type MonthlyDataPoint } from '@/lib/financial-types'
import { formatCurrency } from '@/lib/financial-utils'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

interface IncomeOutcomePlotProps {
  data: MonthlyDataPoint[]
}

const capitalize = (name: string) => name.charAt(0).toUpperCase() + name.slice(1)

export default function IncomeOutcomePlot({ data }: IncomeOutcomePlotProps) {
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <LineChart data={data} margin={CHART_MARGIN}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis {...X_AXIS_PROPS} />
        <YAxis
          {...Y_AXIS_PROPS}
          tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
          width={48}
        />
        <Tooltip content={<ChartTooltip formatValue={formatCurrency} formatName={capitalize} />} />
        <Legend
          formatter={(value) => (
            <span className="text-xs text-muted-foreground capitalize">{value}</span>
          )}
        />
        <Line dataKey="income" name="income" {...lineProps('var(--chart-income)')} />
        <Line dataKey="outcome" name="outcome" {...lineProps('var(--chart-outcome)')} />
      </LineChart>
    </ResponsiveContainer>
  )
}
