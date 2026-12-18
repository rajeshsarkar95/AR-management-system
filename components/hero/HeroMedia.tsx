"use client";
import { useRef } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { site } from "@/lib/site";
import styles from "./hero.module.css";


export default function HeroMedia() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);

  return (
    <div
      ref={ref}
      className="relative z-0 aspect-[3/2] max-h-[20rem] w-full overflow-hidden bg-navy lg:absolute lg:right-0 lg:top-29 lg:max-h-none lg:w-[58%] xl:top-33"
    >
      <motion.div className="absolute inset-0" style={reduced ? undefined : { y }}>
        <div className={`absolute inset-0 ${styles.zoom}`}>
          <Image
            src={site.images.hero.src}
            alt={site.images.hero.alt}
            fill
            priority
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="object-contain object-center saturate-[0.9] contrast-[1.05]"
          />
        </div>
      </motion.div>

      {/* grade: cool navy shadows, a little warm light, and a clean blend into the text side */}
      <div aria-hidden className="absolute inset-0 bg-[#102747]/15 mix-blend-multiply" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,rgba(226,203,155,0.22),transparent_55%)] mix-blend-soft-light" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(16,39,71,0.55),transparent_35%,transparent_55%,#102747)] lg:bg-[linear-gradient(to_right,#102747,rgba(16,39,71,0.72)_20%,rgba(16,39,71,0.1)_55%,transparent)]" />
      <div aria-hidden className="absolute inset-0 hidden bg-[linear-gradient(to_bottom,rgba(16,39,71,0.65),transparent_30%,transparent_70%,rgba(16,39,71,0.85))] lg:block" />
    </div>
  );
}
