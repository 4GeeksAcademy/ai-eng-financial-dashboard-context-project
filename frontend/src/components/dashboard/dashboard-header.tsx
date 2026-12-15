import { type ReactNode } from 'react'
import { LayoutDashboard } from 'lucide-react'

interface DashboardHeaderProps {
  period?: string
  dateRange?: { min: string; max: string }
  startDate?: string
  endDate?: string
  onStartDateChange?: (value: string) => void
  onEndDateChange?: (value: string) => void
  children?: ReactNode
}

export function DashboardHeader({
  period = '—',
  dateRange,
  startDate = '',
  endDate = '',
  onStartDateChange,
  onEndDateChange,
  children,
}: DashboardHeaderProps) {
  return (
    <header className="flex flex-col gap-4">
      {/* Top row: title + period badge */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <LayoutDashboard size={18} />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-foreground tracking-tight">Financial Overview</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Executive metrics dashboard</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            {period}
          </span>
          {children}
        </div>
      </div>

      {/* Date filter row */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="start-date" className="text-xs font-medium text-muted-foreground">
            Start date
          </label>
          <input
            id="start-date"
            type="date"
            value={startDate}
            onChange={(e) => onStartDateChange?.(e.target.value)}
            className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground shadow-sm focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="end-date" className="text-xs font-medium text-muted-foreground">
            End date
          </label>
          <input
            id="end-date"
            type="date"
            value={endDate}
            onChange={(e) => onEndDateChange?.(e.target.value)}
            className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground shadow-sm focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        {dateRange && (
          <p className="text-xs text-muted-foreground sm:pb-0.5">
            Available range: {dateRange.min} — {dateRange.max}
          </p>
        )}
      </div>
    </header>
  )
}
