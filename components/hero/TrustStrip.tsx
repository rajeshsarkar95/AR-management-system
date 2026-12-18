import { BookOpen, GraduationCap, Lightbulb, Sprout } from "lucide-react";
import styles from "./hero.module.css";

/* Qualities only. Add figures here once the school has verified them. */
const items = [
  { label: "Excellence in Education", Icon: BookOpen },
  { label: "Holistic Development", Icon: Sprout },
  { label: "Experienced Educators", Icon: GraduationCap },
  { label: "Future-Ready Learning", Icon: Lightbulb },
];

export default function TrustStrip() {
  return (
    <div className={`relative border-t border-[#C6A66B]/35 bg-deep/80 backdrop-blur-md ${styles.rise}`} style={{ animationDelay: "0.4s" }}>
      <ul aria-label="What we stand for" className="mx-auto grid max-w-[120rem] grid-cols-2 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
        {items.map(({ label, Icon }) => (
          <li
            key={label}
            className="flex flex-col items-start gap-2 border-white/15 py-4 pr-3 even:border-l even:pl-5 [&:nth-child(-n+2)]:border-b sm:flex-row sm:items-center sm:gap-3 lg:justify-center lg:border-l lg:px-4 lg:py-5 lg:first:justify-start lg:first:border-l-0 lg:first:pl-0 lg:last:justify-end lg:last:pr-0 lg:[&:nth-child(-n+2)]:border-b-0"
          >
            <Icon aria-hidden strokeWidth={1.25} className="h-6 w-6 shrink-0 text-[#C6A66B]" />
            <span className="font-[family-name:var(--font-header-display)] text-[1.15rem] font-medium leading-tight xl:text-[1.3rem]">
              {label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
