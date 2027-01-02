import type { ReactNode } from "react";
import type { Brief } from "@/lib/gomdol/v3/brief";

/** «Таны хэргийн товч»: юу шаардах, аль шүүх, хураамж */
export function BriefView({ b }: { b: Brief }) {
  const rows: [string, readonly string[]][] = [
    ["Юу шаардах вэ", [...b.asks, ...(b.total ? [`Нийт: ${b.total}`] : [])]],
    ["Шүүхэд хүрвэл", b.court ? [b.court.name, b.court.why] : []],
    ["Улсын тэмдэгтийн хураамж", b.court ? b.fee : []],
  ];
  return (
    <dl className="space-y-3 text-[15px] leading-relaxed">
      {rows.map(
        ([label, lines]) =>
          !!lines.length && (
            <div key={label}>
              <dt className="text-[13px] font-semibold text-muted">{label}</dt>
              {lines.map((l) => (
                <dd key={l} className="text-ink">
                  {l}
                </dd>
              ))}
            </div>
          ),
      )}
    </dl>
  );
}

/** Гарах бичгүүд, өгөх дарааллаар */
export function PaperList({ b, action }: { b: Brief; action?: (p: Brief["papers"][number]) => ReactNode }) {
  return (
    <ol className="space-y-4">
      {b.papers.map((p, i) => (
        <li key={p.key} className="flex gap-3">
          <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-bold text-surface">
            {i + 1}
          </span>
          <div className="min-w-0 flex-1 text-[15px] leading-relaxed">
            <p className="text-[16px] font-bold leading-snug text-ink">{p.title}</p>
            <p>{p.text}</p>
            {action?.(p)}
          </div>
        </li>
      ))}
    </ol>
  );
}
