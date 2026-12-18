import { ArrowRight } from "lucide-react";
import { school } from "./header-data";

type Props = { className?: string; onClick?: () => void };

export default function AdmissionButton({ className = "", onClick }: Props) {
  return (
    <a
      href={school.admissions}
      onClick={onClick}
      className={`group relative inline-flex h-11 items-center justify-center gap-3 overflow-hidden whitespace-nowrap border border-[#C6A66B] bg-navy px-5 text-[13px] font-semibold tracking-[0.03em] text-white shadow-[inset_0_0_0_3px_#102747,inset_0_0_0_4px_rgba(198,166,107,0.28)] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-px hover:shadow-[inset_0_0_0_3px_#102747,inset_0_0_0_4px_rgba(198,166,107,0.75),0_10px_24px_-12px_rgba(0,0,0,0.6)] motion-reduce:transform-none ${className}`}
    >
      Apply for Admission
      <ArrowRight
        aria-hidden
        strokeWidth={1.5}
        className="h-4 w-4 text-[#C6A66B] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
      />
    </a>
  );
}
