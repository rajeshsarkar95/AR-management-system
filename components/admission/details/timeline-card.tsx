import { CheckCircle2, FilePlus2, FileSearch, History, Pencil, ShieldCheck, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/admission/format";
import type { Application, TimelineKind } from "@/lib/admission/types";
import { InfoCard } from "./info-grid";

const KIND: Record<TimelineKind, { icon: React.ComponentType<{ className?: string }>; tone: string }> = {
  submitted: { icon: FilePlus2, tone: "bg-primary/10 text-primary" },
  documents: { icon: ShieldCheck, tone: "bg-info/15 text-info" },
  review: { icon: FileSearch, tone: "bg-info/15 text-info" },
  updated: { icon: Pencil, tone: "bg-muted text-muted-foreground" },
  approved: { icon: CheckCircle2, tone: "bg-success/15 text-success" },
  rejected: { icon: XCircle, tone: "bg-destructive/15 text-destructive" },
};

export function TimelineCard({ app }: { app: Application }) {
  const events = [...app.timeline].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <InfoCard title="Application Timeline" icon={History}>
      {events.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">No activity recorded yet.</p>
      ) : (
        <ol>
          {events.map((e) => {
            const k = KIND[e.kind];
            return (
              <li key={e.id} className="group relative flex gap-3.5 pb-6 last:pb-0">
                {/* Connector to the next event; hidden on the last one */}
                <span aria-hidden className="absolute bottom-0 left-4 top-8 w-px bg-border group-last:hidden" />
                <span className="size-8 shrink-0 rounded-full bg-card">
                  <span className={cn("flex size-8 items-center justify-center rounded-full", k.tone)}>
                    <k.icon className="size-4" />
                  </span>
                </span>
                <div className="min-w-0 pt-1">
                  <div className="text-sm font-medium leading-snug">{e.title}</div>
                  {e.description && <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">{e.description}</p>}
                  <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">
                    <time dateTime={e.at}>{formatDateTime(e.at)}</time> · {e.by}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </InfoCard>
  );
}