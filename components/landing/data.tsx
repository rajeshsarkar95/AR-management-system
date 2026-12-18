import type { ReactNode } from "react";

type Props = {
  eyebrow: string;
  children: ReactNode;
  dark?: boolean;
  center?: boolean;
};

export default function Heading({ eyebrow, children, dark, center }: Props) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : ""}>
      <p className={`flex items-center gap-3 text-xs font-bold uppercase tracking-[0.25em] ${center ? "justify-center" : ""} ${dark ? "text-[#E5CB91]" : "text-[#1765B5]"}`}>
        <span aria-hidden className="h-px w-10 bg-[#D6B56F]" />{eyebrow}
      </p>
      <h2 className={`mt-5 font-display text-4xl leading-[1.12] md:text-5xl ${dark ? "text-white" : "text-[#142D4D]"}`}>{children}</h2>
    </div>
  );
}
