"use client";
import type { PointerEvent, ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";

export default function SpotlightCard({ children }:{ children:ReactNode}){
  
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const background = useMotionTemplate`radial-gradient(280px circle at ${x}px ${y}px, rgba(198,166,107,0.14), transparent 78%)`;

  function trackPointer(event: PointerEvent<HTMLDivElement>){
    if (event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    x.set(event.clientX - bounds.left);
    y.set(event.clientY - bounds.top);
  }

  return (
    <div
      onPointerMove={trackPointer}
      className="group/spotlight relative isolate overflow-hidden border border-gold/50 shadow-[0_30px_70px_-40px_rgba(0,0,0,0.55)]"
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500 group-hover/spotlight:opacity-100 motion-reduce:transition-none"
        style={{ background}}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
