"use client";

import { Student } from "@/lib/types";
import { PhotoUpload } from "./PhotoUpload";

interface Props {
  student: Student;
  onChange: (next: Student) => void;
}

const FIELDS: { key: keyof Student; label: string; placeholder: string }[] = [
  { key: "name", label: "Student name", placeholder: "Ananya Sharma" },
  { key: "studentId", label: "Student ID", placeholder: "GA-2026-0142" },
  { key: "rollNumber", label: "Roll number", placeholder: "14" },
  { key: "className", label: "Class", placeholder: "Grade 9" },
  { key: "section", label: "Section", placeholder: "B" },
  { key: "admissionNumber", label: "Admission number", placeholder: "ADM-3391" },
  { key: "dob", label: "Date of birth", placeholder: "DD/MM/YYYY" },
  { key: "bloodGroup", label: "Blood group", placeholder: "B+" },
  { key: "guardianName", label: "Guardian name", placeholder: "Rajesh Sharma" },
  { key: "guardianPhone", label: "Guardian phone", placeholder: "+91 98110 22334" },
  { key: "validThrough", label: "Valid through", placeholder: "06/2027" },
];

export function StudentForm({ student, onChange }: Props) {
  const set = (key: keyof Student, value: string) =>
    onChange({ ...student, [key]: value });

  return (
    <div className="space-y-5">
      <PhotoUpload
        value={student.photoUrl}
        publicId={student.photoPublicId}
        onChange={(photo) => onChange({
          ...student,
          photoUrl: photo?.url,
          photoPublicId: photo?.publicId,
        })}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key} className={f.key === "name" ? "sm:col-span-2" : ""}>
            <label htmlFor={`student-${f.key}`} className="mb-1.5 block text-xs font-semibold text-slate-700">
              {f.label}
            </label>
            <input
              id={`student-${f.key}`}
              value={student[f.key] as string}
              onChange={(e) => set(f.key, e.target.value)}
              placeholder={f.placeholder}
              className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        ))}
      </div>

      <div>
        <label htmlFor="student-address" className="mb-1.5 block text-xs font-semibold text-slate-700">Address</label>
        <textarea
          id="student-address"
          value={student.address}
          onChange={(e) => set("address", e.target.value)}
          placeholder="22 Lake View Colony, Meerut"
          rows={3}
          className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>
    </div>
  );
}
