import { Mail, Phone } from "lucide-react";
import { school } from "./header-data";

export default function AnnouncementBar() {
  const { phone, email, session, admissions } = school;
  const link = "inline-flex h-10 items-center gap-2 text-white/75 transition-colors hover:text-white";

  return (
    <div className="h-10 border-b border-[#C6A66B]/25 bg-deep text-[12px] tracking-[0.04em]">
      <div className="mx-auto flex h-10 max-w-[120rem] items-center justify-center gap-6 px-4 sm:px-6 lg:justify-between lg:px-8">
        <a href={admissions} className="group inline-flex h-10 items-center gap-3 whitespace-nowrap">
          <span aria-hidden className="h-1.5 w-1.5 rotate-45 bg-[#C6A66B]" />
          <span className="text-white/90 group-hover:text-white">
            <span className="hidden sm:inline">Admission Open for Academic Session </span>
            <span className="sm:hidden">Admissions Open </span>
            <span className="font-semibold text-[#E2CB9B]">{session}</span>
          </span>
        </a>

        {(phone || email) && (
          <address className="hidden items-center gap-5 not-italic lg:flex">
            {phone && (
              <a className={link} href={`tel:${phone.replace(/[^+\d]/g, "")}`}>
                <Phone aria-hidden className="h-3.5 w-3.5 text-[#C6A66B]" strokeWidth={1.5} />
                {phone}
              </a>
            )}
            {phone && email && <span aria-hidden className="h-3.5 w-px bg-[#C6A66B]/45" />}
            {email && (
              <a className={link} href={`mailto:${email}`}>
                <Mail aria-hidden className="h-3.5 w-3.5 text-[#C6A66B]" strokeWidth={1.5} />
                {email}
              </a>
            )}
          </address>
        )}
      </div>
    </div>
  );
}
