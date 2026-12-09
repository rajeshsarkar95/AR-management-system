"use client";

import { Controller, useFormContext } from "react-hook-form";
import { BookOpen, FileCheck2, FileX2, GraduationCap, Pencil, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DOCUMENT_KEYS, DOCUMENT_META, SCHOOL_DEPARTMENT } from "@/lib/admission/constants";
import { fileSrc } from "@/lib/admission/api";
import { formatDate, formatFileSize, formatScore } from "@/lib/admission/format";
import type { AdmissionFormValues } from "@/lib/admission/schema";
import { StudentAvatar } from "@/components/admission/student-avatar";
import { cn } from "@/lib/utils";

function Section({
  title,
  icon: Icon,
  onEdit,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3 sm:px-5">
        <h3 className="flex items-center gap-3 text-sm font-semibold">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Icon className="size-4" />
          </span>
          {title}
        </h3>
        <Button type="button" variant="ghost" size="sm" onClick={onEdit} aria-label={`Edit ${title}`}>
          <Pencil /> Edit
        </Button>
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function Rows({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{k}</dt>
          <dd className="mt-0.5 break-words text-sm font-medium">{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ReviewStep({ goTo }: { goTo: (step: number) => void }) {
  const {
    watch,
    control,
    formState: { errors },
  } = useFormContext<AdmissionFormValues>();
  const v = watch();
  const declErr = (errors.declaration as { message?: string } | undefined)?.message;

  return (
    <div className="space-y-4">
      <Section title="Personal details" icon={User} onEdit={() => goTo(0)}>
        <div className="flex flex-col gap-5 sm:flex-row">
          <StudentAvatar name={v.fullName || "Student"} src={fileSrc(v.photo)} className="size-20 shrink-0 rounded-xl text-xl [&>*]:rounded-xl" />
          <div className="min-w-0 flex-1">
            <Rows
              rows={[
                ["Full name", v.fullName],
                ["Date of birth", formatDate(v.dob)],
                ["Gender", v.gender],
                ["Email", v.email],
                ["Mobile", v.mobile],
              ]}
            />
          </div>
        </div>
      </Section>

      <Section title="Parent details" icon={Users} onEdit={() => goTo(1)}>
        <Rows
          rows={[
            ["Father's name", v.fatherName],
            ["Mother's name", v.motherName],
            ["Guardian name", v.guardianName],
            ["Guardian mobile", v.guardianMobile],
            ["Parent occupation", v.parentOccupation],
          ]}
        />
      </Section>

      <Section title="Academic details" icon={GraduationCap} onEdit={() => goTo(3)}>
        <Rows
          rows={[
            ["Previous school/college", v.previousSchool],
            ["Qualification", v.qualification],
            ["Board/University", v.board],
            ["Passing year", v.passingYear],
            [v.gradeType === "CGPA" ? "CGPA" : "Percentage", v.score ? formatScore(v.gradeType, v.score) : ""],
          ]}
        />
      </Section>

      <Section title={v.department === SCHOOL_DEPARTMENT ? "Class details" : "Course details"} icon={BookOpen} onEdit={() => goTo(2)}>
        <Rows
          rows={[
            ["Academic session", v.session],
            ...(v.department === SCHOOL_DEPARTMENT
              ? [["Class", v.course] as [string, React.ReactNode]]
              : [
                  ["Department", v.department] as [string, React.ReactNode],
                  ["Course", v.course] as [string, React.ReactNode],
                  ["Class/Semester", v.term] as [string, React.ReactNode],
                ]),
            ["Admission type", v.admissionType],
          ]}
        />
      </Section>

      <Section title="Documents" icon={FileCheck2} onEdit={() => goTo(4)}>
        <ul className="grid gap-2 sm:grid-cols-2">
          {[{ k: "photo", label: "Student Photograph", required: true, file: v.photo }, ...DOCUMENT_KEYS.map((k) => ({ k, label: DOCUMENT_META[k].label, required: DOCUMENT_META[k].required && !(["Nursery", "LKG", "UKG"].includes(v.course) && k === "marksheet"), file: v[k] }))].map(({ k, label, required, file }) => (
            <li key={k} className={cn("flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm", !file && "border-dashed", !file && required && "border-destructive/50 bg-destructive/5")}>
              {file ? <FileCheck2 aria-hidden className="size-4 shrink-0 text-success" /> : <FileX2 aria-hidden className={cn("size-4 shrink-0", required ? "text-destructive" : "text-muted-foreground")} />}
              <div className="min-w-0">
                <div className="font-medium">{label}</div>
                <div className={cn("truncate text-xs", !file && required ? "text-destructive" : "text-muted-foreground")}>
                  {file ? `${file.name} · ${formatFileSize(file.size)}` : required ? "Required · not provided" : "Not provided"}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <div className={cn("rounded-2xl border bg-card p-4 shadow-sm sm:p-5", declErr && "border-destructive/60 bg-destructive/5")}>
        <Controller
          control={control}
          name="declaration"
          render={({ field }) => (
            <label className="flex cursor-pointer items-start gap-3">
              <Checkbox
                id="declaration"
                checked={field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                aria-invalid={!!declErr}
                aria-describedby={declErr ? "declaration-error" : undefined}
                className="mt-0.5 shrink-0"
              />
              <span className="text-sm leading-relaxed">
                I hereby declare that the information and documents provided in this application are true and complete to the best of my knowledge. I understand that any false
                information may lead to cancellation of admission.
              </span>
            </label>
          )}
        />
        {declErr && (
          <p id="declaration-error" role="alert" className="mt-2 pl-7 text-xs text-destructive">
            {declErr}
          </p>
        )}
      </div>
    </div>
  );
}