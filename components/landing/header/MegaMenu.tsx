"use client";
import { motion } from "framer-motion";
import { otherLinks, school, type NavGroup } from "./header-data";

type Props = { id: string; group: NavGroup; onNavigate: () => void };

const ease = [0.22, 1, 0.36, 1] as const;

export default function MegaMenu({ id, group, onNavigate }: Props) {
  return (
    <motion.div
      id={id}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
      transition={{ duration: 0.35, ease }}
      className="absolute inset-x-0 top-full max-h-[calc(100dvh-100%)] overflow-y-auto border-t border-[#C6A66B]/40 bg-warm text-[#102747] shadow-[0_32px_48px_-28px_rgba(16,39,71,0.35)]"
    >
      <div className="mx-auto grid max-w-[120rem] grid-cols-[minmax(0,17rem)_1fr] gap-8 px-8 py-8">
        <div className="border-r border-[#102747]/10 pr-8">
          <p className="font-[family-name:var(--font-header-display)] text-[2rem] leading-tight">{group.label}</p>
          <p className="mt-2 text-sm leading-relaxed text-[#102747]/70">{group.intro}</p>
          <a
            href={group.href}
            onClick={onNavigate}
            className="mt-4 inline-block border-b border-[#C6A66B] pb-1 text-[13px] font-semibold"
          >
            View {group.label}
            <span className="sr-only"> overview</span>
          </a>
        </div>

        <ul className="grid grid-flow-col grid-cols-2 grid-rows-3 content-start gap-x-8 gap-y-1">
          {group.links?.map((l) => (
            <li key={l.label}>
              <a href={l.href} onClick={onNavigate} className="group block py-2">
                <span className="relative inline-block font-[family-name:var(--font-header-display)] text-[1.35rem] leading-snug after:absolute after:-bottom-0.5 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-[#C6A66B] after:transition-transform after:duration-500 after:ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:after:scale-x-100 group-focus-visible:after:scale-x-100">
                  {l.label}
                </span>
                <span className="mt-1 block text-[13px] text-[#102747]/65">{l.hint}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t border-[#102747]/10 bg-mist">
        <div className="mx-auto flex max-w-[120rem] justify-between gap-4 px-8 py-2 text-[12px] tracking-[0.04em] text-[#102747]/70">
          <p>{school.tagline}</p>
          {otherLinks.length > 0 && (
            <ul className="flex flex-wrap gap-6">
              {otherLinks.map((l) => (
                <li key={l.href}>
                  <a href={l.href} onClick={onNavigate} className="font-semibold hover:underline">{l.label}</a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </motion.div>
  );
}
