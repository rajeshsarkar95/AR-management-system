"use client";
import { useState } from "react";
import { site } from "@/lib/site";

const endpoint = process.env.NEXT_PUBLIC_ENQUIRY_ENDPOINT;
type Status = { ok: boolean; text: string } | null;

export default function EnquiryForm() {
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const classes = ["Nursery / KG", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const { whatsapp, email } = site.contact;
    const message = `Admission enquiry ${site.session}\nParent: ${data.parentName}\nStudent: ${data.studentName}\nClass: ${data.classApplying}\nPhone: ${data.phone}`;

    if (endpoint){
      setBusy(true);
      setStatus(null);
      try {
        const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        setStatus({ ok: true, text: "Enquiry submitted. The school will contact you on the number you gave."});
      } catch {
        setStatus({ ok: false, text: "Your enquiry was not sent. Check your connection and submit again, or contact the school directly." });
      } finally {
        setBusy(false);
      }
    } else if (whatsapp) {
      window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
      setStatus({ ok: true, text: "WhatsApp is opening with your enquiry. Press send there to deliver it." });
    } else if (email) {
      window.location.href = `mailto:${email}?subject=${encodeURIComponent("Admission enquiry")}&body=${encodeURIComponent(message)}`;
      setStatus({ ok: true, text: "Your email app is opening with the enquiry. Press send there to deliver it." });
    } else {
      setStatus({ ok: false, text: "Online enquiries are not switched on yet, so nothing was sent. Please visit the school office." });
    }
  }

  return (
    <form onSubmit={onSubmit} aria-labelledby="form-title" className="bg-warm p-5 text-ink sm:p-6">
      <h3 id="form-title" className="font-display text-3xl text-navy">Admission enquiry</h3>
      <p className="mt-2 text-sm">All fields are required.</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-bold">Parent Name
          <input className="field" name="parentName" autoComplete="name" required maxLength={80} />
        </label>
        <label className="text-sm font-bold">Student Name
          <input className="field" name="studentName" required maxLength={80} />
        </label>
        <label className="text-sm font-bold">Class Applying For
          <select className="field" name="classApplying" required defaultValue="">
            <option value="" disabled>Choose a class</option>
            {classes.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-sm font-bold">Phone Number
          <input className="field" name="phone" type="tel" inputMode="tel" autoComplete="tel" required pattern="(\+91[ \-]?)?[6-9][0-9]{4}[ \-]?[0-9]{5}" title="Enter a 10-digit mobile number" />
        </label>
      </div>
      <button type="submit" disabled={busy} className="btn btn-royal mt-6 w-full disabled:opacity-60">{busy ? "Submitting…" : "Submit Enquiry"}</button>
      <p role={status?.ok === false ? "alert" : "status"} className={`mt-3 text-sm font-semibold ${status?.ok ? "text-green-800" : "text-red-800"}`}>{status?.text}</p>
    </form>
  );
}
