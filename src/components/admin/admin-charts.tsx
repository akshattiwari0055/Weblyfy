import * as React from "react";
import { cn } from "@/lib/utils/cn";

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
  accentColor = "#60A5FA",
}: BarChartCardProps) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="rounded-xl border border-[#263244] bg-[#111827] p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#F8FAFC]">{title}</h3>
          <p className="mt-0.5 text-xs text-[#94A3B8]">{subtitle}</p>
        </div>
        {badge && (
          <span className="rounded-md border border-[#263244] bg-[#182131] px-2 py-0.5 text-[10px] font-medium text-[#94A3B8]">
            {badge}
          </span>
        )}
      </div>

      <div className="mt-6 flex h-44 items-end gap-2.5">
        {data.map((item) => {
          const pct = Math.max(Math.round((item.value / max) * 100), 6);
          return (
            <div
              key={item.label}
              className="group flex flex-1 flex-col items-center gap-2"
            >
              <div className="relative flex h-36 w-full items-end justify-center">
                <div
                  style={{ height: `${pct}%`, backgroundColor: accentColor }}
                  title={`${item.label}: ${formatValue(item.value)}`}
                  className="w-full max-w-[34px] rounded-t-md opacity-85 transition-all duration-200 group-hover:opacity-100"
                />
              </div>
              <span className="text-[11px] font-medium text-[#94A3B8]">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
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
  const total = Math.max(
    items.reduce((sum, item) => sum + item.count, 0),
    1
  );

  return (
    <div className="rounded-xl border border-[#263244] bg-[#111827] p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#F8FAFC]">{title}</h3>
          <p className="mt-0.5 text-xs text-[#94A3B8]">{subtitle}</p>
        </div>
        {badge && (
          <span className="rounded-md border border-[#263244] bg-[#182131] px-2 py-0.5 text-[10px] font-medium text-[#94A3B8]">
            {badge}
          </span>
        )}
      </div>

      {/* Stacked Progress Bar */}
      <div className="mt-6 flex h-3 w-full overflow-hidden rounded-full bg-[#182131]">
        {items.map((item) => (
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
          const pct = Math.round((item.count / total) * 100);
          return (
            <div
              key={item.label}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2">
                <span
                  style={{ backgroundColor: item.color }}
                  className={cn("h-2.5 w-2.5 rounded-full")}
                />
                <span className="text-[#F8FAFC]">{item.label}</span>
              </div>
              <span className="font-mono text-[#94A3B8]">
                {item.count} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
