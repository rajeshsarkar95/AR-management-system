"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, CheckCircle2, FileSearch, GraduationCap, Pencil, Printer, Trash2, User, Users, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApplicationActions } from "@/components/admission/application-actions";
import { EmptyState, ErrorState } from "@/components/admission/states";
import { StatusBadge } from "@/components/admission/status-badge";
import { StudentAvatar } from "@/components/admission/student-avatar";
import { formatDate, formatScore } from "@/lib/admission/format";
import { useAdmissions } from "@/lib/admission/store";
import { fileSrc } from "@/lib/admission/api";
import { DocumentsCard } from "./documents-card";
import { InfoCard, InfoGrid } from "./info-grid";
import { StatusCard } from "./status-card";
import { TimelineCard } from "./timeline-card";

const LINK_FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

function DetailsSkeleton() {
  return (
    <div role="status" aria-label="Loading application" className="space-y-6">
      <Skeleton className="h-52 w-full rounded-2xl sm:h-44" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-48 w-full rounded-2xl" />
          ))}
        </div>
        <div className="space-y-6">
          <Skeleton className="h-56 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

export function ApplicationDetails() {
  const {id } = useParams<{ id: string }>();
  const router = useRouter();
  const { getById, state, error, retry } = useAdmissions();
  
  const actions = useApplicationActions({ onDeleted: () => router.push("/admission/applications") });

  const back = (
    <Link
      href="/admission/applications"
      className="group mb-4 inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <ArrowLeft aria-hidden className="size-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" /> Back to applications
    </Link>
  );

  if (state === "loading") return <>{back}<DetailsSkeleton /></>;
  if (state === "error") return <>{back}<ErrorState title="Couldn't load this application" message={error} onRetry={retry} /></>;

  const app = getById(id);
  if (!app) {
    return (
      <>
        {back}
        <Card className="rounded-2xl shadow-sm">
          <EmptyState
            title="Application not found"
            description={`There is no application with ID ${id}. It may have been deleted.`}
            action={
              <Link
                href="/admission/applications"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Go to applications
              </Link>
            }
          />
        </Card>
      </>
    );
  }
  return (
    <>
      <div className="no-print">{back}</div>
      <Card className="mb-6 gap-0 overflow-hidden rounded-2xl py-0 shadow-sm">
        <div className="flex items-start gap-4 p-5 sm:items-center sm:p-6">
          <StudentAvatar name={app.fullName} src={fileSrc(app.photo)} className="size-16 shrink-0 text-lg sm:size-20 sm:text-xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="break-words text-xl font-semibold tracking-tight sm:text-2xl">{app.fullName}</h1>
              <StatusBadge status={app.status} />
            </div>
            <div className="mt-1 break-all font-mono text-xs text-muted-foreground sm:text-sm">{app.id}</div>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px border-t bg-border lg:grid-cols-4">
          {[
            ["Course", app.course],
            ["Session", app.session],
            ["Admission type", app.admissionType],
            ["Applied on", formatDate(app.applicationDate)],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0 bg-card px-5 py-3.5 sm:px-6">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 break-words text-sm font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="no-print flex flex-col gap-3 border-t bg-muted/40 px-5 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer aria-hidden /> Print
            </Button>
            <Link
              href={`/admission/${app.id}/edit`}
              className={`inline-flex h-8 items-center justify-center gap-2 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground shadow-sm transition-colors hover:bg-muted ${LINK_FOCUS}`}
            >
              <Pencil aria-hidden className="size-4" /> Edit
            </Link>
            <Button variant="ghost" size="icon" className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive" aria-label="Delete application" title="Delete" onClick={() => actions.remove(app)}>
              <Trash2 aria-hidden />
            </Button>
          </div>
          <div role="group" aria-label="Application decision" className="flex flex-wrap items-center gap-2">
            {app.status === "pending" && (
              <Button variant="outline" size="sm" onClick={() => actions.markUnderReview(app)}>
                <FileSearch aria-hidden /> Mark under review
              </Button>
            )}
            <Button variant="destructive" size="sm" disabled={app.status === "rejected"} onClick={() => actions.reject(app)}>
              <XCircle aria-hidden /> Reject
            </Button>
            <Button variant="default" size="sm" disabled={app.status === "approved"} onClick={() => actions.approve(app)}>
              <CheckCircle2 aria-hidden /> Approve
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <InfoCard title="Personal Information" icon={User}>
            <InfoGrid
              items={[
                { label: "Full name", value: app.fullName },
                { label: "Date of birth", value: formatDate(app.dob) },
                { label: "Gender", value: app.gender },
                { label: "Email", value: app.email },
                { label: "Mobile number", value: app.mobile },
              ]}
            />
          </InfoCard>

          <InfoCard title="Parent Information" icon={Users}>
            <InfoGrid
              items={[
                { label: "Father's name", value: app.fatherName },
                { label: "Mother's name", value: app.motherName },
                { label: "Guardian name", value: app.guardianName },
                { label: "Guardian mobile", value: app.guardianMobile },
                { label: "Parent occupation", value: app.parentOccupation },
              ]}
            />
          </InfoCard>

          <InfoCard title="Academic Information" icon={GraduationCap}>
            <InfoGrid
              items={[
                { label: "Previous school / college", value: app.previousSchool },
                { label: "Previous qualification", value: app.qualification },
                { label: "Board / University", value: app.board },
                { label: "Passing year", value: app.passingYear },
                { label: app.gradeType === "CGPA" ? "CGPA" : "Percentage", value: formatScore(app.gradeType, app.score) },
              ]}
            />
          </InfoCard>

          <InfoCard title="Course Information" icon={BookOpen}>
            <InfoGrid
              items={[
                { label: "Academic session", value: app.session },
                { label: "Department", value: app.department },
                { label: "Course", value: app.course },
                { label: "Class / Semester", value: app.term },
                { label: "Admission type", value: <Badge variant="secondary">{app.admissionType}</Badge> },
              ]}
            />
          </InfoCard>

          <DocumentsCard app={app} />
        </div>

        <div className="min-w-0 space-y-6">
          <StatusCard app={app} />
          <TimelineCard app={app} />
        </div>
      </div>
      {actions.dialogs}
    </>
  );
}