import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { site } from "@/lib/site";
import { Reveal } from "../Motion";
import { GoldLine } from "./Accents";
import { GalleryGrid } from "./GalleryGrid";
import { approach, environment, journey, outcomes } from "./learning-content";

const easing = "ease-[cubic-bezier(0.22,1,0.36,1)]";
const zoom = `transition-transform duration-[1200ms] ${easing} group-hover:scale-[1.05] motion-reduce:transform-none motion-reduce:transition-none`;
const kicker = "text-[11px] font-semibold uppercase tracking-[0.2em] sm:text-xs";

function Header({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,.8fr)] lg:items-end lg:gap-12">
      <Reveal className="min-w-0">
        <p className={`${kicker} flex items-center gap-3 text-[#7A5F28]`}>
          <GoldLine className="w-9 shrink-0" />
          {eyebrow}
        </p>
        <h2 id={id} className="h2 mt-4 max-w-3xl text-balance text-navy">{title}</h2>
      </Reveal>
      <Reveal delay={0.1} className="max-w-md space-y-3 text-pretty text-[15.5px] leading-[1.75] text-[#102747]/80 sm:text-base lg:justify-self-end">
        {children}
      </Reveal>
    </div>
  );
}

/* ---------- Academics ---------- */

/* Full class names, so Tailwind can find them. Widths allow for the gap-4 between cards. */
const stageWidth: Record<number, string> = {
  1: "w-full max-w-md",
  2: "w-full sm:w-[calc((100%-1rem)/2)] lg:max-w-md",
  3: "w-full sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]",
  4: "w-full sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-3rem)/4)]",
};

const stageSizes: Record<number, string> = {
  1: "(min-width: 640px) 28rem, 100vw",
  2: "(min-width: 1024px) 28rem, (min-width: 640px) 50vw, 100vw",
  3: "(min-width: 1920px) 37.67rem, (min-width: 1024px) 31vw, (min-width: 640px) 50vw, 100vw",
  4: "(min-width: 1920px) 27.875rem, (min-width: 1024px) 23vw, (min-width: 640px) 50vw, 100vw",
};

export function Academics() {
  const stages = site.stages.filter((s) => s.offered);
  const count = stages.length;
  const columns = count <= 4 ? count : count === 7 || count === 8 ? 4 : 3;
  /* The stepped effect only suits a single row; across several rows cards would collide. */
  const stepped = count > 1 && count <= 4;

  return (
    <section id="academics" aria-labelledby="academics-title" className="overflow-hidden bg-warm">
      <div className="wrap py-16 sm:py-20 lg:py-24">
        <Header id="academics-title" eyebrow="Our Academic Journey" title="Academic Excellence, One Stage at a Time.">
          <p>Every stage of learning prepares the ground for the next, developing knowledge, confidence, curiosity and essential life skills.</p>
          <p className="border-l border-[#C6A66B] pl-4 text-[14px] leading-relaxed">Please ask the school office to confirm the classes open for admission this session.</p>
        </Header>

        {count > 0 ? (
          <ol className={`mt-10 flex flex-wrap justify-center gap-4 lg:mt-14 ${stepped ? "lg:pb-12" : ""}`}>
            {stages.map((s, i) => (
              <li key={s.name} className={`min-w-0 ${stageWidth[columns]} ${stepped && i % 2 ? "lg:translate-y-12" : ""}`}>
                <Reveal delay={i * 0.08} className="h-full">
                  <article className="group relative grid h-full min-w-0 overflow-hidden bg-deep text-white shadow-[0_24px_50px_-34px_rgba(16,39,71,0.8)]">
                    <div aria-hidden className="aspect-[4/5] [grid-area:1/1]" />
                    <Image src={s.image} alt={s.alt} fill sizes={stageSizes[columns]} className={`object-cover object-[50%_38%] ${zoom}`} />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#081A30] from-25% via-[#102747]/90 via-55% to-transparent" />
                    <div className="relative z-10 self-end p-6 pt-28 [grid-area:1/1] sm:p-7 sm:pt-32 lg:p-5 lg:pt-28 xl:p-6 xl:pt-32">
                      <p className="text-[11px] font-semibold uppercase leading-relaxed tracking-[0.16em] text-[#E2CB9B]">
                        {s.classes}{!s.verified && " (to be confirmed)"}
                      </p>
                      <div className="mt-2 flex items-end justify-between gap-3">
                        <h3 className="min-w-0 text-balance font-display text-[1.65rem] leading-[1.12] sm:text-[1.8rem] lg:text-[1.5rem] xl:text-[1.8rem]">{s.name}</h3>
                        <ArrowUpRight aria-hidden strokeWidth={1.25} className={`h-5 w-5 shrink-0 text-[#E2CB9B] transition-transform duration-500 ${easing} group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transform-none`} />
                      </div>
                      <span aria-hidden className={`mt-4 block h-px w-9 bg-[#C6A66B] transition-[width] duration-700 ${easing} group-hover:w-full motion-reduce:transition-none`} />
                      <p className="mt-3 text-pretty text-sm leading-[1.7] text-white/90">{s.text}</p>
                    </div>
                    <span aria-hidden className="pointer-events-none absolute inset-3 border border-white/35 transition-colors duration-500 group-hover:border-[#E2CB9B]/90" />
                  </article>
                </Reveal>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-10 border-y border-[#102747]/15 py-8 text-center">Class details will be published soon. Please contact the school office.</p>
        )}

        <div className="mt-20 grid gap-10 lg:mt-24 lg:grid-cols-3 lg:gap-0">
          {approach.map((a, i) => (
            <Reveal key={a.title} delay={i * 0.1} className="border-t border-[#C6A66B]/60 pt-6 lg:border-l lg:border-t-0 lg:px-8 lg:pt-0 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0">
              <h3 className="font-display text-[1.75rem] leading-tight text-navy">{a.title}</h3>
              <p className="mt-4 max-w-md text-pretty text-[15px] leading-[1.85] text-[#102747]/80">{a.text}</p>
            </Reveal>
          ))}
        </div>

        <div className="mt-20 lg:mt-24">
          <Reveal>
            <h3 className="font-display text-3xl text-navy sm:text-4xl">A Journey of Growth</h3>
            <p className="mt-3 max-w-xl leading-[1.8] text-[#102747]/80">Progress is gradual. Each step asks a little more of a child, with support that changes as they grow.</p>
          </Reveal>
          <ol className="mt-10 grid md:grid-cols-4">
            {journey.map((j, i) => (
              <li key={j.title} className="relative border-l border-[#C6A66B] pb-8 pl-7 last:pb-0 md:border-l-0 md:border-t md:pb-0 md:pl-0 md:pr-6 md:pt-7">
                <span aria-hidden className="absolute -left-[5px] top-2 h-[9px] w-[9px] rotate-45 bg-[#C6A66B] md:-top-[5px] md:left-0" />
                <Reveal delay={i * 0.1}>
                  <h4 className="font-display text-2xl text-navy">{j.title}</h4>
                  <p className="mt-2 max-w-xs text-pretty text-[14.5px] leading-[1.8] text-[#102747]/75">{j.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="bg-deep text-white">
        <div className="wrap grid gap-10 py-16 lg:grid-cols-[.7fr_1.3fr] lg:gap-16 lg:py-24">
          <Reveal>
            <GoldLine className="w-14" />
            <h3 className="mt-6 text-balance font-display text-3xl leading-tight sm:text-4xl">What good learning builds</h3>
            <p className="mt-4 max-w-sm leading-[1.8] text-white/75">Marks tell part of the story. These are the wider abilities a balanced education aims to develop.</p>
          </Reveal>
          <dl className="grid gap-x-10 sm:grid-cols-2">
            {outcomes.map((o, i) => (
              <Reveal key={o.title} delay={(i % 2) * 0.1} className="border-t border-white/15 py-6">
                <dt className="font-display text-2xl text-[#E2CB9B]">{o.title}</dt>
                <dd className="mt-2 text-pretty text-[14.5px] leading-[1.8] text-white/75">{o.text}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ---------- Facilities ---------- */

type Facility = {
  name: string;
  image: React.ComponentProps<typeof Image>["src"];
  verified: boolean;
  /* Optional: add to lib/site.ts once the school has confirmed the wording. */
  description?: string;
};

/* Each six-item group fills rows as 7+5, 4+4+4, and 12 columns. */
const spans = [7, 5, 4, 4, 4, 12];
const heights = ["lg:h-[30rem]", "lg:h-[30rem]", "lg:h-[22rem]", "lg:h-[22rem]", "lg:h-[22rem]", "lg:h-[26rem]"];
/* Tailwind cannot see class names assembled at run time, so each one is written out. */
const spanClasses: Record<number, string> = {
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  6: "lg:col-span-6",
  7: "lg:col-span-7",
  12: "lg:col-span-12",
};

function facilitySpan(i: number, total: number) {
  const remainder = total % spans.length;
  const position = i - (total - remainder);
  if (remainder === 1) {
    if (total === 1) return 12;
    if (i >= total - 2) return 6;
  }
  if (remainder === 3 && position === 2) return 12;
  if (remainder === 4 && position >= 2) return 6;
  return spans[i % spans.length];
}

/* On two-column screens, an odd last item takes the full row. */
const isAlone = (i: number, total: number) => i === total - 1 && total % 2 === 1;

function facilityImageSizes(i: number, total: number) {
  const span = facilitySpan(i, total);
  const tablet = Math.round((92 * span) / 12);
  return `(min-width: 1920px) ${(116 * span) / 12}rem, (min-width: 1024px) ${tablet}vw, (min-width: 640px) ${isAlone(i, total) ? "100vw" : "50vw"}, 100vw`;
}

function facilityHeight(i: number, total: number) {
  if (total % spans.length === 1 && total > 1 && i >= total - 2) return "lg:h-[26rem]";
  return heights[i % heights.length];
}

export function Facilities() {
  const facilities: readonly Facility[] = site.facilities;
  const total = facilities.length;

  return (
    <section id="facilities" aria-labelledby="facilities-title" className="bg-mist py-16 sm:py-20 lg:py-24">
      <div className="wrap">
        <Header id="facilities-title" eyebrow="A Place to Grow" title="Spaces to Learn, Create and Discover.">
          <p>Surroundings shape how children learn. Good spaces invite them to read quietly, test an idea, move freely and work side by side.</p>
        </Header>

        {total > 0 ? (
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:mt-12 lg:grid-cols-12 lg:gap-4">
            {facilities.map((f, i) => (
              <li key={f.name} className={`${spanClasses[facilitySpan(i, total)]} ${isAlone(i, total) ? "sm:col-span-2" : ""}`}>
                <Reveal delay={(i % 3) * 0.1}>
                  <figure className={`group relative h-80 overflow-hidden bg-navy ${facilityHeight(i, total)}`}>
                    <Image
                      src={f.image}
                      alt={`Illustration representing ${f.name.toLowerCase()}`}
                      fill
                      sizes={facilityImageSizes(i, total)}
                      className={`object-cover ${i === 5 ? "object-[72%_center]" : "object-top"} ${zoom}`}
                    />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#081A30]/95 via-[#102747]/65 via-45% to-transparent" />
                    <span aria-hidden className="pointer-events-none absolute inset-3 border border-white/0 transition-colors duration-500 group-hover:border-[#E2CB9B]/70" />
                    <figcaption className={`absolute inset-x-0 bottom-0 p-6 text-white transition-transform duration-500 lg:p-8 ${easing} group-hover:-translate-y-1 motion-reduce:transform-none motion-reduce:transition-none`}>
                      <span aria-hidden className={`mb-3 block h-px w-9 bg-[#E2CB9B] transition-[width] duration-500 ${easing} group-hover:w-20 motion-reduce:transition-none`} />
                      <span className="block text-balance font-display text-[1.65rem] leading-tight sm:text-3xl">{f.name}</span>
                      {f.description && <span className="mt-2 line-clamp-3 max-w-md text-[14px] leading-relaxed text-white/90">{f.description}</span>}
                      {!f.verified && <span className="mt-2 block text-[12px] leading-relaxed text-white/90 sm:text-[13px]">Please confirm availability with the school</span>}
                    </figcaption>
                  </figure>
                </Reveal>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 border-y border-[#102747]/15 py-8 text-center">Campus details will be published soon.</p>
        )}

        <div className="mt-16 grid gap-10 lg:mt-20 lg:grid-cols-[.8fr_2.2fr] lg:gap-16">
          <h3 className="text-balance font-display text-3xl leading-tight text-navy">A supportive place to learn</h3>
          <dl className="grid gap-8 md:grid-cols-3">
            {environment.map((e, i) => (
              <Reveal key={e.title} delay={i * 0.1} className="border-t border-[#102747]/20 pt-5">
                <dt className="font-display text-2xl text-navy">{e.title}</dt>
                <dd className="mt-2 text-pretty text-[15px] leading-[1.8] text-[#102747]/80">{e.text}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ---------- Gallery ---------- */

const action = "group inline-flex min-h-14 items-center justify-center gap-3 px-7 text-[13px] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A5F28]";

export function Gallery(){
  return (
    <section id="gallery" aria-labelledby="gallery-title" className="bg-white py-16 sm:py-20 lg:py-24">
      <div className="wrap">
        <Header id="gallery-title" eyebrow={`Life at ${site.name}`} title="Every Moment. A Story Worth Celebrating.">
          <p>A school is remembered in small moments: a first answer given aloud, a shared project, a game played well together.</p>
        </Header>

        {site.gallery.length > 0 ? (
          <GalleryGrid items={site.gallery} />
        ) : (
          <p className="mt-10 border-y border-[#102747]/15 py-8 text-center">Photographs from school life will appear here.</p>
        )}

        <Reveal className="mt-16 grid gap-8 border-y border-[#C6A66B]/60 py-10 lg:mt-20 lg:grid-cols-[1.4fr_auto] lg:items-center lg:gap-16 lg:py-14">
          <div>
            <p className={`${kicker} text-[#7A5F28]`}>Parents and School</p>
            <h3 className="mt-3 text-balance font-display text-3xl leading-tight text-navy sm:text-4xl">Children do best when home and school talk.</h3>
            <p className="mt-4 max-w-2xl leading-[1.8] text-[#102747]/80">Share what you notice at home, ask how your child is settling, and raise concerns early. Visit the school office to see whether it is the right fit for your family.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <a href="#contact" className={`${action} bg-navy text-white hover:bg-deep`}>
              Contact the school
              <ArrowRight aria-hidden className="h-4 w-4 text-[#C6A66B] transition-transform group-hover:translate-x-1" />
            </a>
            <a href="#admissions" className={`${action} border border-[#102747]/35 text-navy hover:bg-navy hover:text-white`}>
              Admission enquiries
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}