import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationsView } from "@/components/admission/listing/applications-view";
import { PageHeader } from "@/components/admission/page-header";
import { TableSkeleton } from "@/components/admission/states";

export const metadata: Metadata = { title: "Applications" };

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<><PageHeader title="Applications" description="Search, review and decide on every admission application." /><TableSkeleton rows={8} /></>}>
      <ApplicationsView />
    </Suspense>
  );
}
