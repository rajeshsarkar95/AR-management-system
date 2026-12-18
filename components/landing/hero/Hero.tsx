import HeroContent from "./HeroContent";
import HeroMedia from "./HeroMedia";
import ScrollCue from "./ScrollCue";
import TrustStrip from "./TrustStrip";

export default function Hero() {
  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative isolate flex flex-col overflow-hidden bg-navy pt-[9.5rem] font-[family-name:var(--font-header-body)] text-white md:pt-[10.5rem] xl:pt-[12.5rem] lg:min-h-[max(76svh,36rem,calc(48.34vw+7.25rem))] xl:min-h-[max(76svh,44rem,calc(48.34vw+8.25rem))]"
    >
      <HeroMedia />

      {/* soft light and the school-doorway arch */}
      <div aria-hidden className="pointer-events-none absolute -left-48 top-1/4 -z-10 h-[34rem] w-[34rem] rounded-full bg-[#2B5A99]/25 blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute bottom-0 right-[6%] -z-0 hidden h-[62%] w-[26rem] rounded-t-full border border-b-0 border-[#C6A66B]/30 lg:block" />

      <div className="relative z-10 mx-auto flex w-full max-w-[120rem] flex-1 items-center px-4 sm:px-6 lg:px-8 lg:pb-6">
        <HeroContent />
        <ScrollCue />
      </div>

      <TrustStrip />
    </section>
  );
}
