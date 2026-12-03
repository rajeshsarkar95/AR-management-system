"use client";

import { SchoolInfo } from "@/lib/types";

interface Props {
  school: SchoolInfo;
  onChange: (next: SchoolInfo) => void;
}

const FIELDS: { key: keyof SchoolInfo; label: string }[] = [
  { key: "name", label: "School name" },
  { key: "tagline", label: "Tagline" },
  { key: "sessionLabel", label: "Session" },
  { key: "address", label: "Address" },
  { key: "phone", label: "Phone" },
  { key: "website", label: "Website" },
  { key: "signatureLabel", label: "Signatory title" },
];

export function SchoolInfoForm({ school, onChange }: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {FIELDS.map((f) => (
        <div key={f.key} className={f.key === "address" ? "sm:col-span-2" : ""}>
          <label htmlFor={`school-${f.key}`} className="mb-1.5 block text-xs font-semibold text-slate-700">{f.label}</label>
          <input
            id={`school-${f.key}`}
            value={school[f.key] as string}
            onChange={(e) => onChange({ ...school, [f.key]: e.target.value })}
            className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>
      ))}
    </div>
  );
}
