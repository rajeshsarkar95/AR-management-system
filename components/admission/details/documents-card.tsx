"use client";

import * as React from "react";
import { Eye, FileCheck2, FileImage, FileText, FileX2, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DOCUMENT_KEYS, DOCUMENT_META } from "@/lib/admission/constants";
import { fileSrc } from "@/lib/admission/api";
import { formatFileSize } from "@/lib/admission/format";
import type { FileMeta } from "@/lib/admission/schema";
import type { Application } from "@/lib/admission/types";
import { InfoCard } from "./info-grid";

export function DocumentsCard({ app }: { app: Application }) {
  const [preview, setPreview] = React.useState<{ label: string; file: FileMeta } | null>(null);

  const rows: { key: string; label: string; required: boolean; file: FileMeta | null }[] = [
    { key: "photo", label: "Student Photograph", required: true, file: app.photo },
    ...DOCUMENT_KEYS.map((k) => ({
      key: k,
      label: DOCUMENT_META[k].label,
      required: DOCUMENT_META[k].required && !(["Nursery", "LKG", "UKG"].includes(app.course) && k === "marksheet"),
      file: app[k],
    })),
  ];

  const required = rows.filter((r) => r.required);
  const provided = required.filter((r) => r.file).length;
  const missing = required.length - provided;

  function open(label: string, file: FileMeta) {
    const href = fileSrc(file);
    if (href && file.type.startsWith("image/")) setPreview({ label, file });
    else if (href) window.open(href, "_blank", "noopener,noreferrer");
    else toast.info("No file attached", { description: "Only the details were saved for this document. Edit the application and upload the file again." });
  }

  return (
    <>
      <InfoCard title="Uploaded Documents" icon={Paperclip}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">
            <strong className="font-semibold tabular-nums text-foreground">{provided} of {required.length}</strong> required documents provided
          </span>
          <span className={`text-xs font-medium ${missing ? "text-destructive" : "text-muted-foreground"}`}>
            {missing ? `${missing} missing` : "All required documents are in"}
          </span>
        </div>
        <ul className="divide-y overflow-hidden rounded-xl border">
          {rows.map(({ key, label, required, file }) => {
            const isImage = file?.type.startsWith("image/");
            const Icon = !file ? FileX2 : isImage ? FileImage : FileText;
            return (
              <li key={key} className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${file ? "bg-accent text-accent-foreground" : "border border-dashed bg-muted/50 text-muted-foreground"}`}>
                    <Icon aria-hidden className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium">
                      {label}
                      {!required && <span className="ml-2 text-xs font-normal text-muted-foreground">(optional)</span>}
                    </div>
                    <div className="truncate text-xs text-muted-foreground" title={file?.name}>
                      {file ? `${file.name} · ${formatFileSize(file.size)}` : "Not provided"}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 pl-[52px] sm:pl-0">
                  {file ? (
                    <>
                      <Badge variant="default">
                        <FileCheck2 aria-hidden /> Uploaded
                      </Badge>
                      <Button variant="outline" size="sm" className="no-print" aria-label={`View ${label}`} onClick={() => open(label, file)}>
                        <Eye aria-hidden /> View
                      </Button>
                    </>
                  ) : (
                    <Badge variant={required ? "destructive" : "secondary"}>{required ? "Missing" : "Not submitted"}</Badge>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </InfoCard>
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="rounded-2xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold tracking-tight">{preview?.label}</DialogTitle>
            <DialogDescription className="break-all">{preview ? `${preview.file.name} · ${formatFileSize(preview.file.size)}` : ""}</DialogDescription>
          </DialogHeader>
          {preview && fileSrc(preview.file) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fileSrc(preview.file)} alt={preview.label} className="max-h-[60vh] w-full rounded-xl border bg-muted object-contain p-2" />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}