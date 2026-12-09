"use client";
import { useFormContext, useWatch } from "react-hook-form";
import { GRADE_TYPES, QUALIFICATIONS } from "@/lib/admission/constants";
import type { AdmissionFormValues } from "@/lib/admission/schema";
import { SelectField, TextField } from "../fields";

const LEGEND = "mb-4 w-full border-b pb-2 text-sm font-semibold text-foreground";

export function AcademicStep() {
  const { control } = useFormContext<AdmissionFormValues>();
  const gradeType = useWatch({ control, name: "gradeType" });
  const course = useWatch({ control, name: "course" });
  const earlyEntry = ["Nursery", "LKG", "UKG"].includes(course);
  const required = !earlyEntry;
  const isCgpa = gradeType === "CGPA";

  return (
    <div className="space-y-8">
      {earlyEntry && (
        <p className="rounded-xl border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
          Previous school and result details are optional for Nursery, LKG, and UKG applicants.
        </p>
      )}
      <fieldset className="min-w-0">
        <legend className={LEGEND}>Previous institution</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="previousSchool" label="Previous school / college" placeholder="Name of institution" className="sm:col-span-2" required={required} />
          <SelectField name="qualification" label="Previous qualification" options={QUALIFICATIONS} required={required} />
          <TextField name="board" label="Board / University" placeholder="e.g. CBSE" required={required} />
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={LEGEND}>Result</legend>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <TextField name="passingYear" label="Passing year" inputMode="numeric" maxLength={4} placeholder="e.g. 2025" required={required} />
          <div className="grid items-start gap-3 min-[420px]:grid-cols-[130px_1fr]">
            <SelectField name="gradeType" label="Grade type" options={GRADE_TYPES} required={required} placeholder="Type" />
            <TextField
              name="score"
              label={isCgpa ? "CGPA" : "Percentage"}
              inputMode="decimal"
              placeholder={isCgpa ? "e.g. 8.4" : "e.g. 82.5"}
              hint={isCgpa ? "Between 3 and 10" : "Between 33 and 100"}
              required={required}
            />
          </div>
        </div>
      </fieldset>
    </div>
  );
}