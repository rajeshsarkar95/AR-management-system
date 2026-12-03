"use client";

import * as React from "react";
import { Cell, Pie, PieChart } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_META, STATUSES } from "@/lib/admission/constants";
import type { Application } from "@/lib/admission/types";

const COLORS = { pending: "var(--chart-1)", under_review: "var(--chart-2)", approved: "var(--chart-3)", rejected: "var(--chart-4)" } as const;

export function StatusBreakdown({ apps, loading }: { apps: Application[]; loading?: boolean }) {
  const data = STATUSES.map((s) => ({ status: s, name: STATUS_META[s].label, value: apps.filter((a) => a.status === s).length }));
  const total = apps.length;
  const approved = data.find((d) => d.status === "approved")!.value;
  const decided = approved + data.find((d) => d.status === "rejected")!.value;
  const approvalRate = decided ? Math.round((approved / decided) * 100) : null;
  // Empty statuses are left out of the ring so they don't add stray gaps.
  const slices = data.filter((d) => d.value > 0);

  return (
    <Card className="h-full rounded-2xl shadow-sm">
      <CardHeader>
        <CardTitle className="text-base font-semibold tracking-tight">Status breakdown</CardTitle>
        <CardDescription>Share of applications by decision stage</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-5">
        {loading ? (
          <Skeleton className="mx-auto size-48 rounded-full" />
        ) : (
          <div
            role="img"
            aria-label={approvalRate === null ? "No decisions yet" : `Approval rate ${approvalRate}%: ${approved} approved of ${decided} decided`}
            className="relative mx-auto size-48"
          >
            <PieChart width={192} height={192}>
              <Pie
                isAnimationActive={false}
                data={slices.length ? slices : [{ status: "pending", name: "None", value: 1 }]}
                dataKey="value"
                innerRadius={68}
                outerRadius={90}
                startAngle={90}
                endAngle={-270}
                paddingAngle={slices.length > 1 ? 2 : 0}
                stroke="none"
                cornerRadius={4}
              >
                {slices.length ? (
                  slices.map((d) => <Cell key={d.status} fill={COLORS[d.status]} />)
                ) : (
                  <Cell fill="var(--muted)" />
                )}
              </Pie>
            </PieChart>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-3xl font-semibold tabular-nums tracking-tight">{approvalRate === null ? "—" : `${approvalRate}%`}</div>
              <div className="text-xs text-muted-foreground">approval rate</div>
              <div className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">{decided ? `${approved} of ${decided} decided` : "no decisions yet"}</div>
            </div>
          </div>
        )}
        <ul className="divide-y rounded-xl border">
          {data.map((d) => (
            <li key={d.status} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: COLORS[d.status] }} />
                {d.name}
              </span>
              <span className="flex items-center font-semibold tabular-nums">
                {loading ? "–" : d.value}
                <span className="ml-2 w-10 text-right text-xs font-normal text-muted-foreground">{!loading && total ? `${Math.round((d.value / total) * 100)}%` : ""}</span>
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}