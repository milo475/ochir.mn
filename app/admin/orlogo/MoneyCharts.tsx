"use client";

import { useState } from "react";
import { tg } from "@/data/prices";

/** Нэг хугацааны (өдөр/сар) тоо */
export interface Point {
  key: string;
  label: string;
  title: string;
  orders: number;
  revenue: number;
  ai: number;
  profit: number;
}
type Measure = "revenue" | "ai" | "profit";

/** Өнгө нь хэмжигдэхүүнээ дагана (хугацаа солиход өөрчлөгдөхгүй). Ялгаралтыг dataviz-ийн шалгуураар шалгасан */
export const MEASURES: { k: Measure; label: string; color: string }[] = [
  { k: "revenue", label: "Орлого", color: "#257de0" },
  { k: "ai", label: "AI зардал", color: "#f47230" },
  { k: "profit", label: "Ашиг", color: "#00b894" },
];

const money = (n: number) => (n < 0 ? `−${tg(-n)}` : tg(n));
/** 15000 → «15 мянга», 1500000 → «1.5 сая» */
const short = (n: number) => {
  const a = Math.abs(n);
  const s = a >= 1_000_000 ? `${a / 1_000_000} сая` : a >= 1000 ? `${a / 1000} мянга` : String(a);
  return n < 0 ? `−${s}` : s;
};

/**
 * Гурван график, нэг хэмжээс (₮), нэг цагийн тэнхлэг: дээрээс доош харахад орлогоос зардал хасагдаад ашиг үлдэнэ.
 * Аль нэг дээр нь заахад гурвуулангийнх нь тоо гарна (хулгана, хуруу, гарын сум).
 */
export function MoneyCharts({ points, ticks, every }: { points: Point[]; ticks: number[]; every: number }) {
  const [at, setAt] = useState<number | null>(null);
  // Тайлбар хайрцаг зөвхөн заасан график дээр; нөгөө хоёрт гарчгийн хажууд тоо нь гарна
  const [on, setOn] = useState<Measure>("revenue");
  const lo = ticks[0]!;
  const span = ticks[ticks.length - 1]! - lo;
  const pct = (v: number) => ((v - lo) / span) * 100;
  const active = at === null ? null : points[at]!;
  const last = points.length - 1;

  return (
    <div className="space-y-8" onPointerLeave={() => setAt(null)}>
      {MEASURES.map((m) => (
        <figure key={m.k} className="m-0">
          <figcaption className="flex flex-wrap items-baseline gap-x-3 text-sm">
            <span className="flex items-center gap-2 font-bold text-ink">
              <span aria-hidden className="inline-block h-3 w-3 rounded-[3px]" style={{ background: m.color }} />
              {m.label}
            </span>
            <span className="tabular-nums text-muted">{active ? `${active.title}: ${money(active[m.k])}` : `Нийт ${money(points.reduce((a, p) => a + p[m.k], 0))}`}</span>
          </figcaption>
          <div
            className="relative mt-3 h-40 rounded outline-none focus-visible:ring-2 focus-visible:ring-ink"
            role="img"
            tabIndex={0}
            aria-label={`${m.label}, ${points[0]!.title} – ${points[last]!.title}. Нийт ${money(points.reduce((a, p) => a + p[m.k], 0))}. Сумаар гүйлгэж тоог харна.`}
            onFocus={() => setOn(m.k)}
            onPointerEnter={() => setOn(m.k)}
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (e.key === "Escape") setAt(null);
              if (!step) return;
              e.preventDefault();
              setAt((i) => (i === null ? last : Math.min(last, Math.max(0, i + step))));
            }}
            onBlur={() => setAt(null)}
          >
            {ticks.map((t) => (
              <div key={t} aria-hidden className="absolute inset-x-0 flex items-center" style={{ bottom: `${pct(t)}%`, height: 0 }}>
                <span className="w-[76px] shrink-0 whitespace-nowrap pr-2 text-right text-[11px] leading-none tabular-nums text-muted">{short(t)}</span>
                <span className={`h-px flex-1 ${t === 0 ? "bg-muted" : "bg-line"}`} />
              </div>
            ))}
            <div aria-hidden className="absolute inset-y-0 left-[76px] right-0 flex">
              {points.map((p, i) => {
                const v = p[m.k];
                return (
                  <div key={p.key} className={`relative h-full min-w-0 flex-1 px-px ${at === i ? "bg-ink/[0.06]" : ""}`} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
                    {v !== 0 && (
                      <div
                        data-bar={m.k}
                        className="absolute inset-x-px mx-auto max-w-[24px]"
                        style={{
                          background: m.color,
                          bottom: `${pct(Math.min(0, v))}%`,
                          height: `max(2px, ${(Math.abs(v) / span) * 100}%)`,
                          borderRadius: v > 0 ? "4px 4px 0 0" : "0 0 4px 4px",
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            {active && at !== null && on === m.k && <Tip point={active} left={((at + 0.5) / points.length) * 100} />}
          </div>
          <div aria-hidden className="ml-[76px] mt-2 flex text-[11px] leading-none text-muted">
            {points.map((p, i) => (
              <span key={p.key} className="relative h-3 min-w-0 flex-1">
                {(last - i) % every === 0 && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{p.label}</span>}
              </span>
            ))}
          </div>
        </figure>
      ))}
    </div>
  );
}

function Tip({ point, left }: { point: Point; left: number }) {
  // Захад нь хайрцаг хуудаснаас гарахгүй: зүүн хагаст баруун тийш, баруун хагаст зүүн тийш нээгдэнэ
  const side = left < 50 ? { left: `calc(${left}% + 12px)` } : { right: `calc(${100 - left}% + 12px)` };
  return (
    <div className="pointer-events-none absolute inset-y-0 left-[76px] right-0 z-10">
      <div className="absolute top-0 w-max rounded-lg border border-line bg-surface p-3 text-[13px] shadow-lg" style={side}>
        <p className="font-bold text-ink">{point.title}</p>
        <dl className="mt-1.5 grid grid-cols-[auto_auto] gap-x-5 gap-y-1 tabular-nums">
          {MEASURES.map((m) => (
            <div key={m.k} className="contents">
              <dt className="flex items-center gap-2 text-text">
                <span className="inline-block h-2.5 w-2.5 rounded-[2px]" style={{ background: m.color }} />
                {m.label}
              </dt>
              <dd className="m-0 text-right font-semibold text-ink">{money(point[m.k])}</dd>
            </div>
          ))}
          <dt className="text-text">Захиалга</dt>
          <dd className="m-0 text-right font-semibold text-ink">{point.orders}</dd>
        </dl>
      </div>
    </div>
  );
}
