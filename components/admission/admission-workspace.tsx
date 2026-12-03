import type { ReactNode } from "react";

export function AdmissionWorkspace({ children }: { children: ReactNode }) {
  return <div className="admission-workspace mx-auto w-full max-w-[1440px] space-y-6 pb-8">{children}</div>;
}
