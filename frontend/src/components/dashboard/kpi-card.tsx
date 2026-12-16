import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { type LucideIcon } from 'lucide-react'

interface KPICardProps {
  label: string
  value: string
  helperText: string
  icon: LucideIcon
  variant: 'income' | 'outcome' | 'profit' | 'profitPercent'
  loading?: boolean
}

const variantStyles: Record<KPICardProps['variant'], { badge: string; icon: string }> = {
  income: {
    badge: 'bg-[var(--income-badge)] text-[var(--income-badge-fg)]',
    icon: 'text-[var(--income-badge-fg)]',
  },
  outcome: {
    badge: 'bg-[var(--outcome-badge)] text-[var(--outcome-badge-fg)]',
    icon: 'text-[var(--outcome-badge-fg)]',
  },
  profit: {
    badge: 'bg-[var(--profit-badge)] text-[var(--profit-badge-fg)]',
    icon: 'text-[var(--profit-badge-fg)]',
  },
  profitPercent: {
    badge: 'bg-[var(--profit-badge)] text-[var(--profit-badge-fg)]',
    icon: 'text-[var(--profit-badge-fg)]',
  },
}

export function KPICard({ label, value, helperText, icon: Icon, variant, loading }: KPICardProps) {
  const styles = variantStyles[variant]

  return (
    <Card className="border-border/60 hover:border-border transition-colors">
      <CardContent className="p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground tracking-wide uppercase text-pretty">
            {label}
          </span>
          <span className={cn('p-1.5 rounded-lg', styles.badge)}>
            <Icon size={16} className={styles.icon} />
          </span>
        </div>
        {loading ? (
          // Same height as the value line (text-3xl → 2.25rem), so nothing moves when data arrives.
          <Skeleton className="h-9 w-36" />
        ) : (
          <p className="text-3xl font-semibold tracking-tight text-foreground">{value}</p>
        )}
        <p className="text-xs text-muted-foreground leading-relaxed">{helperText}</p>
      </CardContent>
    </Card>
  )
}
