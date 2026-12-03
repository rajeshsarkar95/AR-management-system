import type { Metadata } from "next";
import { FilePlus2 } from "lucide-react";
import { PageHeader } from "@/components/admission/page-header";
import { AdmissionForm } from "@/components/admission/form/admission-form";

export const metadata: Metadata = { title: "New Admission" };

export default function NewAdmissionPage() {
  return (
    <>
      <PageHeader
        title="New Admission"
        description="Complete the six steps to register a new student application."
        icon={FilePlus2}
      />
      <AdmissionForm mode="create" />
    </>
  );
}
