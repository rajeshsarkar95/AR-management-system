import { ArrowRight } from "lucide-react";
import { site } from "@/lib/site";
import styles from "./hero.module.css";

const ease = "duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]";
const button = `group inline-flex min-h-[3.25rem] items-center justify-center gap-3 px-7 text-[14px] font-semibold tracking-[0.02em] transition-colors ${ease} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2CB9B]`;

export default function HeroContent() {
  return (
    <div className="relative mt-4 w-full pb-10 lg:mt-0 lg:max-w-[42rem] lg:pb-0">
      <p className={`flex items-start gap-4 text-[11px] font-semibold uppercase leading-relaxed tracking-[0.2em] text-[#E2CB9B] sm:text-[12px] ${styles.rise}`}>
        <span aria-hidden className={`mt-[0.75em] h-px w-10 shrink-0 bg-[#C6A66B] ${styles.draw}`} />
        {/* each half stays whole, so narrow screens break between them */}
        <span>
          <span className="inline-block">Admissions Open</span>
          <span aria-hidden className="mx-2 hidden sm:inline">•</span>{" "}
          <span className="inline-block">Academic Session {site.session}</span>
        </span>
      </p>

      <h1
        id="hero-title"
        className={`mt-4 font-[family-name:var(--font-header-display)] text-[clamp(2.5rem,10.5vw,3.75rem)] font-medium leading-[1.02] tracking-[-0.015em] text-balance lg:text-[clamp(2.75rem,min(4.8vw,8svh),4.75rem)] ${styles.settle}`}
      >
        Where <em className="text-[#D9BD85]">Knowledge</em> Meets <em className="text-[#D9BD85]">Character,</em> And Dreams Become Reality.
      </h1>

      <p className={`mt-5 max-w-[32rem] text-[15px] leading-[1.65] text-white/85 sm:text-[16px] ${styles.rise}`} style={{ animationDelay: "0.15s" }}>
        At {site.name}, we nurture curious minds, build strong values, and empower every student with the knowledge, confidence, and skills to shape a brighter tomorrow.
      </p>

      <div className={`mt-6 flex flex-col gap-3 sm:flex-row sm:gap-4 ${styles.rise}`} style={{ animationDelay: "0.28s" }}>
        <a href="#admissions" className={`${button} bg-[#C6A66B] text-[#102747] hover:bg-[#E2CB9B]`}>
          Explore Admissions
          <ArrowRight aria-hidden strokeWidth={1.75} className={`h-4 w-4 transition-transform group-hover:translate-x-1.5 ${ease}`} />
        </a>
        <a href="#about" className={`${button} border border-white/40 text-white hover:border-white hover:bg-white hover:text-[#102747]`}>
          Discover Our School
        </a>
      </div>
    </div>
  );
}
