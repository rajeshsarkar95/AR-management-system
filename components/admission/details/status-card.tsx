import { MessageSquareText, ShieldQuestion } from "lucide-react";
import { StatusBadge } from "@/components/admission/status-badge";
import { formatDate, formatDateTime } from "@/lib/admission/format";
import type { Application } from "@/lib/admission/types";
import { InfoCard } from "./info-grid";

const COPY = {
  pending: "Awaiting initial document verification by the admissions office.",
  under_review: "Documents verified. The department is evaluating this application.",
  approved: "Admission has been offered to the student.",
  rejected: "This application was not accepted.",
} as const;

// Same status colors as the dashboard stat cards.
const TONE = {
  pending: "border-warning/30 bg-warning/10",
  under_review: "border-info/30 bg-info/10",
  approved: "border-success/30 bg-success/10",
  rejected: "border-destructive/30 bg-destructive/10",
} as const;

export function StatusCard({ app }: { app: Application }) {
  return (
    <InfoCard title="Admission Status" icon={ShieldQuestion}>
      <div className="space-y-5">
        <div className={`rounded-xl border p-4 ${TONE[app.status]}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge status={app.status} />
            <span className="break-all font-mono text-xs text-muted-foreground">{app.id}</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-foreground">{COPY[app.status]}</p>
        </div>
        <dl className="divide-y text-sm">
          <div className="flex justify-between gap-3 pb-3">
            <dt className="text-muted-foreground">Applied on</dt>
            <dd className="text-right font-medium tabular-nums">{formatDate(app.applicationDate)}</dd>
          </div>
          <div className="flex justify-between gap-3 pt-3">
            <dt className="text-muted-foreground">Decision on</dt>
            <dd className="text-right font-medium tabular-nums">{app.decidedAt ? formatDateTime(app.decidedAt) : "—"}</dd>
          </div>
        </dl>
        {app.remarks && (
          <div className="rounded-xl bg-muted/60 p-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <MessageSquareText aria-hidden className="size-3.5" /> Remarks
            </div>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed">{app.remarks}</p>
          </div>
        )}
      </div>
    </InfoCard>
  );
}