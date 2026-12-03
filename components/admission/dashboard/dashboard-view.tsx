"use client";
import * as React from "react";
import Link from "next/link";
import { ChevronDown, LayoutDashboard, Plus } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/admission/states";
import { PageHeader } from "@/components/admission/page-header";
import { ACADEMIC_SESSIONS } from "@/lib/admission/constants";
import { useAdmissions } from "@/lib/admission/store";
import { AdmissionChart } from "./admission-chart";
import { RecentApplications } from "./recent-applications";
import { StatCards } from "./stat-cards";
import { StatusBreakdown } from "./status-breakdown";

const PRIMARY_LINK =
  "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:transition-none";

export function DashboardView() {
  const { applications, state, error, retry } = useAdmissions();
  const [session, setSession] = React.useState("all");
  const loading = state === "loading";

  const scoped = React.useMemo(
    () => (session === "all" ? applications : applications.filter((a) => a.session === session)),
    [applications, session],
  );

  if (state === "error") {
    return (
      <div className="space-y-6">
        <PageHeader title="Admission Dashboard" icon={LayoutDashboard} />
        <div className="rounded-2xl border border-border bg-card shadow-sm">
          <ErrorState title="Couldn't load admissions" message={error} onRetry={retry} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admission Dashboard"
        description="Track applications from submission to final decision."
        icon={LayoutDashboard}
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <div className="relative">
              <select
                value={session}
                onChange={(event) => setSession(event.target.value)}
                aria-label="Academic session"
                className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-input bg-card pl-3 pr-9 text-sm font-medium shadow-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-48"
              >
                <option value="all">All sessions</option>
                {ACADEMIC_SESSIONS.map((s) => (
                  <option key={s} value={s}>
                    Session {s}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            </div>
            <Link href="/admission/new" className={PRIMARY_LINK}>
              <Plus size={17} aria-hidden /> New Admission
            </Link>
          </div>
        }
      />
      {applications.length === 0 && !loading ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 shadow-sm">
          <EmptyState
            title="Welcome to admissions"
            description="Create your first application to start tracking student intake and decisions."
            action={
              <Link href="/admission/new" className={PRIMARY_LINK}>
                <Plus size={17} aria-hidden /> Create first application
              </Link>
            }
          />
        </div>
      ) : (
        <div className="space-y-6">
          {!loading && session !== "all" && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted px-4 py-2.5 text-sm">
              <span className="text-muted-foreground">
                Showing <strong className="font-semibold text-foreground">{scoped.length}</strong> of {applications.length} applications for session {session}
              </span>
              <button
                type="button"
                onClick={() => setSession("all")}
                className="cursor-pointer rounded-md px-2 py-1 font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Show all sessions
              </button>
            </div>
          )}
          <StatCards apps={scoped} loading={loading} />
          <div className="grid gap-6 xl:grid-cols-3">
            <div className="min-w-0 xl:col-span-2">
              <AdmissionChart apps={scoped} loading={loading} />
            </div>
            <div className="min-w-0">
              <StatusBreakdown apps={scoped} loading={loading} />
            </div>
          </div>
          <RecentApplications apps={scoped} loading={loading} />
        </div>
      )}
    </div>
  );
}