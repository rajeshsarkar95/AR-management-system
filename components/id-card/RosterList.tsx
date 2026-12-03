"use client";

import clsx from "clsx";
import { Plus, Trash2 } from "lucide-react";
import { Student } from "@/lib/types";

interface Props {
  students: Student[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}

export function RosterList({ students, selectedId, onSelect, onAdd, onRemove }: Props) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-100 px-1 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Student roster</h2>
          <p className="mt-0.5 text-xs text-slate-500">{students.length} student{students.length === 1 ? "" : "s"}</p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
        >
          <Plus size={14} aria-hidden="true" />
          Add student
        </button>
      </div>
      <div className="max-h-[34rem] min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {students.map((s) => (
          <div
            key={s.id}
            className={clsx(
              "flex items-center gap-2 rounded-xl border p-2 transition",
              selectedId === s.id
                ? "border-slate-900 bg-slate-900 shadow-sm"
                : "border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50"
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(s.id)}
              aria-pressed={selectedId === s.id}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <span className={clsx(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                selectedId === s.id ? "bg-white/10 text-white" : "bg-blue-50 text-blue-700"
              )}>
                {(s.name.trim().charAt(0) || "?").toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className={clsx(
                  "block truncate text-sm font-semibold",
                  selectedId === s.id ? "text-white" : "text-slate-800"
                )}>
                  {s.name || "Untitled student"}
                </span>
                <span className={clsx(
                  "mt-0.5 block truncate text-xs",
                  selectedId === s.id ? "text-white/70" : "text-slate-500"
                )}>
                  {s.className || "No class"} {s.section && `· ${s.section}`} {s.rollNumber && `· Roll ${s.rollNumber}`}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove(s.id);
              }}
              aria-label={`Remove ${s.name || "student"} from roster`}
              title="Remove from roster"
              className={clsx(
                "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-1",
                selectedId === s.id
                  ? "border-white/15 text-white/80 hover:bg-white/10 hover:text-white"
                  : "border-transparent text-slate-400 hover:border-rose-100 hover:bg-rose-50 hover:text-rose-700"
              )}
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>
        ))}
        {students.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-200 px-3 py-8 text-center text-sm text-slate-500">
            No students yet — add one or import a CSV.
          </p>
        )}
      </div>
    </div>
  );
}
