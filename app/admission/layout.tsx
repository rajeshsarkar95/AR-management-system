import { AdmissionProvider } from "@/lib/admission/store";
import AppShell from "@/components/layout/AppLayout";
import { AdmissionWorkspace } from "@/components/admission/admission-workspace";

export default function AdmissionLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdmissionProvider>
      <AppShell title="Admissions" subtitle="Applications, review, and student intake">
        <AdmissionWorkspace>{children}</AdmissionWorkspace>
      </AppShell>
    </AdmissionProvider>
  );
}