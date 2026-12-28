"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FaqCategory } from "@/data/faq";
import { FaqAccordion } from "@/components/FaqAccordion";
import { FAQ_EXAMPLES, searchFaq } from "@/lib/faq-search";
import { cleanSearch } from "@/lib/stats/search";
import { sendStat } from "@/components/stats/track";

export function FaqBrowser({ categories }: { categories: FaqCategory[] }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string>(categories[0]!.id);

  const filtered = useMemo(() => searchFaq(categories, query), [categories, query]);
  const total = filtered.reduce((n, c) => n + c.items.length, 0);

  /** Хэмжилт: бичиж дуусмагц (2 секунд зогссон эсвэл талбараас гарсан) — үсэг бүрийг биш, бүтэн үгийг */
  const searched = useRef(new Set<string>());
  const sendSearch = (text: string) => {
    const q = cleanSearch(text);
    if (!q || searched.current.has(q)) return;
    searched.current.add(q);
    sendStat({ t: "search", q });
  };
  useEffect(() => {
    const t = window.setTimeout(() => sendSearch(query), 2000);
    return () => window.clearTimeout(t);
  }, [query]);

  // Scroll-spy: одоо харагдаж буй ангиллыг цэсэнд тодруулна
  useEffect(() => {
    const els = filtered.map((c) => document.getElementById(c.id)).filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: "-96px 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [filtered]);

  return (
    <>
      <div className="mx-auto mt-8 max-w-xl">
        <label htmlFor="faq-search" className="sr-only">
          Асуултаас хайх
        </label>
        <div className="relative">
          <svg className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            id="faq-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onBlur={() => sendSearch(query)}
            placeholder={`Жишээ нь: ${FAQ_EXAMPLES.join(", ")}…`}
            className="field h-14 pl-12 text-[16px]"
            autoComplete="off"
          />
        </div>
        <p className="mt-2 text-center text-xs text-muted" aria-live="polite">
          {query.trim() ? `${total} асуулт олдлоо` : `Нийт ${total} асуулт`}
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[220px_1fr] lg:gap-12">
        <nav aria-label="Асуултын ангилал" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
            {categories.map((c) => {
              const count = filtered.find((f) => f.id === c.id)?.items.length ?? 0;
              const on = active === c.id && count > 0;
              return (
                <li key={c.id} className="shrink-0">
                  <a
                    href={`#${c.id}`}
                    aria-current={on ? "true" : undefined}
                    className={`flex items-center justify-between gap-3 whitespace-nowrap rounded-xl border px-3.5 py-2.5 text-sm transition-colors lg:border-0 lg:border-l-2 lg:rounded-none ${
                      on ? "border-ink bg-surface text-ink lg:border-accent" : "border-line text-muted hover:text-ink"
                    } ${count === 0 ? "pointer-events-none opacity-40" : ""}`}
                  >
                    {c.title}
                    <span className="text-xs text-muted">{count}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-12">
          {filtered.map((c) => (
            <section key={c.id} id={c.id} aria-labelledby={`${c.id}-title`} className="scroll-mt-24">
              <h2 id={`${c.id}-title`} className="text-xl font-bold tracking-tight sm:text-2xl">
                {c.title}
              </h2>
              <FaqAccordion items={c.items} className="mt-4" />
            </section>
          ))}
          {filtered.length === 0 && (
            <p className="rounded-xl border border-dashed border-line p-8 text-center text-muted">
              &ldquo;{query}&rdquo; гэсэн асуулт олдсонгүй. Доорх товчоор бидэнд шууд бичээрэй.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
