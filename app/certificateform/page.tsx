'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { Award, Building2, FileText, Save, Trash2 } from 'lucide-react';

interface CertificateData {
  certificateType: string;
  certificateNumber: string;
  studentName: string;
  studentId: string;
  parentName: string;
  dateOfBirth: string;
  className: string;
  section: string;
  academicSession: string;
  dateOfIssue: string;
  description: string;
  principalName: string;
  classTeacherName: string;
  schoolName: string;
  schoolAddress: string;
  schoolContact: string;
}
type TemplateFields = Pick<
  CertificateData,
  | 'certificateType'
  | 'description'
  | 'principalName'
  | 'classTeacherName'
  | 'schoolName'
  | 'schoolAddress'
  | 'schoolContact'
>;

interface Template {
  id: string;
  name: string;
  data: TemplateFields;
  updatedAt: string;
}

const TEMPLATE_KEYS: (keyof TemplateFields)[] = [
  'certificateType',
  'description',
  'principalName',
  'classTeacherName',
  'schoolName',
  'schoolAddress',
  'schoolContact',
];

const CERTIFICATE_TYPES = [
  'Bonafide Certificate',
  'Transfer Certificate',
  'Character Certificate',
  'Study Certificate',
  'Merit Certificate',
  'Participation Certificate',
  'Custom',
];

const STORAGE_KEY = 'certificate-templates';

const emptyForm: CertificateData = {
  certificateType: 'Bonafide Certificate',
  certificateNumber: '',
  studentName: '',
  studentId: '',
  parentName: '',
  dateOfBirth: '',
  className: '',
  section: '',
  academicSession: '',
  dateOfIssue: '',
  description: 'This is to certify that the above-named student is a bonafide student of this institution during the academic session mentioned above.',
  principalName: '',
  classTeacherName: '',
  schoolName: '',
  schoolAddress: '',
  schoolContact: '',
};
function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  'min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm shadow-slate-950/[0.02] placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100';

export default function CertificateForm() {
  const [form, setForm] = useState<CertificateData>(emptyForm);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setTemplates(JSON.parse(raw));
    } catch {
    }
  }, []);
  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  }, [templates]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2500);
  }
  function update<K extends keyof CertificateData>(key: K, value: CertificateData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }
  function applyTemplate(id: string) {
    setSelectedTemplateId(id);
    if (!id) return;
    const t = templates.find((tpl) => tpl.id === id);
    if (!t) return;
    setForm((prev) => ({ ...prev, ...t.data }));
    showToast(`Applied template "${t.name}"`);
  }
  function openSaveModal() {
    setTemplateName('');
    setSaveModalOpen(true);
  }
  function saveTemplate() {
    const name = templateName.trim();
    if (!name) return;
    const data = TEMPLATE_KEYS.reduce((acc, key) => {
      acc[key] = form[key];
      return acc;
    },{} as TemplateFields);
    const existing = templates.find(
      (t) => t.name.toLowerCase() === name.toLowerCase()
    );
    if (existing){
      setTemplates((prev)=>
        prev.map((t)=>
          t.id === existing.id
            ? {...t,data,updatedAt:new Date().toISOString() }
            : t
        )
      );
      showToast(`Updated template "${name}"`);
    } else {
      const newTemplate: Template = {
        id: crypto.randomUUID(),
        name,
        data,
        updatedAt: new Date().toISOString(),
      };
      setTemplates((prev) => [...prev, newTemplate]);
      setSelectedTemplateId(newTemplate.id);
      showToast(`Saved template "${name}"`);
    }
    setSaveModalOpen(false);
  }

  function deleteTemplate(id: string) {
    const t = templates.find((tpl) => tpl.id === id);
    setTemplates((prev) => prev.filter((tpl) => tpl.id !== id));
    if (selectedTemplateId === id) setSelectedTemplateId('');
    if (t) showToast(`Deleted template "${t.name}"`);
  }

  function resetForm() {
    setForm(emptyForm);
    setSelectedTemplateId('');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    console.log('Certificate submitted:', form);
    showToast('Certificate saved');
  }

  return (
    <AppLayout
      title="Certificate Generator"
      subtitle="Fill in the student and certificate details, or start from a saved template."
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end sm:justify-between sm:p-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">Reusable templates</p>
            <h2 className="mt-1 text-base font-semibold tracking-tight text-slate-900">Certificate setup</h2>
            <p className="mt-1 text-sm text-slate-500">Load a saved layout or save the current details for reuse.</p>
          </div>
          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-end">
            <label className="min-w-0 sm:min-w-56">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Saved templates</span>
              <select
                value={selectedTemplateId}
                onChange={(e) => applyTemplate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              >
                <option value="">Load a template…</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            {selectedTemplateId && (
              <button
                type="button"
                onClick={() => deleteTemplate(selectedTemplateId)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
              >
                <Trash2 size={16} aria-hidden="true" />
                Delete template
              </button>
            )}
            <button
              type="button"
              onClick={openSaveModal}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              <Save size={16} aria-hidden="true" />
              Save as template
            </button>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 xl:grid-cols-5 xl:gap-8">
          <div className="space-y-5 xl:col-span-3">
            <Section title="Certificate Details">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Certificate Type" required>
                  <select
                    className={inputClass}
                    value={form.certificateType}
                    onChange={(e) => update('certificateType', e.target.value)}
                    required
                  >
                    {CERTIFICATE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Certificate Number" required>
                  <input
                    className={inputClass}
                    value={form.certificateNumber}
                    onChange={(e) => update('certificateNumber', e.target.value)}
                    placeholder="e.g. CERT-2026-0142"
                    required
                  />
                </Field>
              </div>
            </Section>

            <Section title="Student Information">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Student Name" required>
                  <input
                    className={inputClass}
                    value={form.studentName}
                    onChange={(e) => update('studentName', e.target.value)}
                    placeholder="Full name"
                    required
                  />
                </Field>
                <Field label="Student ID / Admission Number" required>
                  <input
                    className={inputClass}
                    value={form.studentId}
                    onChange={(e) => update('studentId', e.target.value)}
                    placeholder="e.g. ADM-3021"
                    required
                  />
                </Field>
                <Field label="Father's / Mother's Name">
                  <input
                    className={inputClass}
                    value={form.parentName}
                    onChange={(e) => update('parentName', e.target.value)}
                    placeholder="Parent / guardian name"
                  />
                </Field>
                <Field label="Date of Birth">
                  <input
                    type="date"
                    className={inputClass}
                    value={form.dateOfBirth}
                    onChange={(e) => update('dateOfBirth', e.target.value)}
                  />
                </Field>
                <Field label="Class" required>
                  <input
                    className={inputClass}
                    value={form.className}
                    onChange={(e) => update('className', e.target.value)}
                    placeholder="e.g. 10"
                    required
                  />
                </Field>
                <Field label="Section">
                  <input
                    className={inputClass}
                    value={form.section}
                    onChange={(e) => update('section', e.target.value)}
                    placeholder="e.g. A"
                  />
                </Field>
                <Field label="Academic Session" required>
                  <input
                    className={inputClass}
                    value={form.academicSession}
                    onChange={(e) => update('academicSession', e.target.value)}
                    placeholder="e.g. 2025–2026"
                    required
                  />
                </Field>
                <Field label="Date of Issue" required>
                  <input
                    type="date"
                    className={inputClass}
                    value={form.dateOfIssue}
                    onChange={(e) => update('dateOfIssue', e.target.value)}
                    required
                  />
                </Field>
              </div>
            </Section>

            <Section title="Certificate Content" hint="Reusable — included when you save a template">
              <Field label="Certificate Description" required>
                <textarea
                  className={`${inputClass} min-h-[110px] resize-y`}
                  value={form.description}
                  onChange={(e) => update('description', e.target.value)}
                  placeholder="The statement printed on the certificate body…"
                  required
                />
              </Field>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Principal Name">
                  <input
                    className={inputClass}
                    value={form.principalName}
                    onChange={(e) => update('principalName', e.target.value)}
                    placeholder="Principal's full name"
                  />
                </Field>
                <Field label="Class Teacher Name">
                  <input
                    className={inputClass}
                    value={form.classTeacherName}
                    onChange={(e) => update('classTeacherName', e.target.value)}
                    placeholder="Class teacher's full name"
                  />
                </Field>
              </div>
            </Section>

            <Section title="School Information" hint="Reusable — included when you save a template">
              <div className="grid grid-cols-1 gap-4">
                <Field label="School Name" required>
                  <input
                    className={inputClass}
                    value={form.schoolName}
                    onChange={(e) => update('schoolName', e.target.value)}
                    placeholder="School / institution name"
                    required
                  />
                </Field>
                <Field label="School Address" required>
                  <input
                    className={inputClass}
                    value={form.schoolAddress}
                    onChange={(e) => update('schoolAddress', e.target.value)}
                    placeholder="Full postal address"
                    required
                  />
                </Field>
                <Field label="School Contact Information">
                  <input
                    className={inputClass}
                    value={form.schoolContact}
                    onChange={(e) => update('schoolContact', e.target.value)}
                    placeholder="Phone, email, or website"
                  />
                </Field>
              </div>
            </Section>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                <FileText size={16} aria-hidden="true" />
                Save Certificate
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
              >
                Clear Form
              </button>
            </div>
          </div>
          <div className="xl:col-span-2">
            <div className="space-y-3 xl:sticky xl:top-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Live preview</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Updates as you edit the certificate.</p>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Preview</span>
              </div>
              <CertificatePreview data={form} />
            </div>
          </div>
        </form>
      </div>
      {saveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-template-title"
            className="my-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                <Save size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 id="save-template-title" className="text-lg font-semibold tracking-tight text-slate-900">Save as template</h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Saves the certificate type, description, signatories, and school info for reuse.
                </p>
              </div>
            </div>
            <input
              autoFocus
              className={`${inputClass} mt-4`}
              aria-label="Template name"
              placeholder="Template name, e.g. Bonafide — Default"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && saveTemplate()}
            />
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSaveModalOpen(false)}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveTemplate}
                disabled={!templateName.trim()}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save size={15} aria-hidden="true" />
                Save
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div role="status" aria-live="polite" className="fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          {toast}
        </div>
      )}
    </AppLayout>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-5 flex flex-col gap-1 border-b border-slate-100 pb-3 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-slate-800">
          {title}
        </h2>
        {hint && <span className="text-xs leading-relaxed text-slate-500">{hint}</span>}
      </div>
      {children}
    </section>
  );
}
function CertificatePreview({ data }: { data: CertificateData }) {
  const formatDate = (value: string) => {
    if (!value) return '__________';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' });
  };
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-2 shadow-lg sm:p-3">
      <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full border-[18px] border-indigo-100/70" />
      <div className="relative overflow-hidden rounded-xl border-[3px] border-double border-indigo-900/70 bg-gradient-to-br from-white via-[#fffdf8] to-[#f7f2e8] p-2.5 sm:p-3.5">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-12 h-40 w-40 rounded-full border-[18px] border-amber-100/50" />
        <div className="relative border border-indigo-900/15 px-3 py-5 text-center sm:px-5 sm:py-6">
          <div className="mx-auto flex max-w-md items-center justify-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-amber-300 bg-amber-50 text-amber-700 shadow-sm">
              <Building2 size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0 text-left">
              <p className="break-words font-serif text-base font-bold uppercase tracking-wide text-indigo-950 sm:text-lg">
                {data.schoolName || 'School Name'}
              </p>
              <p className="mt-1 break-words text-xs leading-relaxed text-slate-600">
                {data.schoolAddress || 'School Address'}
              </p>
              {data.schoolContact && (
                <p className="mt-0.5 break-words text-xs text-slate-500">{data.schoolContact}</p>
              )}
            </div>
          </div>

          <div className="mx-auto my-5 flex max-w-md items-center gap-3">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-indigo-200" />
            <Award size={18} className="shrink-0 text-amber-600" aria-hidden="true" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-indigo-200" />
          </div>

          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-indigo-700">Official school document</p>
          <h1 className="mt-2 break-words font-serif text-xl font-bold uppercase leading-tight tracking-wide text-indigo-950 sm:text-2xl">
            {data.certificateType || 'Certificate'}
          </h1>
          <p className="mt-2 inline-flex max-w-full items-center rounded-full border border-indigo-100 bg-white/80 px-3 py-1 text-[11px] font-medium text-slate-600">
            <span className="truncate">Certificate No. {data.certificateNumber || '—'}</span>
          </p>

          <p className="mx-auto mt-5 max-w-md whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {data.description}
          </p>

          <div className="mx-auto mt-5 grid max-w-md grid-cols-1 gap-2 text-left sm:grid-cols-2">
            <PreviewRow label="Student name" value={data.studentName} />
            <PreviewRow label="Student ID" value={data.studentId} />
            <PreviewRow label="Parent / guardian" value={data.parentName} />
            <PreviewRow label="Date of birth" value={data.dateOfBirth ? formatDate(data.dateOfBirth) : ''} />
            <PreviewRow label="Class" value={data.className} />
            <PreviewRow label="Section" value={data.section} />
            <PreviewRow label="Academic session" value={data.academicSession} />
            <PreviewRow label="Date of issue" value={formatDate(data.dateOfIssue)} />
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 text-[11px] text-slate-600 sm:mt-10 sm:gap-8">
            <div className="min-w-0 text-center">
              <div className="mx-auto mb-2 h-8 w-full max-w-[8rem] border-b border-slate-400" />
              <p className="break-words font-semibold text-slate-800">{data.classTeacherName || 'Class Teacher'}</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-wide text-slate-500">Class Teacher</p>
            </div>
            <div className="min-w-0 text-center">
              <div className="mx-auto mb-2 h-8 w-full max-w-[8rem] border-b border-slate-400" />
              <p className="break-words font-semibold text-slate-800">{data.principalName || 'Principal'}</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-wide text-slate-500">Principal</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-indigo-100/80 bg-white/75 px-3 py-2">
      <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <span className="mt-0.5 block break-words text-xs font-semibold text-slate-800">{value || '—'}</span>
    </div>
  );
}