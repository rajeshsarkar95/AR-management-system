"use client";
import { ChevronDown } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import MegaMenu from "./MegaMenu";
import { menu } from "./header-data";

type Props = {
  openMenu: string | null;
  active: string;
  onOpen: (label: string | null) => void;
  onHover: (label: string | null) => void;
};

export default function DesktopNavigation({ openMenu, active, onOpen, onHover }: Props) {
  return (
    <nav aria-label="Main" className="hidden h-full xl:block">
      <ul className="flex h-full items-stretch gap-4 2xl:gap-7">
        {menu.map((item) => {
          const expanded = openMenu === item.label;
          const current = active === item.href;
          const line = `pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left bg-[#C6A66B] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            current || expanded ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
          }`;
          const text = `whitespace-nowrap text-[13.5px] font-medium tracking-[0.01em] transition-colors hover:text-white ${
            current || expanded ? "text-white" : "text-white/80"
          }`;

          return (
            <li
              key={item.label}
              className="flex"
              onPointerEnter={(e) => e.pointerType === "mouse" && onHover(item.links ? item.label : null)}
            >
              <div className="group relative flex items-center">
                <a
                  href={item.href}
                  onClick={() => onOpen(null)}
                  aria-current={current ? "location" : undefined}
                  className={`${text} flex h-full items-center`}
                >
                  {item.label}
                </a>
                {item.links && (
                  <button
                    type="button"
                    data-menu-toggle={item.label}
                    aria-expanded={expanded}
                    aria-controls={expanded ? "mega-menu" : undefined}
                    aria-label={`${item.label} submenu`}
                    onClick={() => onOpen(expanded ? null : item.label)}
                    className="grid h-8 w-5 place-items-center text-white/55 hover:text-white"
                  >
                    <ChevronDown
                      aria-hidden
                      strokeWidth={1.5}
                      className={`h-3.5 w-3.5 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
                    />
                  </button>
                )}
                <span aria-hidden className={line} />
              </div>
              {/* Follows its toggle in the DOM, so Tab moves straight into the panel. */}
              <AnimatePresence>
                {expanded && item.links && <MegaMenu id="mega-menu" group={item} onNavigate={() => onOpen(null)} />}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
