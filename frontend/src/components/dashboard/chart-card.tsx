import { Suspense, type ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useInView } from '@/hooks/use-in-view'

interface ChartCardProps {
  title: string
  description: string
  loading?: boolean
  isEmpty?: boolean
  children: ReactNode
}

/**
 * Shared shell for dashboard charts: card, heading, loading skeleton and empty
 * state. The heading is static, so it renders from the first paint, and the
 * plot area always measures 280px: switching between skeleton, empty state and
 * chart never moves the layout.
 */
export function ChartCard({ title, description, loading, isEmpty, children }: ChartCardProps) {
  // Charts are the most expensive thing on the page to render. On narrow
  // screens they sit below the KPI cards, so they are only mounted (and their
  // chunk only downloaded) when the card is about to scroll into view.
  const [cardRef, inView] = useInView<HTMLDivElement>('100px')
  const plotSkeleton = <Skeleton className="h-[280px] w-full rounded-lg" />

  return (
    <Card ref={cardRef} className="border-border/60">
      <CardHeader className="pb-4">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          plotSkeleton
        ) : isEmpty ? (
          <div className="flex h-[280px] items-center justify-center text-muted-foreground text-sm">
            No data available to display
          </div>
        ) : (
          <Suspense fallback={plotSkeleton}>{inView ? children : plotSkeleton}</Suspense>
        )}
      </CardContent>
    </Card>
  )
}
