"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";

const ease = [0.22, 1, 0.36, 1] as const;

/* A gold rule that draws itself once, when scrolled into view. Position and size come from className. */
export function GoldLine({ className = "", delay = 0 }: { className?: string; delay?: number }) {
  return (
    <motion.span
      aria-hidden
      className={`block h-px origin-left bg-[#C6A66B] motion-reduce:!transform-none ${className}`}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 1.1, delay, ease }}
    />
  );
}

/* A photograph that eases from slightly enlarged to its natural size. */
export function Settle({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="absolute inset-0 motion-reduce:!transform-none"
      initial={{ scale: 1.08 }}
      whileInView={{ scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 1.6, ease }}
    >
      {children}
    </motion.div>
  );
}
