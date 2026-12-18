"use client";
import { motion, useReducedMotion } from "framer-motion";

export default function ScrollCue() {
  const reduced = useReducedMotion();
  return (
    <a
      href="#about"
      className="absolute bottom-6 right-10 hidden flex-col items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.3em] text-white/80 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2CB9B] lg:flex [@media(max-height:720px)]:hidden"
    >
      Scroll
      <span aria-hidden className="relative block h-14 w-px overflow-hidden bg-white/25">
        <motion.span
          className="absolute inset-x-0 top-0 h-1/2 bg-[#E2CB9B]"
          animate={reduced ? undefined : { y: ["-100%", "200%"] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        />
      </span>
    </a>
  );
}
