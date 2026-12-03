"use client";

import clsx from "clsx";
import { Download, Loader2, Printer } from "lucide-react";
import { TEMPLATES } from "./TemplateRegistry";
import { CodeType, TemplateId } from "@/lib/types";

interface Props {
  templateId: TemplateId;
  onTemplateChange: (id: TemplateId) => void;
  codeType: CodeType;
  onCodeTypeChange: (t: CodeType) => void;
  side: "front" | "back";
  onSideChange: (s: "front" | "back") => void;
  onPrint: () => void;
  onDownloadPdf: () => void;
  isExporting: boolean;
}

export function Toolbar({
  templateId,
  onTemplateChange,
  codeType,
  onCodeTypeChange,
  side,
  onSideChange,
  onPrint,
  onDownloadPdf,
  isExporting,
}: Props) {
  return (
    <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="grid gap-5 xl:grid-cols-[1fr_auto] xl:items-end">
        <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:gap-x-6 md:gap-y-4">
          <div className="min-w-0">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Template</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Card template">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTemplateChange(t.id)}
              title={t.blurb}
              aria-pressed={templateId === t.id}
              className={clsx(
                "min-h-10 rounded-lg border px-3.5 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2",
                templateId === t.id
                  ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              {t.label}
            </button>
          ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:flex md:gap-6">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Card side</p>
              <div className="flex gap-2" role="group" aria-label="Card side">
                {(["front", "back"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onSideChange(s)}
                    aria-pressed={side === s}
                    className={clsx(
                      "min-h-10 rounded-lg border px-4 py-2 text-sm font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2",
                      side === s
                        ? "border-amber-600 bg-amber-600 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="id-card-code-type" className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Code
              </label>
              <select
                id="id-card-code-type"
                value={codeType}
                onChange={(e) => onCodeTypeChange(e.target.value as CodeType)}
                className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition hover:border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:min-w-36"
              >
                <option value="qr">QR code</option>
                <option value="barcode">Barcode</option>
                <option value="none">No code</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row xl:justify-end">
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <Printer size={16} aria-hidden="true" />
            Print
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isExporting}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
          >
            {isExporting ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
            {isExporting ? "Preparing PDF…" : "Download PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
