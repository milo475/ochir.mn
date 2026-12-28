"use client";

import Link from "next/link";
import { useState, type RefObject } from "react";
import { GoogleLogin } from "@/components/account/GoogleLogin";
import { send } from "@/components/minii/api";
import { tg } from "@/data/prices";
import { dateMn } from "@/lib/geree/date";
import { docsAre, PLAN_IDS, PLANS, quotaText, REFUND_DAYS, type PlanId } from "@/lib/pass/plans";
import type { PassView } from "@/lib/pass/service";
import { phone, phoneHref } from "@/lib/site";

/** Чатын зүүн доод буланд: багцын үнэ, эсвэл авсан багцынх нь үлдэгдэл */
export function PassCard({ pass, onSale, free, onPick }: { pass: PassView | null; onSale: boolean; free: number; onPick: (p?: PlanId) => void }) {
  const open = pass?.open ?? [];
  if (!open.length && !pass?.next && !onSale) return null;
  return (
    <section className="max-h-[50dvh] shrink-0 overflow-y-auto border-t border-line bg-surface p-4" aria-label="Багц">
      {open.map((a, i) => (
        <div key={a.orderNo} className={`text-[14px] leading-relaxed ${i ? "mt-3" : ""}`}>
          <h2 className="text-[15px] font-bold text-ink">Таны багц: {PLANS[a.plan].label}</h2>
          <p>
            <b className="text-ink">{a.left}</b> / {a.quota} хуулийн асуулт үлдсэн.
            {a.renewsAt && ` ${dateMn(a.renewsAt)}-нд шинэчлэгдэнэ.`}
          </p>
          {a.docs > 0 && (
            <p>
              <b className="text-ink">{a.docsLeft}</b> / {a.docs} бичиг үлдсэн.{" "}
              {a.docsLeft > 0 && (
                <Link href="/#songolt" className="link">
                  Бичиг эхлүүлэх
                </Link>
              )}
            </p>
          )}
          <p>{dateMn(a.endsAt)} хүртэл хүчинтэй.</p>
          <p className="text-[13px] text-muted">Дугаар: {a.orderNo}</p>
        </div>
      ))}
      {!open.length && onSale && (
        <>
          <h2 className="text-[15px] font-bold text-ink">Багц авах</h2>
          <p className="mt-0.5 text-[13px] leading-snug">Өдөрт {free}-аас олон хуулийн асуулт, гэрээ, гомдлын бичиг хамтдаа.</p>
          <ul className="mt-2 space-y-1.5">
            {PLAN_IDS.map((id) => (
              <li key={id}>
                <button type="button" onClick={() => onPick(id)} className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-lg border border-line px-3 py-1.5 text-left transition-colors hover:border-ink">
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold leading-tight text-ink">{PLANS[id].label}</span>
                    <span className="block text-[12px] leading-tight text-text">
                      {PLANS[id].quota} асуулт, {PLANS[id].docs} бичиг
                    </span>
                  </span>
                  <span className="shrink-0 text-[15px] font-bold text-ink">{tg(PLANS[id].priceMnt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {pass?.next && (
        <p className="mt-1 text-[14px] leading-relaxed">
          Дараагийн багц ({PLANS[pass.next.plan].label}) {dateMn(pass.next.startsAt)}-нд эхэлнэ.
        </p>
      )}
      {open.length > 0 && onSale && (
        <button type="button" className="link min-h-[44px] text-[14px]" onClick={() => onPick()}>
          Багц нэмж авах
        </button>
      )}
    </section>
  );
}

/** Багцаа сонгож, юу авахаа уншаад төлбөрийн хуудас руу орно */
export function PassDialog({
  box,
  plan,
  onPlan,
  pass,
  signedIn,
  drafting,
  onPaid,
}: {
  box: RefObject<HTMLDialogElement | null>;
  plan: PlanId;
  onPlan: (p: PlanId) => void;
  pass: PassView | null;
  signedIn: boolean;
  /** «Гэрээ бичүүлэх» нээлттэй эсэх */
  drafting: boolean;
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
            Багц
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
        <p className="mt-3 text-[14px] leading-relaxed text-ink">
          <b className="font-semibold">Нэг бичиг</b> гэдэг нь {docsAre(drafting)}. Алийг нь ч сонгож болно.
        </p>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-[14px] leading-relaxed">
          <li>{p.days} хоног хүчинтэй. Нэг удаа төлнө, автоматаар сунгагдахгүй. Ашиглаагүй үлдсэн нь дараагийн багцад шилжихгүй.</li>
          <li>Бичгээ ердийнхөөрөө бөглөөд, төлөхийн оронд «Багцаасаа ашиглах» товч дарна. Манай талаас бичиг гарахгүй бол багцад тань буцааж нэмнэ.</li>
          <li>Хуулийн заалтаас хариулсан асуулт л тооцогдоно. Мэндчилгээ, хууль нь манай санд байхгүй асуулт тооцогдохгүй.</li>
          <li>Нэг ч асуулт, бичиг ашиглаагүй бол {REFUND_DAYS} хоногийн дотор төлбөрийг бүтэн буцаана.</li>
          <li>AI хариулна. Хуулийн зөвлөгөө биш, хуульчаар хянуулах үйлчилгээ багцад орохгүй.</li>
          {pass && (pass.open.length > 0 || pass.next) && <li>{pass.next || pass.open.some((a) => a.left > 0 && a.docsLeft > 0) ? "Шинэ багц өмнөх багц тань дуусахад эхэлнэ." : "Шинэ багц шууд эхэлнэ, өмнөх багцын үлдэгдэл хэвээр."}</li>}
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
            <p className="text-[15px] font-semibold leading-snug text-ink">Багц таны бүртгэлд холбогдох тул эхлээд нэвтэрнэ.</p>
            <GoogleLogin to={`/chat?erh=${plan}`} />
          </div>
        )}
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          QPay эсвэл банкны аппаар төлнө. Төлснөөр{" "}
          <Link href="/terms#erh" className="link" target="_blank" rel="noopener noreferrer">
            багцын нөхцөлийг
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
