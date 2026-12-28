"use client";

import { useState } from "react";
import type { TrendPoint } from "@/lib/stats/dashboard";

type Measure = "visits" | "started" | "paid";
const MEASURES: { k: Measure; label: string }[] = [
  { k: "visits", label: "Зочлолт" },
  { k: "started", label: "Маягт эхэлсэн" },
  { k: "paid", label: "Төлсөн" },
];

/**
 * Гурван график, нэг цагийн тэнхлэг, тус бүр өөрийн хэмжээстэй (зочлолт төлбөрөөс хэдэн арав дахин их). Аль нэг дээр
 * нь заахад гурвуулангийнх нь тоо гарчгийн хажууд гарна (хулгана, хуруу, гарын сум).
 */
export function TrendCharts({ points, tops, every }: { points: TrendPoint[]; tops: Record<Measure, number>; every: number }) {
  const [at, setAt] = useState<number | null>(null);
  const last = points.length - 1;
  const active = at === null ? null : points[at]!;

  return (
    <div className="space-y-7" onPointerLeave={() => setAt(null)}>
      {MEASURES.map(({ k, label }) => {
        const total = points.reduce((a, p) => a + (p[k] ?? 0), 0);
        const from = points.findIndex((p) => p[k] !== null);
        const sum = from < 0 ? "Цуглуулж эхлээгүй" : `Нийт ${total}`;
        const missing = from < 0 ? points.length : from;
        return (
          <figure key={k} className="m-0">
            <figcaption className="flex flex-wrap items-baseline gap-x-3 text-sm">
              <span className="font-bold text-ink">{label}</span>
              <span className="tabular-nums text-muted">{active ? `${active.title}: ${active[k] ?? "хэмжээгүй"}` : sum}</span>
            </figcaption>
            <div
              className="relative mt-3 h-28 rounded outline-none focus-visible:ring-2 focus-visible:ring-ink"
              role="img"
              tabIndex={0}
              aria-label={`${label}, ${points[0]!.title} – ${points[last]!.title}. ${sum}. Сумаар гүйлгэж тоог харна.`}
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                if (e.key === "Escape") setAt(null);
                if (!step) return;
                e.preventDefault();
                setAt((i) => (i === null ? last : Math.min(last, Math.max(0, i + step))));
              }}
              onBlur={() => setAt(null)}
            >
              {[0, tops[k] / 2, tops[k]].map((t, i) => (
                <div key={i} aria-hidden className="absolute inset-x-0 flex items-center" style={{ bottom: `${i * 50}%`, height: 0 }}>
                  <span className="w-10 shrink-0 pr-2 text-right text-[11px] leading-none tabular-nums text-muted">{t}</span>
                  <span className={`h-px flex-1 ${t === 0 ? "bg-muted" : "bg-line"}`} />
                </div>
              ))}
              <div aria-hidden className="absolute inset-y-0 left-10 right-0 flex">
                {points.map((p, i) => (
                  <div key={p.key} className={`relative h-full min-w-0 flex-1 ${at === i ? "bg-ink/[0.06]" : ""}`} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
                    {!!p[k] && (
                      <div data-bar={k} className="absolute inset-x-px bottom-0 mx-auto max-w-[24px] rounded-t-[4px] bg-[#257de0]" style={{ height: `max(2px, ${(p[k]! / tops[k]) * 100}%)` }} />
                    )}
                  </div>
                ))}
                {missing > 0 && (
                  <div className="pointer-events-none absolute inset-y-0 left-0 grid place-items-center bg-bg text-center text-[11px] leading-tight text-muted" style={{ width: `${(missing / points.length) * 100}%` }}>
                    {missing / points.length >= 0.25 && "Хэмжиж эхлээгүй байсан"}
                  </div>
                )}
              </div>
            </div>
            <div aria-hidden className="ml-10 mt-2 flex text-[11px] leading-none text-muted">
              {points.map((p, i) => (
                <span key={p.key} className="relative h-3 min-w-0 flex-1">
                  {(last - i) % every === 0 && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{p.label}</span>}
                </span>
              ))}
            </div>
          </figure>
        );
      })}
    </div>
  );
}
