import Image from "next/image";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { site } from "@/lib/site";
import EnquiryForm from "../EnquiryForm";
import SpotlightCard from "../SpotlightCard";
import { Reveal } from "../Motion";
import { GoldLine, Settle } from "./Accents";

export function Admissions(){
  return (
    <section id="admissions" aria-labelledby="admissions-title" className="on-dark relative isolate overflow-hidden border-t border-gold/25 bg-navy pb-16 pt-24 text-white sm:pb-20 sm:pt-28 lg:pb-24 lg:pt-32">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 overflow-hidden">
          <Settle>
            <Image
              src={site.images.hero.src}
              alt=""
              fill
              sizes="100vw"
              className="object-cover object-[68%_center] opacity-35"
            />
          </Settle>
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(16,39,71,0.98)_0%,rgba(16,39,71,0.94)_48%,rgba(16,39,71,0.84)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_10%,rgba(214,173,96,0.2),transparent_42%)]" />
        <div className="absolute -bottom-40 -left-24 h-[32rem] w-[27rem] rounded-t-full border border-gold/20 bg-royal/25 blur-3xl" />
        <div className="absolute right-[8%] top-[-7rem] hidden h-[23rem] w-[15rem] rounded-b-full border border-gold/25 lg:block" />
      </div>
      <div className="wrap relative z-10 grid min-w-0 items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(22rem,.95fr)] lg:gap-16">
        <Reveal className="min-w-0">
          <div>
            <p className="label flex items-center gap-3 text-gold">
              <GoldLine className="w-9 shrink-0" />
              Admissions Open {site.session}
            </p>
            <h2 id="admissions-title" className="h2 mt-5 max-w-[14ch] text-balance lg:text-[clamp(3rem,4vw,4.25rem)]">Give Your Child the Foundation for a Brighter Tomorrow.</h2>
            <p className="mt-5 max-w-[36rem] text-pretty text-base leading-[1.8] text-white/85 sm:text-lg">Join {site.name} and become part of a learning community focused on knowledge, confidence, discipline, and success.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a href="#enquiry" className="btn btn-gold group w-full justify-between rounded-md shadow-[0_12px_28px_-14px_rgba(0,0,0,0.7)] transition-[background-color,color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-16px_rgba(0,0,0,0.65)] motion-reduce:transform-none sm:w-auto sm:justify-center">
                Apply for Admission
                <ArrowRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none" />
              </a>
              <a href="#contact" className="btn btn-line group w-full justify-between rounded-md border-white/40 bg-white/5 text-white transition-[background-color,color,border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-gold hover:bg-white/10 motion-reduce:transform-none sm:w-auto sm:justify-center">
                Schedule a Campus Visit
                <ArrowRight aria-hidden className="h-4 w-4 text-gold transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none" />
              </a>
            </div>
            <ul className="mt-8 grid gap-3 border-t border-white/15 pt-5 text-[13px] leading-relaxed text-white/75 sm:grid-cols-2">
              <li className="flex items-start gap-3">
                <CalendarDays aria-hidden strokeWidth={1.5} className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                Ask the school to confirm class availability
              </li>
              <li className="flex items-start gap-3">
                <MapPin aria-hidden strokeWidth={1.5} className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                Ask about visiting the campus
              </li>
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.12} className="min-w-0">
          <div id="enquiry" className="overflow-hidden rounded-xl ring-1 ring-white/10">
            <SpotlightCard>
              <EnquiryForm />
            </SpotlightCard>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Testimonials(){
  const items = site.testimonials;
  if (!items.length) return null;

  return (
    <section aria-labelledby="voices-title" className="py-16 sm:py-20 lg:py-24">
      <div className="wrap">
        <h2 id="voices-title" className="h2 max-w-xl text-navy">What parents say</h2>
        <ul className="mt-8 grid gap-7 md:grid-cols-3">
          {items.map((t, i)=>(
            <li key={i}>
              <figure className="flex h-full flex-col border-t-2 border-gold pt-5">
                <blockquote className="mt-4 flex-1 font-display text-2xl leading-snug text-navy">{t.quote}</blockquote>
                <figcaption className="mt-4 text-sm"><strong className="block">{t.parent}</strong>{t.studentClass}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
