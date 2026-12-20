"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Pencil } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/admission/states";
import { PageHeader } from "@/components/admission/page-header";
import { useAdmissions } from "@/lib/admission/store";
import { AdmissionForm } from "./admission-form";
import type {AdmissionFormValues } from "@/lib/admission/schema";

// Mirrors the form layout (stepper card, then form card) so the page doesn't jump when it loads.

function EditSkeleton(){
  return (
    <div role="status" aria-label="Loading application" className="space-y-6">
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-sm">
        <div className="space-y-2 border-b px-5 py-5 sm:px-6">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-6 w-48" />
        </div>
        <div className="grid gap-5 px-5 py-6 sm:grid-cols-2 sm:px-6">
          {[0, 1, 2, 3, 4, 5].map((i)=>(
            <div key={i}
              className="space-y-2">
              <Skeleton
                className="h-3 w-24"
              />
              <Skeleton
                className="h-10 w-full rounded-lg"
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between border-t bg-muted/40 px-5 py-4 sm:px-6">
          <Skeleton className="h-10 w-28 rounded-lg"/>
          <Skeleton className="h-10 w-24 rounded-lg"/>
        </div>
      </Card>
    </div>
  );
}

export function EditAdmission(){
  const {id} = useParams<{id:string}>();
  const {getById,state,error,retry} = useAdmissions();
  if (state === "loading")
    return (
      <>
        <PageHeader
          title="Edit Application"
          icon={Pencil}
        />
        <EditSkeleton
        />
      </>
    );
  if (state === "error")
    return (
      <Card className="rounded-2xl shadow-sm">
        <ErrorState
          message={error}
          onRetry={retry}
        />
      </Card>
    );
  const app = getById(id);
  if (!app)
    return (
      <Card className="rounded-2xl shadow-sm">
        <EmptyState
          title="Application not found"
          description={`There is no application with ID ${id}.`}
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
    );
  // eslint-disable-next-line @typescript-eslint/no-unused-vars

  const {id:_id,applicationDate:_a,status:_s,remarks:_r,decidedAt:_d,timeline:_t,...values } = app;

  return (
    <>
      <PageHeader
        title={`Edit ${app.fullName}`}
        description={`Application ${app.id}`}
        icon={Pencil}
      />
      <AdmissionForm
        mode="edit"
        applicationId={app.id}
        defaults={{
          ...(values as AdmissionFormValues),
          declaration:false
        }}
      />
    </>
  );
}
