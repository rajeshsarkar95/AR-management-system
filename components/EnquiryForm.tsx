"use client";

import * as React from "react";
import { useMemo, useState } from "react";
import {
  CalendarDays, CheckCircle2, ChevronRight, GraduationCap, Loader2,
  Mail, MapPin, MessageSquareText, Phone, UploadCloud, UserRound,
} from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { site } from "@/lib/site";

const endpoint =
  process.env.NEXT_PUBLIC_ENQUIRY_ENDPOINT?.trim() ||
  `${API_BASE_URL}/admissions/enquiries`;

const classes = ["Nursery / KG", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const sessions = [site.session, "2027–28"];

type FormDataState = {
  studentName: string; dateOfBirth: string; gender: string; classApplying: string;
  previousSchool: string; academicSession: string; fatherName: string; motherName: string;
  guardianName: string; phone: string; whatsappNumber: string; email: string;
  address: string; city: string; state: string; pinCode: string;
  admissionType: string; message: string;
};
const initial: FormDataState = {
  studentName: "", dateOfBirth: "", gender: "", classApplying: "", previousSchool: "",
  academicSession: site.session, fatherName: "", motherName: "", guardianName: "",
  phone: "", whatsappNumber: "", email: "", address: "", city: "", state: "", pinCode: "",
  admissionType: "New Admission", message: "",
};

export default function EnquiryForm() {
  const [form, setForm] = useState(initial);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  const errors = useMemo(() => {
    const next: Record<string, string> = {};
    if (!form.studentName.trim()) next.studentName = "Student full name is required.";
    if (!form.dateOfBirth) next.dateOfBirth = "Date of birth is required.";
    else if (new Date(form.dateOfBirth) >= new Date()) next.dateOfBirth = "Enter a valid past date.";
    if (!form.gender) next.gender = "Please select gender.";
    if (!form.classApplying) next.classApplying = "Please select a class.";
    if (!form.academicSession) next.academicSession = "Please select a session.";
    if (!form.fatherName.trim()) next.fatherName = "Father's name is required.";
    if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, ""))) next.phone = "Enter a valid 10-digit Indian mobile number.";
    if (form.whatsappNumber && !/^[6-9]\d{9}$/.test(form.whatsappNumber.replace(/\D/g, ""))) next.whatsappNumber = "Enter a valid 10-digit WhatsApp number.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email address.";
    if (!form.address.trim()) next.address = "Full address is required.";
    if (!form.city.trim()) next.city = "City is required.";
    if (!form.state.trim()) next.state = "State is required.";
    if (!/^\d{6}$/.test(form.pinCode)) next.pinCode = "Enter a valid 6-digit PIN code.";
    if (file && file.size > 5 * 1024 * 1024) next.reportCard = "File must be 5 MB or smaller.";
    if (file && !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(file.type)) next.reportCard = "Use PDF, JPG, PNG or WEBP.";
    return next;
  }, [form, file]);

  const set = (key: keyof FormDataState, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };
  const touch = (key: string) => setTouched((current) => ({ ...current, [key]: true }));
  const fieldError = (key: string) => touched[key] ? errors[key] : undefined;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(Object.fromEntries(Object.keys(errors).map((key) => [key, true])));
    if (Object.keys(errors).length) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => body.append(key, value));
      if (file) body.append("reportCard", file);
      const response = await fetch(endpoint, { method: "POST", body });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message || "Unable to submit your enquiry.");
      setReference(json.data?.referenceNumber || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit your enquiry.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass = "field rounded-lg border border-slate-200 bg-white px-3 text-slate-900";
  const labelClass = "text-[13px] font-bold text-slate-700";

  if (reference) return (
    <div className="rounded-[1.75rem] bg-warm p-6 text-center sm:p-10">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 className="size-8" /></span>
      <h3 className="mt-5 font-display text-3xl text-navy">Thank you for your enquiry</h3>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">Our admission team will contact you shortly.</p>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Reference number</p>
      <p className="mt-1 text-xl font-bold text-navy">{reference}</p>
      <a href="/" className="btn btn-royal mt-7">Return to homepage</a>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="overflow-hidden rounded-[1.75rem] bg-warm text-ink shadow-[0_24px_70px_-35px_rgba(16,39,71,.55)]">
      <div className="border-b border-slate-200 px-5 py-6 sm:px-8">
        <p className="label text-[#7A5F28]">Admissions {site.session}</p>
        <h3 className="mt-2 font-display text-3xl text-navy sm:text-4xl">Admission Enquiry</h3>
        <p className="mt-2 text-sm text-slate-600">Complete the form and our admissions team will contact you.</p>
      </div>
      <div className="space-y-8 p-5 sm:p-8">
        <Section icon={UserRound} title="Student Information">
          <Field label="Student Full Name *" name="studentName" error={fieldError("studentName")}><input className={inputClass} value={form.studentName} onChange={(e) => set("studentName", e.target.value)} onBlur={() => touch("studentName")} /></Field>
          <Field label="Date of Birth *" name="dateOfBirth" error={fieldError("dateOfBirth")}><input type="date" max={new Date().toISOString().slice(0, 10)} className={inputClass} value={form.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} onBlur={() => touch("dateOfBirth")} /></Field>
          <Field label="Gender *" name="gender" error={fieldError("gender")}><select className={inputClass} value={form.gender} onChange={(e) => set("gender", e.target.value)} onBlur={() => touch("gender")}><option value="">Select gender</option>{["Male","Female","Other"].map((v) => <option key={v}>{v}</option>)}</select></Field>
          <Field label="Applying for Class *" name="classApplying" error={fieldError("classApplying")}><select className={inputClass} value={form.classApplying} onChange={(e) => set("classApplying", e.target.value)} onBlur={() => touch("classApplying")}><option value="">Select class</option>{classes.map((v) => <option key={v}>{v}</option>)}</select></Field>
          <Field label="Previous School Name" name="previousSchool"><input className={inputClass} value={form.previousSchool} onChange={(e) => set("previousSchool", e.target.value)} /></Field>
          <Field label="Academic Session *" name="academicSession" error={fieldError("academicSession")}><select className={inputClass} value={form.academicSession} onChange={(e) => set("academicSession", e.target.value)} onBlur={() => touch("academicSession")}><option value="">Select session</option>{sessions.map((v) => <option key={v}>{v}</option>)}</select></Field>
        </Section>
        <Section icon={Phone} title="Parent / Guardian">
          <Field label="Father's Name *" name="fatherName" error={fieldError("fatherName")}><input className={inputClass} value={form.fatherName} onChange={(e) => set("fatherName", e.target.value)} onBlur={() => touch("fatherName")} /></Field>
          <Field label="Mother's Name" name="motherName"><input className={inputClass} value={form.motherName} onChange={(e) => set("motherName", e.target.value)} /></Field>
          <Field label="Guardian Name" name="guardianName"><input className={inputClass} value={form.guardianName} onChange={(e) => set("guardianName", e.target.value)} /></Field>
          <Field label="Mobile Number *" name="phone" error={fieldError("phone")}><input inputMode="tel" maxLength={10} className={inputClass} value={form.phone} onChange={(e) => set("phone", e.target.value.replace(/\D/g, ""))} onBlur={() => touch("phone")} /></Field>
          <Field label="WhatsApp Number" name="whatsappNumber" error={fieldError("whatsappNumber")}><input inputMode="tel" maxLength={10} className={inputClass} value={form.whatsappNumber} onChange={(e) => set("whatsappNumber", e.target.value.replace(/\D/g, ""))} onBlur={() => touch("whatsappNumber")} /></Field>
          <Field label="Email Address" name="email" error={fieldError("email")}><input type="email" className={inputClass} value={form.email} onChange={(e) => set("email", e.target.value)} onBlur={() => touch("email")} /></Field>
        </Section>
        <Section icon={MapPin} title="Address">
          <div className="sm:col-span-2"><Field label="Full Address *" name="address" error={fieldError("address")}><textarea className={`${inputClass} min-h-24 py-3`} value={form.address} onChange={(e) => set("address", e.target.value)} onBlur={() => touch("address")} /></Field></div>
          <Field label="City *" name="city" error={fieldError("city")}><input className={inputClass} value={form.city} onChange={(e) => set("city", e.target.value)} onBlur={() => touch("city")} /></Field>
          <Field label="State *" name="state" error={fieldError("state")}><input className={inputClass} value={form.state} onChange={(e) => set("state", e.target.value)} onBlur={() => touch("state")} /></Field>
          <Field label="PIN Code *" name="pinCode" error={fieldError("pinCode")}><input inputMode="numeric" maxLength={6} className={inputClass} value={form.pinCode} onChange={(e) => set("pinCode", e.target.value.replace(/\D/g, ""))} onBlur={() => touch("pinCode")} /></Field>
        </Section>
        <Section icon={GraduationCap} title="Additional Information">
          <Field label="Admission Type" name="admissionType"><select className={inputClass} value={form.admissionType} onChange={(e) => set("admissionType", e.target.value)}><option>New Admission</option><option>Transfer</option></select></Field>
          <div className="sm:col-span-2"><Field label="Additional Message" name="message"><textarea className={`${inputClass} min-h-24 py-3`} value={form.message} onChange={(e) => set("message", e.target.value)} /></Field></div>
          <div className="sm:col-span-2">
            <label className={`${labelClass} block`}>Previous School Report Card (Optional)</label>
            <label className="mt-2 flex min-h-24 cursor-pointer items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-4 transition hover:border-royal">
              <UploadCloud className="size-7 shrink-0 text-royal" />
              <span className="text-sm text-slate-600">{file ? file.name : "Choose PDF, JPG, PNG or WEBP (max 5 MB)"}</span>
              <input className="sr-only" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
            {fieldError("reportCard") && <p className="mt-1 text-xs text-red-600">{fieldError("reportCard")}</p>}
          </div>
        </Section>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
        <button disabled={busy} type="submit" className="btn btn-royal w-full justify-between disabled:opacity-60">
          <span>{busy ? "Submitting enquiry…" : "Submit Admission Enquiry"}</span>
          {busy ? <Loader2 className="size-5 animate-spin" /> : <ChevronRight className="size-5" />}
        </button>
      </div>
    </form>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof UserRound; title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-4 flex items-center gap-2 text-lg font-bold text-navy"><Icon className="size-5 text-royal" />{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Field({ label, name, error, children }: { label: string; name: string; error?: string; children: React.ReactNode }) {
  const child = React.isValidElement<{ id?: string }>(children)
    ? React.cloneElement(children, { id: name })
    : children;
  return (
    <div>
      <label htmlFor={name} className="block text-[13px] font-bold text-slate-700">{label}</label>
      <div onBlur={() => undefined} className="mt-1.5 [&_.field]:h-12 [&_.field]:w-full [&_.field]:border [&_.field]:border-slate-200 [&_.field]:bg-white [&_.field]:px-3 [&_.field]:text-sm [&_.field]:outline-none [&_.field]:focus:border-royal [&_.field]:focus:ring-2 [&_.field]:focus:ring-royal/10">
        {child}
      </div>
      {error && <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
}
