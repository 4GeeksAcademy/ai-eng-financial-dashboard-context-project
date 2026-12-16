/** Visual configuration shared by every Recharts line chart in the dashboard. */

export const CHART_HEIGHT = 280

export const CHART_MARGIN = { top: 4, right: 8, left: 0, bottom: 0 }

export const GRID_PROPS = {
  strokeDasharray: '3 3',
  stroke: 'var(--color-border)',
  strokeOpacity: 0.6,
} as const

export const X_AXIS_PROPS = {
  dataKey: 'month',
  tick: { fontSize: 12, fill: 'var(--color-muted-foreground)' },
  axisLine: false,
  tickLine: false,
} as const

export const Y_AXIS_PROPS = {
  tick: { fontSize: 11, fill: 'var(--color-muted-foreground)' },
  axisLine: false,
  tickLine: false,
} as const

export function lineProps(color: string) {
  return {
    type: 'monotone',
    stroke: color,
    strokeWidth: 2,
    dot: { r: 3, fill: color, strokeWidth: 0 },
    activeDot: { r: 5, strokeWidth: 0 },
    // The draw-in animation re-renders the chart on every frame for ~1.5s and
    // blocks the main thread on mid-range phones; the data is shown at once.
    isAnimationActive: false,
  } as const
}
