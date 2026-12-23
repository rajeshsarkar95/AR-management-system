"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { ACADEMIC_SESSIONS, ADMISSION_TYPES, SCHOOL_CLASSES, SCHOOL_DEPARTMENT } from "@/lib/admission/constants";
import type { AdmissionFormValues } from "@/lib/admission/schema";
import { SelectField } from "../fields";

const LEGEND = "mb-4 w-full border-b pb-2 text-sm font-semibold text-foreground";

export function CourseStep() {
  const { control, setValue } = useFormContext<AdmissionFormValues>();
  const course = useWatch({ control, name: "course" });
  const classOptions = course && !SCHOOL_CLASSES.includes(course as (typeof SCHOOL_CLASSES)[number])
    ? [...SCHOOL_CLASSES, course]
    : SCHOOL_CLASSES;

  return (
    <div className="space-y-8">
      <fieldset className="min-w-0">
        <legend className={LEGEND}>Enrollment</legend>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <SelectField name="session" label="Academic session" options={ACADEMIC_SESSIONS} />
          <SelectField name="admissionType" label="Admission type" options={ADMISSION_TYPES} />
        </div>
      </fieldset>
      
      <fieldset className="min-w-0">
        <legend className={LEGEND}>School class</legend>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <SelectField
            name="course"
            label="Class"
            options={classOptions}
            placeholder="Select a class"
            onValueChange={(value) => {
              setValue("department", SCHOOL_DEPARTMENT, { shouldDirty: true });
              setValue("term", value, { shouldDirty: true });
            }}
          />
        </div>
      </fieldset>
    </div>
  );
}