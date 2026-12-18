import Image from "next/image";
import { ArrowDown, GraduationCap, Shapes, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { site } from "@/lib/site";
import { Reveal } from "../Motion";
import { GoldLine, Settle } from "./Accents";

const type = "font-[family-name:var(--font-header-body)]";
const serif = "font-[family-name:var(--font-header-display)] font-medium";
const container = "mx-auto max-w-[120rem] px-4 sm:px-6 lg:px-8";
const heading = `${serif} leading-[1.06] tracking-[-0.015em] text-balance`;
const headingSize = "text-[clamp(2.25rem,9vw,4rem)] lg:text-[clamp(2.5rem,3.9vw,3.75rem)]";
const easing = "ease-[cubic-bezier(0.22,1,0.36,1)]";
/* A deeper gold for small text on light backgrounds, so it stays legible. */
const eyebrow = "flex items-center gap-4 text-[12px] font-semibold uppercase tracking-[0.24em] text-[#7A5F28]";

type Stat = { label: string; value?: string | number | null };

export function Stats() {
  const all: readonly Stat[] = site.stats;
  /* Only filled-in figures are shown (0 counts). With none, the band stays hidden. */
  const stats = all.filter((s) => String(s.value ?? "").trim() !== "");
  if (!stats.length) return null;

  return (
    <section aria-label="School at a glance" className={`${type} border-y border-[#C6A66B]/30 bg-white`}>
      {/* Two per row on small screens, one band on large. A lone last figure stays centred. */}
      <dl className={`${container} flex flex-wrap justify-center gap-y-8 py-10 lg:flex-nowrap lg:py-12`}>
        {stats.map((s, i) => (
          <Reveal
            key={s.label}
            delay={i * 0.08}
            className="relative flex min-w-0 basis-1/2 flex-col-reverse items-center justify-end px-3 text-center before:absolute before:inset-y-1 before:left-0 before:w-px before:bg-[#C6A66B]/60 max-lg:odd:before:hidden lg:basis-0 lg:grow lg:px-6 lg:first:before:hidden"
          >
            <dt className="mt-3 max-w-48 text-[11px] font-semibold uppercase leading-relaxed tracking-[0.18em] text-[#102747]/70">{s.label}</dt>
            <dd className={`${serif} max-w-full break-words text-[clamp(2.5rem,5.5vw,4.75rem)] leading-none tracking-[-0.02em] text-[#102747] tabular-nums lining-nums`}>
              {s.value}
            </dd>
          </Reveal>
        ))}
      </dl>
    </section>
  );
}

const aims = [
  { title: "Our vision", text: "Capable, kind and confident young people, ready to contribute to their community." },
  { title: "Our mission", text: "Sound teaching, steady discipline and opportunities for every child to discover their strengths." },
];

export function About() {
  const zoom = `object-cover transition-transform duration-[1200ms] ${easing} group-hover:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none`;

  return (
    <section id="about" aria-labelledby="about-title" className={`${type} scroll-mt-20 overflow-hidden bg-warm py-16 text-[#102747] sm:py-20 lg:py-28`}>
      <div className={`${container} grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 xl:gap-20`}>
        <Reveal className="relative mx-auto w-full max-w-xl pb-14 pr-8 sm:pb-20 sm:pr-20 lg:pr-12 xl:pr-20">
          <div aria-hidden className="absolute -top-3 bottom-8 -left-2 right-12 rounded-t-full border border-[#C6A66B]/60 sm:-top-5 sm:-left-5 sm:bottom-14 sm:right-28 lg:right-20 xl:right-28" />
          <div className="group relative aspect-[4/5] overflow-hidden rounded-t-full bg-mist shadow-[0_40px_70px_-45px_rgba(16,39,71,0.5)]">
            <Settle>
              <Image src={site.images.about.src} alt={site.images.about.alt} fill sizes="(min-width: 1024px) 40vw, (min-width: 640px) 31rem, 85vw" className={zoom} />
            </Settle>
          </div>
          <div className="group absolute bottom-0 right-0 aspect-[5/4] w-[52%] border-[6px] border-warm bg-warm shadow-[0_30px_50px_-25px_rgba(16,39,71,0.5)] sm:border-[10px]">
            <div className="relative h-full overflow-hidden bg-mist">
              <Settle>
                <Image src={site.images.aboutInset.src} alt={site.images.aboutInset.alt} fill sizes="(min-width: 1024px) 22vw, (min-width: 640px) 17rem, 45vw" className={zoom} />
              </Settle>
              <span aria-hidden className="pointer-events-none absolute inset-2 border border-[#C6A66B]/80" />
            </div>
          </div>
        </Reveal>

        <div className="mx-auto w-full max-w-xl lg:max-w-[40rem]">
          <div id="our-institution" className="scroll-mt-28">
            <Reveal>
              <p className={eyebrow}>
                <GoldLine className="w-10 shrink-0" />
                About Our School
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 id="about-title" className={`${heading} ${headingSize} mt-6`}>
                <span className="block">Inspiring Excellence,</span>{" "}
                <em className="block text-[#8A6D32]">
                  Building{" "}
                  <span className="relative inline-block">
                    Character.
                    <GoldLine delay={0.5} className="absolute inset-x-0 -bottom-1" />
                  </span>
                </em>
              </h2>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="mt-7 max-w-[34rem] text-pretty text-[17px] leading-[1.8] text-[#102747]/80 xl:text-lg">
                At {site.name}, learning is about more than marks. We want children to read widely, think clearly, speak with confidence and treat others with respect.
              </p>
            </Reveal>
          </div>

          {/* One column where the text column is narrow (1024px), two where there is room. */}
          <dl id="vision-mission" className="mt-10 grid scroll-mt-28 gap-8 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {aims.map((a, i) => (
              <Reveal key={a.title} delay={i * 0.12} className="relative border-t border-[#102747]/15 pt-6">
                <dt className={`${serif} text-[1.75rem] italic leading-tight`}>
                  <GoldLine delay={0.3 + i * 0.12} className="absolute -top-px left-0 w-14" />
                  {a.title}
                </dt>
                <dd className="mt-3 text-pretty text-[15px] leading-[1.8] text-[#102747]/80">{a.text}</dd>
              </Reveal>
            ))}
          </dl>

          {/* Native disclosure: works from the keyboard and without JavaScript. The height transition applies only where the browser supports it. */}
          <Reveal delay={0.1}>
            <details className="group mt-10 [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-clip [&::details-content]:opacity-0 [&::details-content]:[transition:height_.5s_ease,opacity_.5s_ease,content-visibility_.5s_allow-discrete] motion-reduce:[&::details-content]:[transition:none] [&[open]::details-content]:h-auto [&[open]::details-content]:opacity-100">
              <summary className="group/button inline-flex min-h-14 cursor-pointer list-none items-center gap-5 bg-navy py-2 pl-7 pr-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-white transition-colors duration-300 hover:bg-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8A6D32] [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">Discover Our Story</span>
                <span className="hidden group-open:inline">Close Our Story</span>
                <span aria-hidden className="grid h-10 w-10 place-items-center border border-[#C6A66B]/60 text-[#C6A66B] transition-colors duration-300 group-hover/button:bg-[#C6A66B] group-hover/button:text-[#102747] group-focus-visible/button:bg-[#C6A66B] group-focus-visible/button:text-[#102747]">
                  <ArrowDown strokeWidth={1.25} className="h-4 w-4 transition-transform duration-500 group-open:rotate-180 motion-reduce:transition-none" />
                </span>
              </summary>
              <div className="pt-4">
                <div className="space-y-5 border-l-2 border-[#C6A66B] bg-mist p-6 sm:p-8">
                  <p className={`${serif} text-pretty text-[1.4rem] leading-[1.5]`}>A school day here is meant to balance study with activity: lessons that build strong basics, time to create and play, and routines that teach responsibility.</p>
                  <p className="text-pretty leading-[1.85] text-[#102747]/80">We see parents as partners. Visit us, meet the teachers and ask how your child would be supported.</p>
                </div>
              </div>
            </details>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

const reasons: readonly { icon: LucideIcon; title: string; text: string }[] = [
  { icon: GraduationCap, title: "Experienced Educators", text: "Teachers who explain patiently, set clear expectations and know their students." },
  { icon: Users, title: "Student-Centred Learning", text: "Lessons that invite questions and make room for different ways of learning." },
  { icon: Shapes, title: "Holistic Development", text: "Academics alongside sport, art, speaking and life skills." },
  { icon: ShieldCheck, title: "Safe Learning Environment", text: "A respectful, orderly campus where children can feel at ease." },
];

export function Why() {
  return (
    <section aria-labelledby="why-title" className={`${type} bg-deep py-16 text-white sm:py-20 lg:py-28`}>
      <div className={`${container} grid gap-12 lg:grid-cols-[.75fr_1.25fr] lg:gap-14 xl:gap-20`}>
        <div className="lg:sticky lg:top-32 lg:self-start">
          <GoldLine className="w-14" />
          <Reveal>
            <h2 id="why-title" className={`${heading} ${headingSize} mt-6`}>
              Why choose <em className="block text-[#D9BD85]">{site.name.replace("A.R. ", "A.R.\u00a0")}?</em>
            </h2>
            <p className="mt-6 max-w-sm text-[17px] leading-[1.8] text-white/70">Four commitments that guide how we work with every child.</p>
          </Reveal>
        </div>

        <ul className="border-b border-white/15">
          {reasons.map((r, i) => (
            <li key={r.title} className="group relative border-t border-white/15">
              <span aria-hidden className={`absolute inset-x-0 -top-px h-px origin-left scale-x-0 bg-[#C6A66B] transition-transform duration-700 ${easing} group-hover:scale-x-100 motion-reduce:transition-none`} />
              <Reveal delay={i * 0.08}>
                <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-4 py-8 sm:gap-x-8 lg:py-10 xl:grid-cols-[2.75rem_minmax(0,.8fr)_minmax(0,1fr)] xl:items-center">
                  <r.icon aria-hidden strokeWidth={1} className="row-span-2 mt-1 h-8 w-8 text-[#C6A66B] xl:row-span-1 xl:mt-0" />
                  <h3 className={`${serif} text-balance text-[1.6rem] leading-[1.2] transition-colors duration-500 group-hover:text-[#E2CB9B] xl:text-[1.85rem]`}>{r.title}</h3>
                  <p className="mt-3 max-w-md text-pretty text-[15px] leading-[1.8] text-white/75 xl:mt-0">{r.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}