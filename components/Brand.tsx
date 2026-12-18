import Image from "next/image";
import { site } from "@/lib/site";

export default function Brand() {
  return (
    <span className="flex items-center gap-3">
      {site.logo ? (
        <Image src={site.logo} alt="" width={44} height={44} />
      ) : (
        <span aria-hidden className="grid h-12 w-10 place-items-center rounded-t-full bg-gold pt-2 font-display text-lg text-navy">AR</span>
      )}
      <span className="font-display text-xl leading-none">{site.name}</span>
    </span>
  );
}
