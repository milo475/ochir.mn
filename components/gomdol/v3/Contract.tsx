"use client";

import { useMemo } from "react";
import { ReportView } from "@/components/geree/ReportView";
import type { OnFix } from "@/components/geree/report/Fix";
import type { CheckReport } from "@/lib/geree/check/types";
import type { TranscriptPage } from "@/lib/geree/types";
import { termChoices, type TermChoice, type TermPicks } from "@/lib/gomdol/v3/terms";

export interface SignedContract {
  report: CheckReport;
  transcript: TranscriptPage[];
}

/**
 * Гэрээ хийсэн маргаан: гэрээнээс нь аль заалтыг бичигтээ оруулахыг хүн өөрөө сонгоно. Анхнаасаа юу ч сонгоогүй байна:
 * хүний хэлээгүй зүйл бичигт орохгүй. Доор нь гэрээг нь бүтнээр нь шалгасан тайлан.
 */
export function ContractPart({ c, picks, onPick, date, typeLabel, pages, onFix }: { c: SignedContract; picks: TermPicks; onPick: (p: TermPicks) => void; date: string; typeLabel: string; pages: number; onFix?: OnFix }) {
  const all = useMemo(() => termChoices(c.report, c.transcript), [c]);
  const near = all.filter((x) => x.near);
  const rest = all.filter((x) => !x.near);
  const toggle = (k: keyof TermPicks, id: string, on: boolean): TermPicks => ({ ...picks, [k]: on ? [...picks[k].filter((x) => x !== id), id] : picks[k].filter((x) => x !== id) });
  const list = (items: TermChoice[]) => (
    <ul className="space-y-3">
      {items.map((x) => (
        <Term key={x.id} x={x} cited={picks.cite.includes(x.id)} over={picks.limit.includes(x.id)} onCite={(on) => onPick(on ? toggle("cite", x.id, true) : { cite: picks.cite.filter((i) => i !== x.id), limit: picks.limit.filter((i) => i !== x.id) })} onOver={(on) => onPick(toggle("limit", x.id, on))} />
      ))}
    </ul>
  );
  return (
    <>
      <section className="card no-print space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-bold">Бичигтээ гэрээнийхээ аль заалтыг оруулах вэ?</h2>
          <p className="mt-1 text-[15px] leading-relaxed">
            Нөгөө талын зөрчсөн, эсвэл таны шаардлагыг дэмжих заалтыг сонгоорой. Сонгосон заалт бүх бичигт тань үгчлэн орж, гэрээний хуулбар хавсралтад нэмэгдэнэ. Гэрээтэйгээ тулгаж шалгаарай.
          </p>
        </div>
        {all.length === 0 && <p className="text-[15px]">Гэрээнээс тань иш татаж болохоор тод уншигдсан заалт олдсонгүй.</p>}
        {near.length > 0 && list(near)}
        {near.length === 0 ? (
          list(rest)
        ) : (
          rest.length > 0 && (
            <details>
              <summary className="link inline-flex min-h-[44px] cursor-pointer items-center text-[15px]">Гэрээний бусад заалт ({rest.length})</summary>
              <div className="mt-2">{list(rest)}</div>
            </details>
          )
        )}
        <p className="text-[13px] text-muted">Сонголт зөвхөн энэ төхөөрөмж дээр хадгалагдана.</p>
      </section>
      <ReportView report={c.report} transcript={c.transcript} typeLabel={typeLabel} date={date} pages={pages} onFix={onFix} />
    </>
  );
}

function Term({ x, cited, over, onCite, onOver }: { x: TermChoice; cited: boolean; over: boolean; onCite: (on: boolean) => void; onOver: (on: boolean) => void }) {
  return (
    <li className={`rounded-xl border p-4 ${cited ? "border-ink" : "border-line"}`}>
      <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-relaxed">
        <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-ink" checked={cited} onChange={(e) => onCite(e.target.checked)} />
        <span className="min-w-0 break-words">
          <span className="block text-[13px] font-semibold text-muted">{[x.no ? `${x.no} дугаар заалт` : "", `${x.page}-р хуудас`, x.label].filter(Boolean).join(" · ")}</span>
          <span className="text-ink">«{x.quote}»</span>
        </span>
      </label>
      {x.limit && (
        <div className="mt-3 border-t border-line pt-3 text-[15px] leading-relaxed">
          <p className="font-semibold text-ink">{x.limit.title}</p>
          {cited && (
            <label className="mt-2 flex cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-ink" checked={over} onChange={(e) => onOver(e.target.checked)} />
              <span>Энэ нөхцөл хуульд нийцэхгүй байгааг хуулийн заалттай нь бичигтээ дурдах</span>
            </label>
          )}
        </div>
      )}
    </li>
  );
}
