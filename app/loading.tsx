import Image from "next/image";

export default function Loading() {
  return (
    <main
      role="status"
      aria-label="Loading A.R. Public School"
      className="fixed inset-0 z-[110] grid place-items-center bg-[#FAF8F3]"
      >
      <div className="flex flex-col items-center">
        <div className="relative">
          <div className="absolute inset-0 animate-ping rounded-full border border-[#C6A66B]/50" />
          <Image
            src="/images/ARPS_Public_School_logo.svg"
            alt="A.R. Public School"
            width={88}
            height={88}
            priority
            className="relative size-20 rounded-full bg-white object-cover shadow-[0_18px_45px_-20px_rgba(16,39,71,.65)] sm:size-22"
          />
        </div>
        <div className="mt-7 h-1 w-44 overflow-hidden rounded-full bg-[#102747]/10">
          <div className="h-full w-1/2 animate-[loading_1.1s_ease-in-out_infinite] rounded-full bg-[#C6A66B]"/>
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.22em] text-[#102747]/70">
          A.R. Public School
        </p>
      </div>
    </main>
  );
}
