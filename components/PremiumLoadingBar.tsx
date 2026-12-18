"use client";

import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function PremiumLoadingBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const previousLocation = useRef(`${pathname}?${searchParams.toString()}`);

  useEffect(() => {
    const nextLocation = `${pathname}?${searchParams.toString()}`;
    if (nextLocation === previousLocation.current) return;

    previousLocation.current = nextLocation;
    setVisible(true);
    setProgress(18);

    const timers = [
      window.setTimeout(() => setProgress(58), 120),
      window.setTimeout(() => setProgress(82), 380),
      window.setTimeout(() => setProgress(100), 620),
      window.setTimeout(() => setVisible(false), 820),
    ];

    return () => timers.forEach(window.clearTimeout);
  }, [pathname, searchParams]);

  useEffect(() => {
    const start = () => {
      setVisible(true);
      setProgress(20);
    };
    const finish = () => {
      setProgress(100);
      window.setTimeout(() => setVisible(false), 220);
    };

    window.addEventListener("beforeunload", start);
    window.addEventListener("load", finish);
    return () => {
      window.removeEventListener("beforeunload", start);
      window.removeEventListener("load", finish);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className="pointer-events-none fixed inset-0 z-[120]"
    >
      <div className="absolute left-0 top-0 h-[3px] w-full bg-[#C6A66B]/20">
        <div
          className="h-full bg-[#C6A66B] shadow-[0_0_12px_rgba(198,166,107,.85)] transition-[width] duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="absolute right-4 top-4 flex items-center gap-3 rounded-full border border-white/15 bg-[#102747]/95 px-3 py-2 text-white shadow-xl backdrop-blur-md sm:right-6 sm:top-6">
        <Image
          src="/images/ARPS_Public_School_logo.svg"
          alt=""
          width={32}
          height={32}
          className="size-8 rounded-full bg-white object-cover"
        />
        <span className="hidden pr-1 text-xs font-semibold tracking-wide sm:inline">Loading A.R. Public School</span>
      </div>
    </div>
  );
}
