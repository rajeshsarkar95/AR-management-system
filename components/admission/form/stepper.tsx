"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Lock } from "lucide-react";
import { FORM_STEPS } from "@/lib/admission/schema";
import { cn } from "@/lib/utils";

const spring = { type: "spring" as const, stiffness: 380, damping: 30 };

export function Stepper({
  current,
  furthest,
  onSelect,
}: {
  current: number;
  furthest: number;
  onSelect: (i: number) => void;
}) {
  const reduceMotion = useReducedMotion();
  const total = FORM_STEPS.length;
  const step = FORM_STEPS[current];
  const percent = Math.round(((current + 1) / total) * 100);
  const fillTransition = reduceMotion ? { duration: 0 } : { duration: 0.4, ease: "easeOut" as const };

  return (
    <>
      {/* Mobile: step header + tappable segmented progress */}
      <div className="md:hidden">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-primary uppercase">
              Step {current + 1} of {total}
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.id}
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
              >
                <h2 className="truncate text-base font-semibold text-foreground">{step.title}</h2>
                {step.description && <p className="truncate text-xs text-muted-foreground">{step.description}</p>}
              </motion.div>
            </AnimatePresence>
          </div>
          <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary tabular-nums">
            {percent}%
          </span>
        </div>

        <ol className="flex gap-1.5" aria-label="Admission form progress">
          {FORM_STEPS.map((s, i) => {
            const reachable = i <= furthest;
            const filled = i <= current;
            const visited = !filled && reachable;
            return (
              <li key={s.id} className="flex-1">
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => onSelect(i)}
                  aria-current={i === current ? "step" : undefined}
                  aria-label={`Step ${i + 1}: ${s.title}${i === current ? " (current)" : reachable ? "" : " (locked)"}`}
                  className="group block w-full rounded-full py-2 outline-none disabled:cursor-not-allowed"
                >
                  <span className="relative block h-1.5 overflow-hidden rounded-full bg-muted transition-[box-shadow] group-focus-visible:ring-[3px] group-focus-visible:ring-ring/40">
                    <motion.span
                      className={cn("absolute inset-0 origin-left rounded-full", visited ? "bg-primary/35" : "bg-primary")}
                      initial={false}
                      animate={{ scaleX: filled || visited ? 1 : 0 }}
                      transition={fillTransition}
                    />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Desktop */}
      <ol className="hidden items-start md:flex" aria-label="Admission form progress">
        {FORM_STEPS.map((s, i) => {
          const done = i < current || (i < furthest && i !== current);
          const active = i === current;
          const reachable = i <= furthest;
          const lineFilled = i <= current || i <= furthest;
          const status = active ? "current" : done ? "completed" : reachable ? "available" : "locked";

          return (
            <li key={s.id} className="relative flex flex-1 flex-col items-center">
              {i > 0 && (
                <span
                  aria-hidden
                  className="absolute top-5 right-[calc(50%+1.5rem)] left-[calc(-50%+1.5rem)] h-0.5 -translate-y-1/2 overflow-hidden rounded-full bg-border"
                >
                  <motion.span
                    className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-primary/70 to-primary"
                    initial={false}
                    animate={{ scaleX: lineFilled ? 1 : 0 }}
                    transition={fillTransition}
                  />
                </span>
              )}

              <button
                type="button"
                disabled={!reachable}
                onClick={() => onSelect(i)}
                aria-current={active ? "step" : undefined}
                aria-label={`Step ${i + 1}: ${s.title} (${status})`}
                className="group relative z-10 flex flex-col items-center gap-2.5 rounded-xl px-2 outline-none disabled:cursor-not-allowed"
              >
                <span className="relative flex size-10 items-center justify-center">
                  {/* Halo that glides between steps */}
                  {active && (
                    <motion.span
                      layoutId={reduceMotion ? undefined : "stepper-active-halo"}
                      transition={spring}
                      aria-hidden
                      className="absolute -inset-1 rounded-full bg-primary/15"
                    />
                  )}
                  <span
                    className={cn(
                      "relative flex size-10 items-center justify-center rounded-full border-2 bg-card text-sm font-semibold tabular-nums shadow-xs transition-all duration-200",
                      "group-focus-visible:ring-[3px] group-focus-visible:ring-ring/40",
                      active && "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/25",
                      !active && done && "border-primary/70 bg-primary/10 text-primary group-hover:border-primary group-hover:bg-primary/15",
                      !active && !done && reachable && "border-border text-foreground group-hover:border-primary/60 group-hover:text-primary",
                      !reachable && "border-dashed border-border bg-muted/50 text-muted-foreground/70",
                    )}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {done && !active ? (
                        <motion.span
                          key="check"
                          initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.4, opacity: 0 }}
                          transition={{ duration: 0.18 }}
                        >
                          <Check className="size-4" strokeWidth={3} aria-hidden />
                        </motion.span>
                      ) : !reachable ? (
                        <span key="locked" className="relative flex items-center justify-center">
                          <span className="group-hover:opacity-0 transition-opacity">{i + 1}</span>
                          <Lock className="absolute size-3.5 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                        </span>
                      ) : (
                        <motion.span key="num" initial={false} animate={{ scale: 1, opacity: 1 }}>
                          {i + 1}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </span>

                <span className="max-w-[11rem] text-center">
                  <span
                    className={cn(
                      "block text-[13px] leading-tight font-medium transition-colors",
                      active ? "text-foreground" : reachable ? "text-muted-foreground group-hover:text-foreground" : "text-muted-foreground/70",
                    )}
                  >
                    {s.title}
                  </span>
                  <span className="mt-0.5 hidden text-[11px] leading-snug text-muted-foreground/80 lg:block">{s.description}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}