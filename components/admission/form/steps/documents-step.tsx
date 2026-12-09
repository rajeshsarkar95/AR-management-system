"use client";

import { Controller, useFormContext, useWatch } from "react-hook-form";
import { DOCUMENT_KEYS, DOCUMENT_META } from "@/lib/admission/constants";
import type { AdmissionFormValues } from "@/lib/admission/schema";
import { FileUpload } from "../file-upload";

export function DocumentsStep() {
  const {
    control,
    formState: { errors },
  } = useFormContext<AdmissionFormValues>();
  const err = (k: keyof AdmissionFormValues) => (errors[k] as { message?: string } | undefined)?.message;

  // Display only: how many required files have been chosen so far.
  const course = useWatch({ control, name: "course" });
  const earlyEntry = ["Nursery", "LKG", "UKG"].includes(course);
  const requiredKeys = ["photo" as const, ...DOCUMENT_KEYS.filter((k) => DOCUMENT_META[k].required && !(earlyEntry && k === "marksheet"))];
  const requiredValues = useWatch({ control, name: requiredKeys });
  const added = requiredValues.filter(Boolean).length;

  return (
    <div className="space-y-5">
      <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/50 px-4 py-3 text-sm">
        <span className="text-muted-foreground">
          <strong className="font-semibold tabular-nums text-foreground">{added} of {requiredKeys.length}</strong> required files added
        </span>
        <div aria-hidden className="h-1.5 w-full overflow-hidden rounded-full bg-muted sm:w-40">
          <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(added / requiredKeys.length) * 100}%` }} />
        </div>
      </div>

      <div className="grid items-start gap-5 md:grid-cols-2">
        <Controller
          control={control}
          name="photo"
          render={({ field }) => (
            <FileUpload id="photo-docs" variant="photo" label="Student photograph" required hint="Passport-size" value={field.value} onChange={field.onChange} error={err("photo")} fieldKey="photo" />
          )}
        />
        {DOCUMENT_KEYS.map((k) => (
          <Controller
            key={k}
            control={control}
            name={k}
            render={({ field }) => (
              <FileUpload
                id={`doc-${k}`}
                label={DOCUMENT_META[k].label}
                required={DOCUMENT_META[k].required && !(earlyEntry && k === "marksheet")}
                hint={DOCUMENT_META[k].hint}
                value={field.value}
                onChange={field.onChange}
                error={err(k)}
                fieldKey={k}
              />
            )}
          />
        ))}
      </div>
    </div>
  );
}