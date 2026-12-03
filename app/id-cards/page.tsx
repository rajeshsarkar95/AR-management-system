"use client";

import { useMemo, useRef, useState } from "react";
import clsx from "clsx";
import AppLayout from "@/components/layout/AppLayout";
import StudentWorkspace from "@/components/students/StudentWorkspace";
import { RosterList } from "@/components/id-card/RosterList";
import { StudentForm } from "@/components/id-card/StudentForm";
import { SchoolInfoForm } from "@/components/id-card/SchoolInfoForm";
import { BulkImport } from "@/components/id-card/BulkImport";
import { Toolbar } from "@/components/id-card/Toolbar";
import { IDCardRenderer } from "@/components/id-card/TemplateRegistry";
import { CardGrid } from "@/components/id-card/CardGrid";
import { exportSheetsToPdf, exportSingleCardToPdf, printNode } from "@/lib/export";
import { sampleStudents } from "@/lib/sample-data";
import { defaultSchoolInfo, emptyStudent, Student, TemplateId, CodeType } from "@/lib/types";

type Mode = "single" | "bulk";

export default function IdCardsPage() {
  const [students, setStudents] = useState<Student[]>(sampleStudents);
  const [selectedId, setSelectedId] = useState<string | null>(sampleStudents[0]?.id ?? null);
  const [school, setSchool] = useState(defaultSchoolInfo);
  const [templateId, setTemplateId] = useState<TemplateId>("modern");
  const [codeType, setCodeType] = useState<CodeType>("qr");
  const [side, setSide] = useState<"front" | "back">("front");
  const [mode, setMode] = useState<Mode>("single");
  const [isExporting, setIsExporting] = useState(false);

  const printRef = useRef<HTMLDivElement>(null);
  const singleFrontRef = useRef<HTMLDivElement>(null);
  const singleBackRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => students.find((s) => s.id === selectedId) ?? null,
    [students, selectedId]
  );

  const updateSelected = (next: Student) => {
    setStudents((prev) => prev.map((s) => (s.id === next.id ? next : s)));
  };

  const addStudent = () => {
    const s = emptyStudent();
    setStudents((prev) => [...prev, s]);
    setSelectedId(s.id);
    setMode("single");
  };

  const removeStudent = (id: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleImport = (imported: Student[]) => {
    setStudents((prev) => [...prev, ...imported]);
    setMode("bulk");
  };

  const handlePrint = () => printNode();

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      if (mode === "single" && selected && singleFrontRef.current) {
        await exportSingleCardToPdf(
          singleFrontRef.current,
          `${selected.name || "student"}-id-card.pdf`,
          singleBackRef.current
        );
      } else if (printRef.current) {
        await exportSheetsToPdf(printRef.current, "student-id-cards.pdf");
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <AppLayout
      title="Student ID Card Studio"
      subtitle="Design, generate, and print ID cards — one at a time or in bulk."
    >
      <StudentWorkspace>
        <div className="id-card-studio space-y-4">
        <div className="no-print flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <p className="text-sm font-semibold text-slate-900">Card workspace</p>
            <p className="mt-0.5 text-xs text-slate-500">Choose a workflow, customize details, and review the card before printing.</p>
          </div>
          <div className="grid w-full grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 sm:w-auto">
            {(["single", "bulk"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                aria-pressed={mode === m}
                className={clsx(
                  "min-h-10 rounded-lg px-4 py-2 text-sm font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2",
                  mode === m
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {m === "single" ? "Single card" : "Bulk & print"}
              </button>
            ))}
          </div>
        </div>

        <div className="no-print">
          <Toolbar
            templateId={templateId}
            onTemplateChange={setTemplateId}
            codeType={codeType}
            onCodeTypeChange={setCodeType}
            side={side}
            onSideChange={setSide}
            onPrint={handlePrint}
            onDownloadPdf={handleDownloadPdf}
            isExporting={isExporting}
          />
        </div>

        {mode === "single" ? (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <aside className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:col-span-3">
              <RosterList
                students={students}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onAdd={addStudent}
                onRemove={removeStudent}
              />
            </aside>

            <section className="no-print space-y-4 xl:col-span-5">
              {selected ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                  <div className="mb-4 border-b border-slate-100 pb-3">
                    <h2 className="text-sm font-semibold text-slate-900">Student details</h2>
                    <p className="mt-1 text-xs text-slate-500">Personal information shown on the ID card.</p>
                  </div>
                  <StudentForm student={selected} onChange={updateSelected} />
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  Select a student from the roster, or add a new one.
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4 border-b border-slate-100 pb-3">
                  <h2 className="text-sm font-semibold text-slate-900">School information</h2>
                  <p className="mt-1 text-xs text-slate-500">These details are shared across generated cards.</p>
                </div>
                <SchoolInfoForm school={school} onChange={setSchool} />
              </div>

              <BulkImport onImport={handleImport} />
            </section>

            <section className="xl:col-span-4">
              <div className="flex min-h-[300px] flex-col items-center gap-5 rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-4 shadow-sm sm:p-6 xl:sticky xl:top-6">
                <div className="no-print flex w-full items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Live preview</h2>
                    <p className="mt-0.5 text-xs text-slate-500">Front and back card sides</p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">Preview</span>
                </div>
                {selected ? (
                  <div id="print-root" className="flex w-full flex-col items-center gap-4">
                    <IDCardRenderer
                      ref={singleFrontRef}
                      templateId={templateId}
                      student={selected}
                      school={school}
                      side="front"
                      codeType={codeType}
                    />
                    <IDCardRenderer
                      ref={singleBackRef}
                      templateId={templateId}
                      student={selected}
                      school={school}
                      side="back"
                      codeType={codeType}
                    />
                  </div>
                ) : (
                  <p className="py-16 text-sm text-slate-500">Nothing to preview yet.</p>
                )}
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <BulkImport onImport={handleImport} />
            </div>
            <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <RosterList
                students={students}
                selectedId={selectedId}
                onSelect={(id) => {
                  setSelectedId(id);
                  setMode("single");
                }}
                onAdd={addStudent}
                onRemove={removeStudent}
              />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-100/70 p-3 sm:p-5">
              <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Bulk card preview</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {students.length} card{students.length === 1 ? "" : "s"} · {side} side · 8 per sheet
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 sm:hidden">
                    Swipe horizontally to review the full print sheet.
                  </p>
                </div>
              </div>
              <CardGrid
                ref={printRef}
                students={students}
                school={school}
                templateId={templateId}
                codeType={codeType}
                side={side}
              />
            </div>
          </div>
        )}
        </div>
      </StudentWorkspace>
    </AppLayout>
  );
}