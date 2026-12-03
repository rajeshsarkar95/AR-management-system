"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/admission/states";
import { BarChart3 } from "lucide-react";
import type { Application } from "@/lib/admission/types";

const SERIES = [
  { key: "approved", label: "Approved", color: "var(--chart-3)" },
  { key: "under_review", label: "Under Review", color: "var(--chart-2)" },
  { key: "pending", label: "Pending", color: "var(--chart-1)" },
  { key: "rejected", label: "Rejected", color: "var(--chart-4)" },
] as const;

function buildMonths(apps: Application[], months = 6) {
  const now = new Date();
  const buckets = Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      month: d.toLocaleString("en-US", { month: "short" }),
      approved: 0,
      under_review: 0,
      pending: 0,
      rejected: 0,
    };
  });
  for (const a of apps) {
    const d = new Date(a.applicationDate);
    const b = buckets.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (b) b[a.status]++;
  }
  return buckets;
}

type Month = ReturnType<typeof buildMonths>[number];

/** Stacked segment: 2px gap between segments, rounded top on whichever status is highest that month. */
function Segment({ x = 0, y = 0, width = 0, height = 0, fill, payload, series }: { x?: number; y?: number; width?: number; height?: number; fill?: string; payload?: Month; series: (typeof SERIES)[number]["key"] }) {
  if (!payload || height <= 0 || width <= 0) return null;
  const top = [...SERIES].reverse().find((s) => payload[s.key] > 0)?.key === series;
  if (top) {
    const r = Math.min(4, height, width / 2);
    return <path fill={fill} d={`M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`} />;
  }
  const gap = height > 3 ? 2 : 0;
  return <rect x={x} y={y + gap} width={width} height={height - gap} fill={fill} />;
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { dataKey: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + p.value, 0);
  return (
    <div className="min-w-44 rounded-xl border bg-popover px-3.5 py-3 text-xs text-popover-foreground shadow-lg">
      <div className="mb-1.5 font-semibold text-popover-foreground">
        {label} · {total} applications
      </div>
      {SERIES.map((s) => {
        const v = payload.find((p) => p.dataKey === s.key)?.value ?? 0;
        return (
          <div key={s.key} className="flex items-center justify-between gap-6 py-0.5">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-sm" style={{ background: s.color }} />
              {s.label}
            </span>
            <span className="font-medium tabular-nums">{v}</span>
          </div>
        );
      })}
    </div>
  );
}

export function AdmissionChart({ apps, loading }: { apps: Application[]; loading?: boolean }) {
  const data = React.useMemo(() => buildMonths(apps), [apps]);
  const [view, setView] = React.useState<"chart" | "table">("chart");
  const empty = !loading && apps.length === 0;
  const totals = SERIES.map((s) => ({ ...s, value: data.reduce((sum, m) => sum + m[s.key], 0) }));
  const total = totals.reduce((sum, s) => sum + s.value, 0);

  return (
    <Card className="h-full overflow-hidden">
      <CardHeader className="gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold tracking-tight">Admission statistics</CardTitle>
            <CardDescription>Applications received per month, by status</CardDescription>
          </div>
          {!loading && !empty && (
            <div role="group" aria-label="View as" className="inline-flex rounded-lg bg-muted p-1">
              {(["chart", "table"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className="cursor-pointer rounded-md px-3 py-1 text-xs font-medium capitalize text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
                >
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Legend with 6-month totals; visible at every screen size */}
        {!empty && (
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {totals.map((s) => (
              <div key={s.key} className="rounded-xl border px-3 py-2.5">
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: s.color }} />
                  {s.label}
                </dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums tracking-tight">
                  {loading ? <Skeleton className="h-7 w-12" /> : s.value.toLocaleString("en-US")}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-72 w-full" />
        ) : empty ? (
          <EmptyState icon={BarChart3} title="No data to chart yet" description="Applications will show up here as they are received." />
        ) : view === "table" ? (
          <div className="h-72 overflow-auto rounded-xl border">
            <table className="w-full text-sm">
              <caption className="sr-only">Applications per month by status, last 6 months</caption>
              <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2.5 text-left font-medium">Month</th>
                  {SERIES.map((s) => (
                    <th key={s.key} scope="col" className="px-3 py-2.5 text-right font-medium">{s.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.map((m) => (
                  <tr key={m.key} className="transition-colors hover:bg-muted/50">
                    <th scope="row" className="px-3 py-2.5 text-left font-medium">{m.month}</th>
                    {SERIES.map((s) => (
                      <td key={s.key} className="px-3 py-2.5 text-right tabular-nums">{m[s.key]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : total === 0 ? (
          <EmptyState icon={BarChart3} title="No applications in the last 6 months" description="Older applications are not shown on this chart." />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 4, left: -20, bottom: 0 }} barCategoryGap="32%">
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" tickLine={false} axisLine={{ stroke: "var(--border)" }} tickMargin={8} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.6 }} content={<ChartTooltip />} />
                {SERIES.map((s) => (
                  <Bar key={s.key} dataKey={s.key} stackId="a" fill={s.color} maxBarSize={36} shape={<Segment series={s.key} />} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}