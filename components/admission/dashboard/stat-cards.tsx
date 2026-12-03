"use client";

import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock, FileSearch, FileText, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Application } from "@/lib/admission/types";

const CARDS = [
  { key: "total", label: "Total Applications", icon: FileText, href: "/admission/applications", tone: "text-primary bg-primary/10", bar: "bg-primary" },
  { key: "pending", label: "Pending Applications", icon: Clock, href: "/admission/applications?status=pending", tone: "text-warning bg-warning/15", bar: "bg-warning" },
  { key: "under_review", label: "Under Review", icon: FileSearch, href: "/admission/applications?status=under_review", tone: "text-info bg-info/15", bar: "bg-info" },
  { key: "approved", label: "Approved Admissions", icon: CheckCircle2, href: "/admission/applications?status=approved", tone: "text-success bg-success/15", bar: "bg-success" },
  { key: "rejected", label: "Rejected Applications", icon: XCircle, href: "/admission/applications?status=rejected", tone: "text-destructive bg-destructive/15", bar: "bg-destructive" },
] as const;

export function StatCards({ apps, loading }: { apps: Application[]; loading?: boolean }) {
  const total = apps.length;
  const count = (k: string) => (k === "total" ? total : apps.filter((a) => a.status === k).length);

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
      {CARDS.map((c, i) => {
        const n = count(c.key);
        const pct = total ? Math.round((n / total) * 100) : 0;
        return (
          <Link
            key={c.key}
            href={c.href}
            className={cn("group block rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40", i === 0 && "col-span-2 xl:col-span-1")}
          >
            <Card className="h-full justify-between gap-4 rounded-2xl py-4 shadow-sm transition group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none sm:py-5">
              <div className="flex items-start justify-between px-4 sm:px-5">
                <div className={cn("flex size-10 items-center justify-center rounded-xl", c.tone)}>
                  <c.icon aria-hidden className="size-5" />
                </div>
                <ArrowUpRight aria-hidden className="size-4 text-muted-foreground/50 transition-colors group-hover:text-primary" />
              </div>
              <div className="px-4 sm:px-5">
                {loading ? (
                  <Skeleton className="h-9 w-16" />
                ) : (
                  <div className="text-3xl font-semibold tabular-nums tracking-tight">{n.toLocaleString("en-US")}</div>
                )}
                <div className="mt-1 text-sm font-medium leading-snug text-muted-foreground">{c.label}</div>
              </div>
              <div className="flex min-h-4 items-center px-4 sm:px-5">
                {loading ? (
                  <Skeleton className="h-3 w-24" />
                ) : c.key === "total" ? (
                  <span className="text-xs text-muted-foreground">All courses in this view</span>
                ) : (
                  <div className="flex w-full items-center gap-2">
                    <div aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", c.bar)} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {pct}%<span className="sr-only"> of total</span>
                    </span>
                  </div>
                )}
              </div>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}