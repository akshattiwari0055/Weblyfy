import * as React from "react";
import { BarChart3 } from "lucide-react";

export interface ChartDataPoint {
  label: string;
  value: number;
  hint?: string;
}

interface BarChartCardProps {
  title: string;
  subtitle: string;
  badge?: string;
  data: ChartDataPoint[];
  formatValue?: (val: number) => string;
  accentColor?: string;
}

export function BarChartCard({
  title,
  subtitle,
  badge,
  data,
  formatValue = (v) => v.toLocaleString("en-IN"),
  accentColor = "var(--chart-1)",
}: BarChartCardProps) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-2xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {badge && (
            <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {badge}
            </span>
          )}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="mt-6 flex h-44 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 text-xs text-muted-foreground">
          <BarChart3 className="h-5 w-5 opacity-60" aria-hidden="true" />
          <span>No data available for this period.</span>
        </div>
      ) : (
        <div
          className="relative mt-6"
          role="img"
          aria-label={`${title}: total ${formatValue(total)} across ${data.length} periods`}
        >
          {/* Subtle horizontal guide lines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 flex h-36 flex-col justify-between"
          >
            <div className="border-t border-dashed border-border/70" />
            <div className="border-t border-dashed border-border/70" />
            <div className="border-t border-border" />
          </div>

          <div className="relative flex h-44 items-end gap-2 sm:gap-3">
            {data.map((item) => {
              const pct = Math.max(Math.round((item.value / max) * 100), 6);
              return (
                <div
                  key={item.label}
                  className="group flex flex-1 flex-col items-center gap-2"
                >
                  <div className="relative flex h-36 w-full items-end justify-center">
                    {/* Crisp hover tooltip pill */}
                    <span className="pointer-events-none absolute -top-6 z-10 whitespace-nowrap rounded-md border border-border bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 tabular-nums">
                      {formatValue(item.value)}
                    </span>
                    <div
                      style={{ height: `${pct}%`, backgroundColor: accentColor }}
                      title={`${item.label}: ${formatValue(item.value)}`}
                      className="w-full max-w-[36px] rounded-t-md opacity-85 transition-all duration-200 group-hover:opacity-100"
                    />
                  </div>
                  <span className="truncate text-[11px] font-medium text-muted-foreground">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface DistributionItem {
  label: string;
  count: number;
  color: string;
}

export function DistributionCard({
  title,
  subtitle,
  badge,
  items,
}: {
  title: string;
  subtitle: string;
  badge?: string;
  items: DistributionItem[];
}) {
  const rawTotal = items.reduce((sum, item) => sum + item.count, 0);
  const total = Math.max(rawTotal, 1);

  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-2xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        {badge && (
          <span className="shrink-0 rounded-md border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {badge}
          </span>
        )}
      </div>

      {/* Stacked Progress Bar */}
      <div className="mt-6 flex h-3 w-full overflow-hidden rounded-full bg-muted">
        {rawTotal > 0 &&
          items.map((item) => (
            <div
              key={item.label}
              style={{
                width: `${(item.count / total) * 100}%`,
                backgroundColor: item.color,
              }}
              className="h-full transition-all"
            />
          ))}
      </div>

      <div className="mt-5 space-y-2.5">
        {items.map((item) => {
          const pct = rawTotal > 0 ? Math.round((item.count / total) * 100) : 0;
          return (
            <div
              key={item.label}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <span
                  style={{ backgroundColor: item.color }}
                  className="h-2.5 w-2.5 rounded-full"
                  aria-hidden="true"
                />
                <span className="text-foreground">{item.label}</span>
              </div>
              <span className="font-mono text-muted-foreground tabular-nums">
                {item.count} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
