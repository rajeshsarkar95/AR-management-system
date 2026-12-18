import { ArrowRight, Mail, MessageCircle, Phone } from "lucide-react";
import { site } from "@/lib/site";
import { Reveal } from "../Motion";
import FAQExplorer, { type FaqItem } from "./FAQExplorer";

const stages = site.stages.filter((stage) => stage.offered);
const listedStages = stages.map((stage) => `${stage.name} (${stage.classes})`).join(", ");
const facilities = site.facilities
  .map((facility) => `${facility.name}${facility.verified ? "" : " (to be confirmed)"}`)
  .join(", ");
const transportation = site.facilities.find((facility) => /transport/i.test(facility.name));
const publishedContact = [
  site.contact.phone && `phone ${site.contact.phone}`,
  site.contact.email && `email ${site.contact.email}`,
  site.contact.address && `address ${site.contact.address}`,
  site.contact.hours && `office hours ${site.contact.hours}`,
].filter(Boolean).join("; ");

const faqItems: readonly FaqItem[] = [
  {
    id: "admission-process",
    category: "Admissions",
    question: "What is the admission process?",
    answer:
      "The website does not publish a step-by-step admission policy. You can start with the admission enquiry form; the school office can confirm eligibility, required documents and the next steps.",
    action: { href: "#enquiry", label: "Open the admission enquiry form" },
  },
  {
    id: "available-classes",
    category: "Admissions",
    question: "Which classes are available?",
    answer: listedStages
      ? `The website lists ${listedStages}. Current openings for ${site.session} are not confirmed here, so please check availability with the school office.`
      : "Class information has not been published yet. Please contact the school office to ask which classes are available.",
  },
  {
    id: "admission-documents",
    category: "Admissions",
    question: "What documents are required?",
    answer:
      "A required-document checklist is not published on this website. Please ask the school office for the current list before applying.",
  },
  {
    id: "apply-for-admission",
    category: "Admissions",
    question: "How can I apply for admission?",
    answer:
      "Use the admission enquiry form on this page. It asks for a parent name, student name, class applying for and phone number. An enquiry is not a confirmed admission; the school must confirm availability and next steps.",
    action: { href: "#enquiry", label: "Go to the enquiry form" },
  },
  {
    id: "curriculum",
    category: "Academics",
    question: "What curriculum does the school follow?",
    answer:
      "The current website does not specify an education board or formal curriculum. Please contact the school for the authoritative curriculum details.",
  },
  {
    id: "teaching-methods",
    category: "Academics",
    question: "What teaching methods are used?",
    answer:
      "The website describes a step-by-step approach that includes practice, questions and revisiting ideas. For details about classroom practice in a particular class, please check with the school.",
  },
  {
    id: "student-evaluation",
    category: "Academics",
    question: "How are students evaluated?",
    answer:
      "Assessment methods and schedules are not published on this website. Please ask the school office for current information.",
  },
  {
    id: "transportation",
    category: "Facilities",
    question: "Does the school provide transportation?",
    answer: transportation
      ? transportation.verified
        ? "Transportation is listed in the school's facilities information. Contact the school to confirm routes, availability and any requirements."
        : "Transportation appears in the facilities list, but its availability is marked as unconfirmed. Please ask the school before making plans."
      : "Transportation details are not published on this website. Please contact the school office to confirm whether it is available.",
  },
  {
    id: "campus-facilities",
    category: "Facilities",
    question: "What facilities are available on campus?",
    answer: facilities
      ? `The website lists ${facilities}. Items marked “to be confirmed” have not been verified for current availability; please check with the school.`
      : "Campus facilities have not been listed on this website. Please contact the school for current information.",
  },
  {
    id: "extracurricular-activities",
    category: "Facilities",
    question: "Are extracurricular activities available?",
    answer:
      "The website mentions art, music, play and sport as part of a balanced education. Specific clubs, schedules and current availability are not published, so please confirm them with the school.",
  },
  {
    id: "contact-teachers",
    category: "Parents & Communication",
    question: "How can parents contact teachers?",
    answer:
      "A specific parent–teacher communication process is not published on this website. Use the Contact Us section to check for current school contact details.",
    action: { href: "#contact", label: "Contact the school" },
  },
  {
    id: "student-progress",
    category: "Parents & Communication",
    question: "How can parents track student progress?",
    answer:
      "The website does not describe a progress-tracking portal or reporting schedule. Please ask the school how updates are shared with parents.",
  },
  {
    id: "campus-visit",
    category: "Parents & Communication",
    question: "How can I schedule a campus visit?",
    answer:
      "No visit-booking system or visiting hours are published here. Please contact the school before visiting to confirm a suitable time.",
    action: { href: "#contact", label: "View contact information" },
  },
  {
    id: "fee-payment",
    category: "Fees & General Information",
    question: "What is the fee payment process?",
    answer:
      "Fee amounts, due dates and payment methods are not published on this website. Please contact the school office for current fee information.",
  },
  {
    id: "school-timings",
    category: "Fees & General Information",
    question: "What are the school timings?",
    answer:
      "School timings are not listed on this website. Please confirm the current schedule with the school office.",
  },
  {
    id: "contact-school",
    category: "Fees & General Information",
    question: "How can I contact the school?",
    answer: publishedContact
      ? `The website lists ${publishedContact}. You can also use the Contact Us section for available contact options.`
      : "Phone, email, address and office hours are not currently published on this website. Check the Contact Us section for any updated details.",
    action: { href: "#contact", label: "Go to Contact Us" },
  },
];

export default function FAQ() {
  const whatsappNumber = site.contact.whatsapp.replace(/\D/g, "");
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hello, I have a question about ${site.name}.`)}`
    : undefined;

  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="scroll-mt-24 bg-warm py-16 text-[#102747] sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[72rem] px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5F28] sm:text-xs">
            <span aria-hidden className="h-px w-8 bg-[#C6A66B]" />
            Parent Information
            <span aria-hidden className="h-px w-8 bg-[#C6A66B]" />
          </p>
          <h2
            id="faq-title"
            className="mt-4 text-balance font-display text-[clamp(2rem,6vw,3.5rem)] font-medium leading-[1.08] tracking-[-0.02em] text-[#102747]"
          >
            Frequently Asked Questions
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-[15px] leading-[1.75] text-[#102747]/70 sm:text-base">
            Everything parents need to know about {site.name}.
          </p>
        </Reveal>

        <FAQExplorer items={faqItems} />

        <Reveal delay={0.08}>
          <div className="relative mt-14 overflow-hidden rounded-xl border border-[#C6A66B]/35 bg-navy px-6 py-8 text-white sm:px-9 sm:py-9">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_90%_0%,rgba(198,166,107,0.2),transparent_48%)]"
            />
            <div className="relative grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div>
                <h3 className="font-display text-2xl leading-tight sm:text-3xl">
                  Still have questions?
                </h3>
                <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-white/75 sm:text-[15px]">
                  Contact the school directly to confirm details that are not listed here.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#contact"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-[#C6A66B]/65 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2CB9B] motion-reduce:transition-none"
                >
                  <MessageCircle aria-hidden strokeWidth={1.5} className="h-4 w-4 text-[#E2CB9B]" />
                  Contact Us
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </a>
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-[#C6A66B] px-5 text-[13px] font-semibold text-[#102747] transition-colors hover:bg-[#E2CB9B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2CB9B] motion-reduce:transition-none"
                  >
                    <MessageCircle aria-hidden strokeWidth={1.5} className="h-4 w-4" />
                    WhatsApp enquiry
                  </a>
                ) : (
                  <p className="flex min-h-12 max-w-56 items-center text-[12px] leading-relaxed text-white/65">
                    WhatsApp enquiries are not configured on this website yet.
                  </p>
                )}
              </div>
            </div>
            {(site.contact.phone || site.contact.email) && (
              <div className="relative mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/15 pt-4 text-[13px] text-white/75">
                {site.contact.phone && (
                  <a
                    href={`tel:${site.contact.phone.replace(/[^+\d]/g, "")}`}
                    className="inline-flex min-h-9 items-center gap-2 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2CB9B]"
                  >
                    <Phone aria-hidden className="h-4 w-4 text-[#E2CB9B]" />
                    {site.contact.phone}
                  </a>
                )}
                {site.contact.email && (
                  <a
                    href={`mailto:${site.contact.email}`}
                    className="inline-flex min-h-9 items-center gap-2 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2CB9B]"
                  >
                    <Mail aria-hidden className="h-4 w-4 text-[#E2CB9B]" />
                    {site.contact.email}
                  </a>
                )}
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
