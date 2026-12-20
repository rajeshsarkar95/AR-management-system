"use client";
import { useRef } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { site } from "@/lib/site";


export default function HeroMedia() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);

  return (
    <div
      ref={ref}
      className="relative z-0 aspect-[3/2] w-full overflow-hidden bg-navy sm:aspect-[16/10] lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-1/2"
    >
      <motion.div className="absolute inset-0" style={reduced ? undefined : { y }}>
        <div className="absolute inset-0 bg-navy">
          <Image
            src={site.images.hero.src}
            alt={site.images.hero.alt}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-contain object-center"
          />
        </div>
      </motion.div>

      <div aria-hidden className="absolute inset-y-0 left-0 hidden w-16 bg-gradient-to-r from-navy to-transparent lg:block" />
    </div>
  );
}
