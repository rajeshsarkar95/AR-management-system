import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function InfoCard({
  title,
  icon: Icon,
  children,
  action,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-sm">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
        <CardTitle className="flex items-center gap-3 text-base font-semibold tracking-tight">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Icon className="size-4" />
          </span>
          {title}
        </CardTitle>
        {action}
      </CardHeader>
      <CardContent className="px-5 py-5 sm:px-6">{children}</CardContent>
    </Card>
  );
}

export function InfoGrid({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid gap-x-8 sm:grid-cols-2">
      {items.map((i) => (
        <div key={i.label} className="min-w-0 border-b border-border/60 py-3 first:pt-0 last:border-b-0 last:pb-0 sm:[&:nth-child(2)]:pt-0">
          <dt className="text-xs text-muted-foreground">{i.label}</dt>
          <dd className="mt-1 break-words text-sm font-medium text-foreground">{i.value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}