"use client";
import { useFormContext, useWatch } from "react-hook-form";
import { GRADE_TYPES, QUALIFICATIONS } from "@/lib/admission/constants";
import type { AdmissionFormValues } from "@/lib/admission/schema";
import { SelectField, TextField } from "../fields";

const LEGEND = "mb-4 w-full border-b pb-2 text-sm font-semibold text-foreground";

export function AcademicStep() {
  const { control } = useFormContext<AdmissionFormValues>();
  const gradeType = useWatch({ control, name: "gradeType" });
  const isCgpa = gradeType === "CGPA";

  return (
    <div className="space-y-8">
      <fieldset className="min-w-0">
        <legend className={LEGEND}>Previous institution</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="previousSchool" label="Previous school / college" placeholder="Name of institution" className="sm:col-span-2" />
          <SelectField name="qualification" label="Previous qualification" options={QUALIFICATIONS} />
          <TextField name="board" label="Board / University" placeholder="e.g. CBSE" />
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={LEGEND}>Result</legend>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <TextField name="passingYear" label="Passing year" inputMode="numeric" maxLength={4} placeholder="e.g. 2025" />
          <div className="grid items-start gap-3 min-[420px]:grid-cols-[130px_1fr]">
            <SelectField name="gradeType" label="Grade type" options={GRADE_TYPES} required={false} placeholder="Type" />
            <TextField
              name="score"
              label={isCgpa ? "CGPA" : "Percentage"}
              inputMode="decimal"
              placeholder={isCgpa ? "e.g. 8.4" : "e.g. 82.5"}
              hint={isCgpa ? "Between 3 and 10" : "Between 33 and 100"}
            />
          </div>
        </div>
      </fieldset>
    </div>
  );
}