"use client";

import Link from "next/link";
import { useState, type RefObject } from "react";
import { GoogleLogin } from "@/components/account/GoogleLogin";
import { send } from "@/components/minii/api";
import { tg } from "@/data/prices";
import { dateMn } from "@/lib/geree/date";
import { PERIOD_DAYS, PLAN_IDS, PLANS, quotaText, REFUND_DAYS, YEAR_SAVES, type PlanId } from "@/lib/pass/plans";
import type { PassView } from "@/lib/pass/service";
import { phone, phoneHref } from "@/lib/site";

/** Чатын зүүн доод буланд: эрхийн үнэ, эсвэл авсан эрхийнх нь үлдэгдэл */
export function PassCard({ pass, onSale, free, onPick }: { pass: PassView | null; onSale: boolean; free: number; onPick: (p?: PlanId) => void }) {
  const a = pass?.active;
  if (!a && !pass?.next && !onSale) return null;
  return (
    <section className="shrink-0 border-t border-line bg-surface p-4" aria-label="AI чатын эрх">
      {a ? (
        <div className="text-[14px] leading-relaxed">
          <h2 className="text-[15px] font-bold text-ink">Таны эрх: {PLANS[a.plan].label}</h2>
          <p>
            <b className="text-ink">{a.left}</b> / {a.quota} хуулийн асуулт үлдсэн.
            {a.renewsAt && ` ${dateMn(a.renewsAt)}-нд шинэчлэгдэнэ.`}
          </p>
          <p>{dateMn(a.endsAt)} хүртэл хүчинтэй.</p>
          <p className="text-[13px] text-muted">Дугаар: {a.orderNo}</p>
        </div>
      ) : (
        onSale && (
          <>
            <h2 className="text-[15px] font-bold text-ink">Эрх авах</h2>
            <p className="mt-0.5 text-[13px] leading-snug">Өдөрт {free}-аас олон хуулийн асуулт асуух бол.</p>
            <ul className="mt-2 space-y-1.5">
              {PLAN_IDS.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => onPick(id)} className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-lg border border-line px-3 py-1.5 text-left transition-colors hover:border-ink">
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold leading-tight text-ink">{PLANS[id].label}</span>
                      {id === "year" && <span className="block text-[12px] leading-tight text-text">{tg(YEAR_SAVES)} хэмнэнэ</span>}
                    </span>
                    <span className="shrink-0 text-[15px] font-bold text-ink">{tg(PLANS[id].priceMnt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )
      )}
      {pass?.next && (
        <p className="mt-1 text-[14px] leading-relaxed">
          Дараагийн эрх ({PLANS[pass.next.plan].label}) {dateMn(pass.next.startsAt)}-нд эхэлнэ.
        </p>
      )}
      {a && onSale && (
        <button type="button" className="link min-h-[44px] text-[14px]" onClick={() => onPick()}>
          Эрхээ сунгах
        </button>
      )}
    </section>
  );
}

/** Эрхээ сонгож, юу авахаа уншаад төлбөрийн хуудас руу орно */
export function PassDialog({
  box,
  plan,
  onPlan,
  pass,
  signedIn,
  onPaid,
}: {
  box: RefObject<HTMLDialogElement | null>;
  plan: PlanId;
  onPlan: (p: PlanId) => void;
  pass: PassView | null;
  signedIn: boolean;
  /** Өмнө эхлүүлсэн төлбөр нь орсон байсан */
  onPaid: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const p = PLANS[plan];

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const r = await send<{ url?: string; paid?: boolean }>("/api/chat/erh", "POST", { plan });
      if (r.url) return location.assign(r.url);
      box.current?.close();
      onPaid();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, болсонгүй. Дахин оролдоно уу.");
    }
    setBusy(false);
  }

  return (
    <dialog
      ref={box}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-[480px] overflow-y-auto rounded-2xl bg-surface p-0 text-text backdrop:bg-ink/50"
      aria-labelledby="erh-h"
      onClick={(e) => e.target === box.current && box.current.close()}
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id="erh-h" className="text-xl font-bold leading-tight text-ink">
            AI чатын эрх
          </h2>
          <button type="button" className="link -mt-2 min-h-[44px] shrink-0 text-[15px]" onClick={() => box.current?.close()}>
            Хаах
          </button>
        </div>
        <fieldset className="mt-3 space-y-2">
          <legend className="sr-only">Хугацаа</legend>
          {PLAN_IDS.map((id) => (
            <label key={id} className={`flex min-h-[60px] cursor-pointer items-center gap-3 rounded-xl border px-4 py-2 transition-colors ${id === plan ? "border-ink bg-bg" : "border-line hover:border-ink"}`}>
              <input type="radio" name="erh" value={id} checked={id === plan} onChange={() => onPlan(id)} className="h-5 w-5 shrink-0 accent-[rgb(var(--ink-rgb))]" />
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold leading-tight text-ink">{PLANS[id].label}</span>
                <span className="block text-[13px] leading-snug">{quotaText(PLANS[id])}</span>
              </span>
              <span className="shrink-0 text-[16px] font-bold text-ink">{tg(PLANS[id].priceMnt)}</span>
            </label>
          ))}
        </fieldset>
        {plan === "year" && <p className="mt-2 text-[14px] leading-snug text-ink">Сарын эрхийг 12 удаа авснаас {tg(YEAR_SAVES)} хэмнэнэ.</p>}
        <ul className="mt-4 list-disc space-y-1 pl-5 text-[14px] leading-relaxed">
          <li>
            {p.days} хоног хүчинтэй. Нэг удаа төлнө, автоматаар сунгагдахгүй.
            {p.periods > 1 && ` Асуултын тоо ${PERIOD_DAYS} хоног бүр шинэчлэгдэнэ, үлдсэн нь шилжихгүй.`}
          </li>
          <li>Хуулийн заалтаас хариулсан асуулт л тооцогдоно. Мэндчилгээ, хууль нь манай санд байхгүй асуулт тооцогдохгүй.</li>
          <li>Нэг ч асуулт асуугаагүй бол {REFUND_DAYS} хоногийн дотор төлбөрийг бүтэн буцаана.</li>
          <li>AI хариулна. Хуулийн зөвлөгөө биш, гэрээ шалгах, гомдол бичих үйлчилгээ орохгүй.</li>
          {pass?.active && pass.active.left > 0 && <li>Шинэ эрх нь одоогийн эрх тань дуусахад эхэлнэ.</li>}
        </ul>
        {error && (
          <p className="mt-3 rounded-lg border border-tertiary/40 px-3 py-2 text-[15px] text-ink" role="alert">
            {error}
          </p>
        )}
        {signedIn ? (
          <button type="button" className="btn-primary mt-4 w-full" disabled={busy} onClick={() => void pay()}>
            {busy ? "Төлбөрийн хуудас нээж байна" : `${tg(p.priceMnt)} төлөх`}
          </button>
        ) : (
          <div className="mt-4 space-y-2">
            <p className="text-[15px] font-semibold leading-snug text-ink">Эрх таны бүртгэлд холбогдох тул эхлээд нэвтэрнэ.</p>
            <GoogleLogin to={`/chat?erh=${plan}`} />
          </div>
        )}
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          QPay эсвэл банкны аппаар төлнө. Төлснөөр{" "}
          <Link href="/terms#erh" className="link" target="_blank" rel="noopener noreferrer">
            эрхийн нөхцөлийг
          </Link>{" "}
          зөвшөөрнө. Асуух бол{" "}
          <a href={phoneHref} className="link whitespace-nowrap">
            {phone}
          </a>
          .
        </p>
      </div>
    </dialog>
  );
}
