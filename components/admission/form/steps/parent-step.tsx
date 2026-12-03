"use client";

import { Copy } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import type { AdmissionFormValues } from "@/lib/admission/schema";
import { TextField } from "../fields";

const LEGEND = "mb-4 w-full border-b pb-2 text-sm font-semibold text-foreground";

export function ParentStep() {
  const { getValues, setValue } = useFormContext<AdmissionFormValues>();

  return (
    <div className="space-y-8">
      <fieldset className="min-w-0">
        <legend className={LEGEND}>Parents</legend>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <TextField name="fatherName" label="Father's name" placeholder="Father's full name" />
          <TextField name="motherName" label="Mother's name" placeholder="Mother's full name" />
          <TextField name="parentOccupation" label="Parent occupation" placeholder="e.g. Business owner" className="sm:col-span-2" />
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className={LEGEND}>Guardian</legend>
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed bg-muted/50 px-4 py-3 text-sm sm:col-span-2">
            <span className="text-muted-foreground">Guardian same as father?</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setValue("guardianName", getValues("fatherName"), { shouldValidate: true, shouldDirty: true })}
            >
              <Copy aria-hidden /> Copy father&apos;s name
            </Button>
          </div>
          <TextField name="guardianName" label="Guardian name" placeholder="Guardian's full name" />
          <TextField name="guardianMobile" label="Guardian mobile number" inputMode="numeric" maxLength={10} placeholder="10-digit number" />
        </div>
      </fieldset>
    </div>
  );
}