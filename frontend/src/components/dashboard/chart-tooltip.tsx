interface TooltipEntry {
  name: string
  value: number
  color: string
}

interface ChartTooltipProps {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string
  formatValue: (value: number) => string
  formatName?: (name: string) => string
}

/** Tooltip shared by the dashboard charts: one row per plotted series. */
export function ChartTooltip({
  active,
  payload,
  label,
  formatValue,
  formatName = (name) => name,
}: ChartTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3 shadow-lg text-sm">
      <p className="font-semibold text-foreground mb-2">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 py-0.5">
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-muted-foreground">{formatName(entry.name)}:</span>
          <span className="font-medium text-foreground ml-auto pl-4">{formatValue(entry.value)}</span>
        </div>
      ))}
    </div>
  )
}
