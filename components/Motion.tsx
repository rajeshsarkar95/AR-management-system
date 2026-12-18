"use client";
import { MotionConfig, motion } from "framer-motion";

/** Scroll reveal. Only transforms (never opacity 0), so content is readable without JS. */
export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div className={className} initial={{ y: 18 }} whileInView={{ y: 0 }} viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}>
        {children}
      </motion.div>
    </MotionConfig>
  );
}

export function Float({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div className={className} animate={{ y: [0, -9, 0] }} transition={{ duration: 6, delay, repeat: Infinity, ease: "easeInOut" }}>
        {children}
      </motion.div>
    </MotionConfig>
  );
}
