import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { type MetricsAlert } from '@/lib/financial-types'
import { AlertTriangle } from 'lucide-react'
import { RequestError } from './request-error'

interface AlertsTableProps {
  alerts: MetricsAlert[]
  threshold: number
  onThresholdChange: (value: number) => void
  loading?: boolean
  failed: boolean
  onRetry: () => void
}

function formatRatio(value: number): string {
  return `${(value * 100).toFixed(1)}%`
}

export function AlertsTable({ alerts, threshold, onThresholdChange, loading, failed, onRetry }: AlertsTableProps) {
  return (
    <Card className="border-border/60">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <AlertTriangle size={18} className="text-destructive" />
              Anomaly Alerts
            </CardTitle>
            <CardDescription>
              Periods where outcome exceeded the baseline by the selected threshold
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="threshold" className="text-xs font-medium text-muted-foreground whitespace-nowrap">
              Threshold:
            </label>
            <input
              id="threshold"
              type="number"
              min={0.01}
              max={1.0}
              step={0.05}
              value={threshold}
              onChange={(e) => {
                const v = parseFloat(e.target.value)
                if (!isNaN(v) && v >= 0.01 && v <= 1.0) {
                  onThresholdChange(v)
                }
              }}
              className="h-8 w-20 rounded-md border border-border bg-card px-2 text-sm text-foreground shadow-sm focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <span className="text-xs text-muted-foreground">({formatRatio(threshold)})</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-full rounded-md" />
            <Skeleton className="h-6 w-full rounded-md" />
            <Skeleton className="h-6 w-full rounded-md" />
            <Skeleton className="h-6 w-full rounded-md" />
          </div>
        ) : failed ? (
          <RequestError message="Could not load anomaly alerts." onRetry={onRetry} />
        ) : alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-3 rounded-full bg-secondary p-3">
              <AlertTriangle size={24} className="text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">No anomalies detected</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-xs">
              All periods are within the {formatRatio(threshold)} threshold. Try lowering the threshold or expanding the date range.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left font-medium text-muted-foreground pb-2 pr-4">Period</th>
                  <th className="text-right font-medium text-muted-foreground pb-2 pr-4">Outcome total</th>
                  <th className="text-right font-medium text-muted-foreground pb-2 pr-4">Baseline avg.</th>
                  <th className="text-right font-medium text-muted-foreground pb-2">Increase</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((alert) => (
                  <tr key={alert.period} className="border-b border-border/50 last:border-b-0">
                    <td className="py-2.5 pr-4 font-medium text-foreground">{alert.period}</td>
                    <td className="py-2.5 pr-4 text-right text-foreground">
                      ${alert.outcome_total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 pr-4 text-right text-muted-foreground">
                      ${alert.baseline_average.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 text-right">
                      <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                        +{formatRatio(alert.increase_ratio)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
