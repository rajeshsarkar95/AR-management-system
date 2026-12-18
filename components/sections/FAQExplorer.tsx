"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Minus, Plus, Search, X } from "lucide-react";

export type FaqCategory =
  | "Admissions"
  | "Academics"
  | "Facilities"
  | "Parents & Communication"
  | "Fees & General Information";

export type FaqItem = {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
  action?: { href: string; label: string };
};

type Props = { items: readonly FaqItem[] };

const allCategories = "All questions";

export default function FAQExplorer({ items }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(allCategories);
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());

  const categories = useMemo(
    () => Array.from(new Set(items.map((item) => item.category))),
    [items],
  );
  const visibleItems = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const matchesCategory = category === allCategories || item.category === category;
      const matchesSearch =
        !term || item.question.toLocaleLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [category, items, query]);
  const groups = useMemo(
    () =>
      categories
        .map((name) => ({
          name,
          items: visibleItems.filter((item) => item.category === name),
        }))
        .filter((group) => group.items.length > 0),
    [categories, visibleItems],
  );
  const hasVisibleOpenItem = visibleItems.some((item) => openIds.has(item.id));

  function toggle(id: string) {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function expandAll() {
    setOpenIds(new Set(visibleItems.map((item) => item.id)));
  }

  function collapseAll() {
    setOpenIds(new Set());
  }

  const filterButton =
    "min-h-10 rounded-full border px-4 py-2 text-[12px] font-semibold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5F28] motion-reduce:transition-none";

  return (
    <div className="mt-9 sm:mt-11">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="relative w-full max-w-xl">
            <label htmlFor="faq-search" className="sr-only">
              Search frequently asked questions
            </label>
            <Search
              aria-hidden
              strokeWidth={1.5}
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#102747]/55"
            />
            <input
              id="faq-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search questions"
              className="h-12 w-full rounded-md border border-[#102747]/15 bg-white py-3 pl-11 pr-11 text-[14px] text-[#102747] placeholder:text-[#102747]/50 focus:border-[#8A6D32] focus:outline-none focus:ring-2 focus:ring-[#C6A66B]/35"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[#102747]/65 transition-colors hover:bg-[#102747]/5 hover:text-[#102747] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7A5F28]"
              >
                <X aria-hidden className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-2 sm:justify-end">
            <button
              type="button"
              onClick={expandAll}
              disabled={!visibleItems.length}
              className="min-h-10 text-[12px] font-semibold text-[#102747]/70 underline decoration-[#C6A66B]/70 underline-offset-4 transition-colors hover:text-[#102747] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5F28] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
            >
              Expand all
            </button>
            <button
              type="button"
              onClick={collapseAll}
              disabled={!hasVisibleOpenItem}
              className="min-h-10 text-[12px] font-semibold text-[#102747]/70 underline decoration-[#C6A66B]/70 underline-offset-4 transition-colors hover:text-[#102747] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5F28] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
            >
              Collapse all
            </button>
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter questions by category"
          className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start"
        >
          {[allCategories, ...categories].map((itemCategory) => {
            const selected = category === itemCategory;
            return (
              <button
                key={itemCategory}
                type="button"
                aria-pressed={selected}
                onClick={() => setCategory(itemCategory)}
                className={`${filterButton} ${
                  selected
                    ? "border-navy bg-navy text-white"
                    : "border-[#102747]/15 bg-white text-[#102747]/75 hover:border-[#C6A66B] hover:bg-mist hover:text-[#102747]"
                }`}
              >
                {itemCategory}
              </button>
            );
          })}
        </div>

        <p className="sr-only" aria-live="polite">
          {visibleItems.length} {visibleItems.length === 1 ? "question" : "questions"} shown
        </p>

        {visibleItems.length ? (
          <div className="mt-8 border-t border-[#102747]/15">
            {groups.map((group) => (
              <section key={group.name} aria-labelledby={`faq-category-${group.name.replace(/\W+/g, "-").toLowerCase()}`}>
                <h3
                  id={`faq-category-${group.name.replace(/\W+/g, "-").toLowerCase()}`}
                  className="border-b border-[#102747]/10 bg-mist px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5F28] sm:px-5"
                >
                  {group.name}
                </h3>
                <ul>
                  {group.items.map((item) => {
                    const isOpen = openIds.has(item.id);
                    const triggerId = `faq-trigger-${item.id}`;
                    const panelId = `faq-panel-${item.id}`;

                    return (
                      <li key={item.id} className="border-b border-[#102747]/15">
                        <h4>
                          <button
                            id={triggerId}
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => toggle(item.id)}
                            className="group flex min-h-[4.5rem] w-full items-center justify-between gap-5 py-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#8A6D32] sm:px-2 sm:py-6"
                          >
                            <span className="text-pretty text-[15px] font-semibold leading-relaxed text-[#102747] transition-colors group-hover:text-[#7A5F28] sm:text-base">
                              {item.question}
                            </span>
                            <span
                              aria-hidden
                              className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-colors duration-300 motion-reduce:transition-none ${
                                isOpen
                                  ? "border-[#C6A66B] bg-navy text-[#E2CB9B]"
                                  : "border-[#102747]/20 bg-white text-[#102747]/70 group-hover:border-[#C6A66B] group-hover:text-[#7A5F28]"
                              }`}
                            >
                              <Plus
                                strokeWidth={1.5}
                                className={`absolute h-4 w-4 transition-[opacity,transform] duration-300 motion-reduce:transition-none ${
                                  isOpen ? "rotate-90 scale-75 opacity-0" : "rotate-0 opacity-100"
                                }`}
                              />
                              <Minus
                                strokeWidth={1.5}
                                className={`absolute h-4 w-4 transition-[opacity,transform] duration-300 motion-reduce:transition-none ${
                                  isOpen ? "rotate-0 opacity-100" : "-rotate-90 opacity-0"
                                }`}
                              />
                            </span>
                          </button>
                        </h4>

                        <div
                          id={panelId}
                          role="region"
                          aria-labelledby={triggerId}
                          aria-hidden={!isOpen}
                          inert={!isOpen}
                          style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                          className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                            isOpen ? "opacity-100" : "opacity-0"
                          }`}
                        >
                          <div className="min-h-0 overflow-hidden">
                            <div className="max-w-3xl pb-6 pr-12 text-[14px] leading-[1.8] text-[#102747]/75 sm:px-2 sm:text-[15px]">
                              <p>{item.answer}</p>
                              {item.action && (
                                <a
                                  href={item.action.href}
                                  className="mt-3 inline-flex min-h-10 items-center gap-2 text-[13px] font-semibold text-[#7A5F28] underline decoration-[#C6A66B]/70 underline-offset-4 transition-colors hover:text-[#102747] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5F28] motion-reduce:transition-none"
                                >
                                  {item.action.label}
                                  <ArrowUpRight aria-hidden className="h-4 w-4" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <div className="mt-8 border-y border-[#102747]/15 bg-mist px-5 py-10 text-center">
            <p className="font-display text-2xl text-[#102747]">No matching questions</p>
            <p className="mt-2 text-sm leading-relaxed text-[#102747]/70">
              Try a different keyword or choose another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory(allCategories);
              }}
              className="mt-4 min-h-10 text-sm font-semibold text-[#7A5F28] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A5F28]"
            >
              Reset filters
            </button>
          </div>
        )}
    </div>
  );
}
