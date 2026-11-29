import { LayoutDashboard } from 'lucide-react'

interface DashboardHeaderProps {
  period?: string
}

export function DashboardHeader({ period = '2024 — Full Year' }: DashboardHeaderProps) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <LayoutDashboard size={18} />
        </span>
        <div>
          <p className="text-[10px] font-semibold uppercase text-primary">Finance / Analytics</p>
          <h1 className="font-serif text-2xl font-semibold text-foreground">Financial Overview</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Executive metrics dashboard</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          {period}
        </span>
      </div>
    </header>
  )
}
