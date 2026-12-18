"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Mail, Phone, Plus, X } from "lucide-react";
import AdmissionButton from "./AdmissionButton";
import { menu, otherLinks, school } from "./header-data";

type Props = { active: string; onClose: () => void };

const ease = [0.22, 1, 0.36, 1] as const;

export default function MobileNavigation({ active, onClose }: Props) {
  const [section, setSection] = useState<string | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !dialog.current) return;
      const items = Array.from(
        dialog.current.querySelectorAll<HTMLElement>("a[href], button")
      ).filter((el) => getComputedStyle(el).visibility !== "hidden" && el.offsetParent !== null);
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      previous?.focus({ preventScroll: true });
    };
  }, [onClose]);

  const row = "flex min-h-[3.75rem] flex-1 items-center font-[family-name:var(--font-header-display)] text-[1.6rem]";

  return (
    <motion.div
      className="fixed inset-0 z-[60] xl:hidden"
      initial="closed"
      animate="open"
      exit="closed"
    >
      <motion.div
        aria-hidden
        onClick={onClose}
        variants={{ closed: { opacity: 0 }, open: { opacity: 1 } }}
        className="absolute inset-0 bg-[#071527]/65 backdrop-blur-sm"
      />
      <motion.div
        ref={dialog}
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        variants={{ closed: { x: "100%" }, open: { x: 0 } }}
        transition={{ duration: 0.5, ease }}
        className="school-night-bg absolute inset-y-0 right-0 flex w-full max-w-[26rem] flex-col text-white shadow-2xl"
      >
        <div className="flex h-[4.5rem] shrink-0 items-center justify-between border-b border-[#C6A66B]/30 px-5">
          <p className="text-[11px] tracking-[0.03em] text-[#E2CB9B] min-[360px]:text-[12px]">{school.tagline}</p>
          <button
            ref={close}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="-mr-2 grid h-11 w-11 shrink-0 place-items-center"
          >
            <X aria-hidden strokeWidth={1.25} className="h-6 w-6" />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto overscroll-contain px-5 py-2">
          <ul>
            {menu.map((item, i) => {
              const expanded = section === item.label;
              const panel = `mobile-section-${i}`;
              return (
                <li key={item.label} className="border-b border-white/10">
                  <div className="flex items-center">
                    {item.links ? (
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={panel}
                        onClick={() => setSection(expanded ? null : item.label)}
                        className={`${row} justify-between text-left ${active === item.href ? "text-[#E2CB9B]" : ""}`}
                      >
                        {item.label}
                        <Plus
                          aria-hidden
                          strokeWidth={1.25}
                          className={`h-5 w-5 text-[#C6A66B] transition-transform duration-300 ${expanded ? "rotate-45" : ""}`}
                        />
                      </button>
                    ) : (
                      <a
                        href={item.href}
                        onClick={onClose}
                        aria-current={active === item.href ? "location" : undefined}
                        className={`${row} ${active === item.href ? "text-[#E2CB9B]" : ""}`}
                      >
                        {item.label}
                      </a>
                    )}
                  </div>
                  {item.links && (
                    <motion.div
                      id={panel}
                      initial={false}
                      animate={expanded
                        ? { height: "auto", opacity: 1, visibility: "visible" }
                        : { height: 0, opacity: 0, transitionEnd: { visibility: "hidden" } }}
                      style={{ visibility: "hidden" }}
                      transition={{ duration: 0.35, ease }}
                      className="overflow-hidden"
                    >
                      <ul className="mb-4 border-l border-[#C6A66B]/50 pl-5">
                        {[{ label: `${item.label} overview`, href: item.href }, ...item.links].map((l) => (
                          <li key={l.label}>
                            <a
                              href={l.href}
                              onClick={onClose}
                              className="flex min-h-11 items-center text-[15px] text-white/80 hover:text-white"
                            >
                              {l.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </li>
              );
            })}
            {otherLinks.map((l) => (
              <li key={l.href} className="border-b border-white/10">
                <a href={l.href} onClick={onClose} className={row}>{l.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="shrink-0 space-y-3 border-t border-[#C6A66B]/30 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
          <a
            href="#enquiry"
            onClick={onClose}
            className="flex h-12 items-center justify-center rounded-md bg-gold text-[13px] font-bold text-navy transition-colors hover:bg-[#E2CB9B]"
          >
            Online Registration
          </a>
          <AdmissionButton onClick={onClose} className="!h-12 w-full" />
          {school.portal && (
            <a
              href={school.portal}
              onClick={onClose}
              className="flex h-12 items-center justify-center border border-white/35 text-[13px] font-semibold tracking-[0.03em]"
            >
              Parent Portal
            </a>
          )}
          {(school.phone || school.email) && (
            <div className="flex justify-center gap-6 text-[13px] text-white/75 [@media(max-height:700px)]:hidden">
              {school.phone && (
                <a className="flex min-h-11 items-center gap-2" href={`tel:${school.phone.replace(/[^+\d]/g, "")}`}>
                  <Phone aria-hidden className="h-4 w-4 text-[#C6A66B]" strokeWidth={1.5} /> Call us
                </a>
              )}
              {school.email && (
                <a className="flex min-h-11 items-center gap-2" href={`mailto:${school.email}`}>
                  <Mail aria-hidden className="h-4 w-4 text-[#C6A66B]" strokeWidth={1.5} /> Email us
                </a>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
