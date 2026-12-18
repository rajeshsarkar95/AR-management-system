"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Expand, X } from "lucide-react";
import { Reveal } from "../Motion";

type ImageSource = React.ComponentProps<typeof Image>["src"];

/* Accepts the usual field names, so existing data in lib/site.ts can stay as it is. */
export type GalleryItem = {
  src?: ImageSource;
  image?: ImageSource;
  alt?: string;
  caption?: string;
  title?: string;
  label?: string;
  category?: string;
  /* Optional crop focus, e.g. "50% 25%". */
  position?: string;
};

type Photo = { src: ImageSource; alt: string; caption?: string; category?: string; position?: string };

type Layout = "feature" | "mirrored" | "trio" | "pair" | "single";
type Block = { layout: Layout; start: number; photos: Photo[] };

const cycle: Layout[] = ["feature", "trio", "pair", "mirrored", "trio", "pair"];
const capacity: Record<Layout, number> = { feature: 3, mirrored: 3, trio: 3, pair: 2, single: 1 };

/* Every block fills its rows completely, so any number of photos leaves no gaps. */
function toBlocks(photos: Photo[]) {
  const blocks: Block[] = [];
  let start = 0;
  while (start < photos.length) {
    const left = photos.length - start;
    let layout = cycle[blocks.length % cycle.length];
    if (capacity[layout] > left) layout = left === 1 ? "single" : "pair";
    blocks.push({ layout, start, photos: photos.slice(start, start + capacity[layout]) });
    start += capacity[layout];
  }
  return blocks;
}

const blockClass: Record<Layout, string> = {
  feature: "grid-cols-2 lg:h-[clamp(30rem,46vw,46rem)] lg:grid-cols-12 lg:grid-rows-2",
  mirrored: "grid-cols-2 lg:h-[clamp(30rem,46vw,46rem)] lg:grid-cols-12 lg:grid-rows-2",
  trio: "grid-cols-2 lg:grid-cols-3",
  pair: "grid-cols-1 sm:grid-cols-12 sm:h-[clamp(16rem,32vw,32rem)]",
  single: "grid-cols-1",
};

const small = "(min-width: 1024px) 32vw, 50vw";
const large = "(min-width: 1024px) 64vw, 100vw";

function slot(layout: Layout, i: number): { box: string; sizes: string } {
  switch (layout) {
    case "feature":
    case "mirrored": {
      const side = layout === "feature" ? "lg:col-start-9" : "lg:col-start-1";
      const main = layout === "feature" ? "lg:col-start-1" : "lg:col-start-5";
      return i === 0
        ? { box: `col-span-2 aspect-[4/3] lg:col-span-8 lg:row-span-2 lg:row-start-1 lg:aspect-auto ${main}`, sizes: large }
        : { box: `aspect-[4/5] lg:col-span-4 lg:aspect-auto ${side} ${i === 1 ? "lg:row-start-1" : "lg:row-start-2"}`, sizes: small };
    }
    case "trio":
      return i === 0
        ? { box: "col-span-2 aspect-[4/3] lg:col-span-1 lg:aspect-[4/5]", sizes: "(min-width: 1024px) 32vw, 100vw" }
        : { box: "aspect-[3/4] lg:aspect-[4/5]", sizes: small };
    case "pair":
      return i === 0
        ? { box: "aspect-[4/3] sm:col-span-5 sm:aspect-auto", sizes: "(min-width: 640px) 40vw, 100vw" }
        : { box: "aspect-[4/3] sm:col-span-7 sm:aspect-auto", sizes: "(min-width: 640px) 58vw, 100vw" };
    default:
      return { box: "aspect-[4/3] lg:aspect-[21/9]", sizes: "100vw" };
  }
}

const control =
  "grid h-12 w-12 shrink-0 place-items-center border border-white/30 text-white transition-colors duration-300 hover:border-[#C6A66B] hover:bg-[#C6A66B] hover:text-[#0B1D36] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2CB9B] motion-reduce:transition-none";

export function GalleryGrid({ items, note }: { items: readonly GalleryItem[]; note?: string }) {
  const photos = items.flatMap<Photo>((item, i) => {
    const src = item.src ?? item.image;
    if (!src) return [];
    const caption = item.caption ?? item.title ?? item.label;
    return [{ src, caption, category: item.category, position: item.position, alt: item.alt ?? caption ?? `Gallery image ${i + 1}` }];
  });

  const [active, setActive] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loaded, setLoaded] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const touchX = useRef<number | null>(null);

  /* Stop the page scrolling behind the lightbox, and always restore it. */
  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [isOpen]);

  const count = photos.length;
  const index = Math.min(active, count - 1);
  const photo = photos[index];

  const open = (i: number, button: HTMLButtonElement) => {
    opener.current = button;
    setActive(i);
    setIsOpen(true);
    /* A native modal dialog traps focus, closes on Escape and hides the rest of the page. */
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  const step = (by: number) => setActive((index + by + count) % count);

  /* The photo is letterboxed, so a click beside it counts as a click outside. */
  const onStageClick = (e: React.MouseEvent) => {
    const img = e.target instanceof HTMLImageElement ? e.target : null;
    if (!img?.naturalWidth) return close();
    const box = img.getBoundingClientRect();
    const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
    const dx = Math.abs(e.clientX - (box.left + box.width / 2));
    const dy = Math.abs(e.clientY - (box.top + box.height / 2));
    if (dx > (img.naturalWidth * scale) / 2 || dy > (img.naturalHeight * scale) / 2) close();
  };

  if (!count) {
    return <p className="mt-10 border-y border-[#102747]/15 py-8 text-center">Photographs from school life will appear here.</p>;
  }

  return (
    <div className="mt-10 lg:mt-16">
      {note && (
        <p className="mb-5 flex items-center gap-3 text-[13px] leading-relaxed text-[#102747]/70">
          <span aria-hidden className="h-px w-8 shrink-0 bg-[#C6A66B]" />
          {note}
        </p>
      )}

      <div className="space-y-3 lg:space-y-5">
        {toBlocks(photos).map((block) => (
          <ul key={block.start} className={`grid gap-3 lg:gap-5 ${blockClass[block.layout]}`}>
            {block.photos.map((p, i) => {
              const { box, sizes } = slot(block.layout, i);
              const n = block.start + i;
              return (
                <li key={n} className={`relative min-h-0 min-w-0 ${box}`}>
                  <Reveal delay={i * 0.08} className="absolute inset-0">
                    <button
                      type="button"
                      onClick={(e) => open(n, e.currentTarget)}
                      aria-haspopup="dialog"
                      aria-label={`View image ${n + 1} of ${count}: ${p.caption ?? p.alt}`}
                      className="group relative block h-full w-full cursor-zoom-in overflow-hidden bg-mist text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A5F28]"
                    >
                      <Image
                        src={p.src}
                        alt={p.alt}
                        fill
                        sizes={sizes}
                        style={{ objectPosition: p.position }}
                        className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05] group-focus-visible:scale-[1.05] motion-reduce:transform-none motion-reduce:transition-none"
                      />
                      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#081A30]/85 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100 motion-reduce:transition-none" />
                      <span aria-hidden className="absolute inset-3 border border-[#E2CB9B]/0 transition-colors duration-500 group-hover:border-[#E2CB9B]/80 group-focus-visible:border-[#E2CB9B]/80 motion-reduce:transition-none" />
                      <span aria-hidden className="absolute right-5 top-5 grid h-10 w-10 place-items-center bg-warm text-[#102747] opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
                        <Expand strokeWidth={1.25} className="h-4 w-4" />
                      </span>
                      {(p.caption || p.category) && (
                        <span aria-hidden className="absolute inset-x-0 bottom-0 translate-y-3 p-5 text-white opacity-0 transition-[opacity,translate] duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 motion-reduce:transition-none lg:p-7">
                          {p.category && <span className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E2CB9B]">{p.category}</span>}
                          {p.caption && <span className="mt-1 line-clamp-2 block font-display text-xl leading-tight lg:text-2xl">{p.caption}</span>}
                        </span>
                      )}
                    </button>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        ))}
      </div>

      <dialog
        ref={dialog}
        aria-label="Image viewer"
        onClose={() => {
          setIsOpen(false);
          opener.current?.focus({ preventScroll: true });
        }}
        onKeyDown={(e) => {
          if (count < 2) return;
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-deep p-0 text-white opacity-0 transition-[opacity,overlay,display] transition-discrete duration-300 open:opacity-100 starting:open:opacity-0 motion-reduce:transition-none"
      >
        <div className="flex h-full flex-col">
          <div className="flex shrink-0 items-center justify-between gap-4 px-4 py-3 sm:px-8 sm:py-5">
            <p aria-live="polite" className="text-[13px] tracking-[0.2em] text-[#E2CB9B]">
              <span className="sr-only">Image </span>
              {index + 1} <span aria-hidden>/</span><span className="sr-only">of</span> {count}
              <span className="sr-only">: {photo.caption ?? photo.alt}</span>
            </p>
            <button type="button" autoFocus onClick={close} aria-label="Close image viewer" className={control}>
              <X aria-hidden strokeWidth={1.25} className="h-5 w-5" />
            </button>
          </div>

          <div
            onClick={onStageClick}
            onTouchStart={(e) => {
              touchX.current = e.touches.length === 1 ? e.touches[0].clientX : null;
            }}
            onTouchEnd={(e) => {
              if (touchX.current === null || count < 2) return;
              const moved = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(moved) > 50) step(moved > 0 ? -1 : 1);
            }}
            className="relative min-h-0 flex-1"
          >
            {isOpen && (
              <>
                {loaded !== index && <p className="absolute inset-0 grid place-items-center text-sm text-white/60">Loading image…</p>}
                <Image
                  key={index}
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="100vw"
                  loading="eager"
                  onLoad={() => setLoaded(index)}
                  onError={() => setLoaded(index)}
                  className="object-contain transition-opacity duration-500 starting:opacity-0 motion-reduce:transition-none"
                />
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-4 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-8 sm:pb-6">
            {count > 1 && (
              <button type="button" onClick={() => step(-1)} aria-label="Previous image" className={control}>
                <ArrowLeft aria-hidden strokeWidth={1.25} className="h-5 w-5" />
              </button>
            )}
            <div className="min-w-0 flex-1 text-center">
              {photo.category && <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E2CB9B]">{photo.category}</p>}
              {photo.caption && <p className="text-balance font-display text-lg leading-snug sm:text-2xl">{photo.caption}</p>}
            </div>
            {count > 1 && (
              <button type="button" onClick={() => step(1)} aria-label="Next image" className={control}>
                <ArrowRight aria-hidden strokeWidth={1.25} className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}