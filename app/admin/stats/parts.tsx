import type { ReactNode } from "react";

/** Самбарын жижиг хэсгүүд — сервер талд, тоо бүр бичгээр харагдана (өнгө дангаараа юу ч хэлэхгүй) */
export const BLUE = "#257de0";
export const ORANGE = "#f47230";
/** Хөх нүдэн дээрх бичиг: дэвсгэр нь хангалттай бараан болсон үед л цагаан */
export const onBlue = (alpha: number) => (alpha > 0.85 ? "text-surface" : "text-ink");
export const percent = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "–");

export function Panel({ id, title, hint, children, className = "" }: { id: string; title: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`card min-w-0 p-5 sm:p-6 ${className}`} aria-labelledby={id}>
      <h2 id={id} className="text-base font-bold">
        {title}
      </h2>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-lg border border-dashed border-line p-4 text-sm text-muted">{children}</p>;

export interface Bar {
  key: string;
  label: string;
  value: number;
  /** Тооны доорх тайлбар: «120 нээснээс 43%» */
  note?: string;
  color?: string;
}

/** Хэвтээ баганууд. Нэр нь дээрээ байрлана — утсан дээр урт монгол нэр таслагдахгүй */
export function Bars({ items, max }: { items: Bar[]; max?: number }) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3.5">
      {items.map((i) => (
        <li key={i.key}>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="min-w-0 break-words text-ink">{i.label}</span>
            <span className="shrink-0 text-right tabular-nums">
              {i.note && <span className="mr-2 text-muted">{i.note}</span>}
              <b className="font-semibold text-ink">{i.value}</b>
            </span>
          </div>
          <div className="mt-1.5 h-2.5" aria-hidden>
            {i.value > 0 && <div className="h-full rounded-r-[4px]" style={{ width: `max(2px, ${Math.min(100, (i.value / top) * 100)}%)`, background: i.color ?? BLUE }} />}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Урт жагсаалтын эхний хэд, үлдсэнийг нь дэлгэж үзнэ */
export function MoreBars({ items, show, more }: { items: Bar[]; show: number; more: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <>
      <Bars items={items.slice(0, show)} max={max} />
      {items.length > show && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold text-ink">
            {more} ({items.length - show})
          </summary>
          <div className="mt-4">
            <Bars items={items.slice(show, show + 100)} max={max} />
          </div>
        </details>
      )}
    </>
  );
}

const WEEK = ["Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба", "Ням"];
const slot = (h: number) => `${String(h * 2).padStart(2, "0")}:00–${String(h * 2 + 2).padStart(2, "0")}:00`;

/** Гараг × 2 цаг. Нэг өнгө, их байх тусам бараан; хамгийн завгүй үеийг доор нь үгээр хэлнэ */
export function Hours({ hours }: { hours: number[][] }) {
  const max = Math.max(...hours.flat());
  const best = hours.flatMap((row, d) => row.map((n, h) => ({ n, d, h }))).sort((a, b) => b.n - a.n)[0]!;
  return (
    <>
      <table className="w-full table-fixed border-separate border-spacing-[2px] text-[11px] tabular-nums">
        <thead>
          <tr className="text-muted">
            <th className="w-14 text-left font-normal sm:w-16">
              <span className="sr-only">Гараг</span>
            </th>
            {Array.from({ length: 12 }, (_, h) => (
              <th key={h} className="font-normal" scope="col">
                {String(h * 2).padStart(2, "0")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hours.map((row, d) => (
            <tr key={d}>
              <th scope="row" className="pr-1 text-left font-normal text-text">
                {WEEK[d]}
              </th>
              {row.map((n, h) => {
                const a = n ? 0.12 + 0.88 * (n / max) : 0;
                return (
                  <td key={h} title={`${WEEK[d]}, ${slot(h)}: ${n}`} className={`h-7 rounded-[3px] text-center ${n ? onBlue(a) : "bg-bg text-muted"}`} style={n ? { background: `rgb(28 95 176 / ${a})` } : undefined}>
                    {n || <span className="sr-only">0</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-sm text-text">
        Хамгийн олон зочлолт: {WEEK[best.d]}, {slot(best.h)} ({best.n}).
      </p>
    </>
  );
}
