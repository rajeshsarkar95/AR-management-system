"use client";

import { useRef } from "react";
import { useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api";

interface Props {
  value?: string;
  publicId?: string;
  onChange: (photo: { url: string; publicId: string } | undefined) => void;
  label?: string;
}

export function PhotoUpload({ value, publicId, onChange, label = "Photo" }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be under 5 MB.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.set("photo", file);
      if (publicId) body.set("replacePublicId", publicId);
      const result = await apiRequest<{
        data?: { url?: string; publicId?: string };
      }>("/id-card-photos", { method: "POST", body });
      if (!result.data?.url || !result.data.publicId) {
        throw new Error("The server did not return the uploaded photo.");
      }
      onChange({ url: result.data.url, publicId: result.data.publicId });
    } catch (uploadError: unknown) {
      setError(uploadError instanceof Error ? uploadError.message : "Photo upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!publicId) {
      onChange(undefined);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiRequest("/id-card-photos", {
        method: "DELETE",
        body: JSON.stringify({ publicId }),
      });
      onChange(undefined);
    } catch (removeError: unknown) {
      setError(removeError instanceof Error ? removeError.message : "Photo removal failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Student photo preview" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-400">
            <ImagePlus size={20} aria-hidden="true" />
            <span className="text-[10px] font-medium">No photo</span>
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className="text-xs text-slate-500">Use a clear portrait photo for the printed card.</p>
        <div className="mt-1 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100 disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {busy ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <ImagePlus size={14} aria-hidden="true" />}
            {busy ? "Uploading…" : "Upload photo"}
          </button>
          {value && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={busy}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
            >
              <Trash2 size={14} aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          disabled={busy}
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
      </div>
    </div>
  );
}
