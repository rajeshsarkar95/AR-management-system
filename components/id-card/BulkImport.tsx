"use client";

import { useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { parseStudentsCsv, downloadCsvTemplate } from "@/lib/csv";
import { Student } from "@/lib/types";

interface Props {
  onImport: (students: Student[]) => void;
}

export function BulkImport({ onImport }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const { students, skippedRows, unrecognizedColumns } = parseStudentsCsv(text);

    if (students.length === 0) {
      setStatus("No valid rows found — check that a 'name' column is present.");
      return;
    }

    onImport(students);

    const notes = [`Imported ${students.length} student${students.length === 1 ? "" : "s"}.`];
    if (skippedRows > 0) notes.push(`${skippedRows} row(s) skipped (missing name).`);
    if (unrecognizedColumns.length > 0)
      notes.push(`Ignored unrecognized column(s): ${unrecognizedColumns.join(", ")}.`);
    setStatus(notes.join(" "));
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <FileSpreadsheet size={19} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">Bulk import from CSV</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Import multiple students at once. Use the template to match the supported columns.
            </p>
            <p className="mt-2 break-words text-[11px] leading-relaxed text-slate-500">
              Name, student ID, roll number, class, section, admission number, date of birth, blood group, guardian details, address, and validity.
            </p>
          </div>
        </div>
        <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:w-auto lg:shrink-0">
          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <Download size={15} aria-hidden="true" />
            Download template
          </button>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <Upload size={15} aria-hidden="true" />
            Upload CSV
          </button>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      {status && (
        <p role="status" aria-live="polite" className="mt-3 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
          {status}
        </p>
      )}
    </div>
  );
}
