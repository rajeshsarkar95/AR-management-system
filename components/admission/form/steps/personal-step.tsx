"use client";

import { Controller, useFormContext } from "react-hook-form";
import { GENDERS } from "@/lib/admission/constants";
import type { AdmissionFormValues } from "@/lib/admission/schema";
import { cn } from "@/lib/utils";
import { FileUpload } from "../file-upload";
import { Field, SelectField, TextField } from "../fields";

const LEGEND = "mb-4 w-full border-b pb-2 text-sm font-semibold text-foreground";

export function PersonalStep() {
  const {
    control,
    formState: { errors },
  } = useFormContext<AdmissionFormValues>();
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-8">
      <fieldset className="min-w-0">
        <legend className={LEGEND}>Basic details</legend>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <TextField name="fullName" label="Student full name" placeholder="e.g. Aarav Sharma" className="sm:col-span-2" />
          <TextField name="dob" label="Date of birth" type="date" max={today} />
          <SelectField name="gender" label="Gender" options={GENDERS} />
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={LEGEND}>Contact</legend>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <TextField name="email" label="Parent/guardian email address" type="email" placeholder="parent@example.com" />
          <TextField name="mobile" label="Parent/guardian mobile number" inputMode="numeric" maxLength={10} placeholder="10-digit number" hint="Indian mobile number starting with 6–9" />
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={LEGEND}>Photograph</legend>
        <Controller
          control={control}
          name="photo"
          render={({ field }) => (
            <FileUpload
              id="photo-personal"
              variant="photo"
              label="Student photograph"
              required
              hint="Passport-size photo"
              value={field.value}
              onChange={field.onChange}
              error={(errors.photo as { message?: string } | undefined)?.message}
              fieldKey="photo"
            />
          )}
        />
      </fieldset>
    </div>
  );
}
export { Field, cn };