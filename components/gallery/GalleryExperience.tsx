"use client";

import Image from "next/image";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import {
  galleryCategoryOrder,
  galleryPhotos,
  type GalleryCategory,
} from "@/lib/gallery";

const pageSize = 12;

const imageShapes = {
  wide: "aspect-[16/10]",
  regular: "aspect-[4/3]",
  portrait: "aspect-[4/5]",
} as const;

const filterButton =
  "min-h-11 border px-5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#1765B5] motion-reduce:transition-none";

const lightboxButton =
  "inline-flex min-h-12 items-center justify-center gap-2 border border-white/35 px-4 text-sm font-semibold text-white hover:border-[#E5CB91] hover:text-[#E5CB91] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#E5CB91] motion-reduce:transition-none";

export default function GalleryExperience() {
  const [category, setCategory] = useState<GalleryCategory | "All">("All");
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const reduceMotion = useReducedMotion();

  const availableCategories = galleryCategoryOrder.filter((item) =>
    galleryPhotos.some((photo) => photo.category === item),
  );
  const filteredPhotos =
    category === "All"
      ? galleryPhotos
      : galleryPhotos.filter((photo) => photo.category === category);
  const visiblePhotos = filteredPhotos.slice(0, visibleCount);
  const activePhoto = filteredPhotos[activeIndex];

  useEffect(() => {
    if (!viewerOpen) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previousOverflow;
    };
  }, [viewerOpen]);

  function chooseCategory(next: GalleryCategory | "All") {
    setCategory(next);
    setVisibleCount(pageSize);
  }

  function openViewer(
    photoId: string,
    opener: HTMLButtonElement,
  ) {
    const index = filteredPhotos.findIndex((photo) => photo.id === photoId);
    if (index < 0) return;
    openerRef.current = opener;
    setActiveIndex(index);
    setViewerOpen(true);
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }

  function closeViewer() {
    if (dialogRef.current?.open) dialogRef.current.close();
  }

  function moveViewer(direction: -1 | 1) {
    setActiveIndex(
      (current) =>
        (current + direction + filteredPhotos.length) % filteredPhotos.length,
    );
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current =
      event.touches.length === 1 ? event.touches[0].clientX : null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null || filteredPhotos.length < 2) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) > 48) moveViewer(distance > 0 ? -1 : 1);
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="gallery"
        aria-label="School photo gallery"
        className="bg-white py-12 sm:py-16 lg:py-20"
      >
        <div className="wrap">
          <div className="flex flex-col gap-5 border-b border-[#142D4D]/15 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display text-3xl text-[#142D4D] sm:text-4xl">
              School Gallery
            </h2>
            <p className="text-sm text-[#64748B]">
              {filteredPhotos.length}{" "}
              {filteredPhotos.length === 1 ? "photo" : "photos"}
            </p>
          </div>

          <div
            className="mt-6 flex flex-wrap gap-2"
            role="group"
            aria-label="Filter photos by category"
          >
            <button
              type="button"
              onClick={() => chooseCategory("All")}
              aria-pressed={category === "All"}
              className={`${filterButton} ${
                category === "All"
                  ? "border-[#142D4D] bg-[#142D4D] text-white"
                  : "border-[#142D4D]/20 bg-white text-[#142D4D] hover:border-[#D6B56F]"
              }`}
            >
              All
            </button>
            {availableCategories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => chooseCategory(item)}
                aria-pressed={category === item}
                className={`${filterButton} ${
                  category === item
                    ? "border-[#142D4D] bg-[#142D4D] text-white"
                    : "border-[#142D4D]/20 bg-white text-[#142D4D] hover:border-[#D6B56F]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={category}
              initial={{ opacity: reduceMotion ? 1 : 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: reduceMotion ? 1 : 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.24 }}
              className="mt-8"
            >
              {visiblePhotos.length > 0 ? (
                <ul className="columns-1 gap-4 sm:columns-2 xl:columns-3">
                  {visiblePhotos.map((photo) => (
                    <motion.li
                      key={photo.id}
                      initial={{ opacity: reduceMotion ? 1 : 0.88 }}
                      whileInView={{ opacity: 1 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: reduceMotion ? 0 : 0.45 }}
                      className="mb-4 break-inside-avoid"
                    >
                      <figure>
                        <button
                          type="button"
                          onClick={(event) =>
                            openViewer(photo.id, event.currentTarget)
                          }
                          aria-haspopup="dialog"
                          aria-label={`View photo: ${photo.caption}`}
                          className={`group relative block w-full overflow-hidden bg-[#E8EDF4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1765B5] ${imageShapes[photo.shape]}`}
                        >
                          <Image
                            src={photo.src}
                            alt={photo.alt}
                            fill
                            sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                            loading="lazy"
                            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035] group-focus-visible:scale-[1.035] motion-reduce:transform-none motion-reduce:transition-none"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-3 border border-transparent transition-colors group-hover:border-[#E5CB91]/80 group-focus-visible:border-[#E5CB91]/80 motion-reduce:transition-none"
                          />
                        </button>
                        <figcaption className="border-b border-[#D6B56F]/70 py-3 font-display text-xl text-[#142D4D]">
                          {photo.caption}
                        </figcaption>
                      </figure>
                    </motion.li>
                  ))}
                </ul>
              ) : (
                <p className="border-y border-[#142D4D]/15 py-10 text-center text-[#64748B]">
                  No photos are available in this category yet.
                </p>
              )}
            </motion.div>
          </AnimatePresence>

          {filteredPhotos.length > visibleCount && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + pageSize)}
                className="min-h-12 border border-[#142D4D]/35 px-7 text-sm font-semibold text-[#142D4D] hover:border-[#D6B56F] hover:bg-[#F6F8FC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#1765B5]"
              >
                Load More
              </button>
            </div>
          )}
        </div>
      </section>

      <dialog
        ref={dialogRef}
        aria-label="Photo viewer"
        onClose={() => {
          setViewerOpen(false);
          openerRef.current?.focus({ preventScroll: true });
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            closeViewer();
            return;
          }
          if (filteredPhotos.length < 2) return;
          if (event.key === "ArrowLeft") moveViewer(-1);
          if (event.key === "ArrowRight") moveViewer(1);
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-[#102744] p-0 text-white backdrop:bg-[#061629]/95"
      >
        {activePhoto && (
          <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/15 px-4 py-3 sm:px-8 sm:py-5">
              <p aria-live="polite" className="text-sm text-[#E5CB91]">
                Photo {activeIndex + 1} of {filteredPhotos.length}
              </p>
              <button
                type="button"
                autoFocus
                onClick={closeViewer}
                className={lightboxButton}
              >
                <X aria-hidden className="h-4 w-4" />
                Close
              </button>
            </div>

            <div
              className="relative min-h-0 flex-1 touch-pan-y"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <Image
                key={activePhoto.id}
                src={activePhoto.src}
                alt={activePhoto.alt}
                fill
                sizes="100vw"
                loading="lazy"
                className="object-contain"
              />
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/15 px-4 py-4 sm:px-8 sm:py-5">
              <button
                type="button"
                onClick={() => moveViewer(-1)}
                disabled={filteredPhotos.length < 2}
                aria-label="Previous photo"
                className={`${lightboxButton} disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <ChevronLeft aria-hidden className="h-4 w-4" />
                Previous
              </button>
              <p className="min-w-0 text-center font-display text-lg text-white sm:text-2xl">
                {activePhoto.caption}
              </p>
              <button
                type="button"
                onClick={() => moveViewer(1)}
                disabled={filteredPhotos.length < 2}
                aria-label="Next photo"
                className={`${lightboxButton} disabled:cursor-not-allowed disabled:opacity-40`}
              >
                Next
                <ChevronRight aria-hidden className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </MotionConfig>
  );
}
