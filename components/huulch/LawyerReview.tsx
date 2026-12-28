"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { tg } from "@/data/prices";
import { dateTimeMn } from "@/lib/geree/date";
import type { ReviewView } from "@/lib/huulch/service";
import type { ReviewKind } from "@/lib/huulch/store";

const QUESTION_MAX = 1500;

/** Бэлэн бичгийн доор: хуульчид уншуулж, асуултаа асуух (нэмэлт төлбөртэй). Хаалттай, захиалгагүй бол юу ч харагдахгүй */
export function LawyerReview({ kind, token }: { kind: ReviewKind; token: string }) {
  const [v, setV] = useState<ReviewView | null>(null);
  const api = `/api/${kind}/${token}/huulch`;
  const load = useCallback(async () => {
    try {
      const r = await fetch(api, { cache: "no-store" });
      if (r.ok) setV((await r.json()) as ReviewView);
    } catch {
      /* нэмэлт хэсэг — бичиг өөрөө харагдсаар байна */
    }
  }, [api]);
  useEffect(() => {
    // Эхний ачаалалт; дараа нь төлбөр, хариуг минут тутам
    void Promise.resolve().then(load);
  }, [load]);
  const waiting = !!v?.review && (v.review.status === "AWAITING_PAYMENT" || v.review.status === "PAID") && !v.review.refunded;
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 15_000);
    return () => clearInterval(t);
  }, [waiting, load]);
  return v && <LawyerReviewView v={v} api={api} />;
}

export function LawyerReviewView({ v, api }: { v: ReviewView; api: string }) {
  const r = v.review;
  const paid = r && (r.status === "PAID" || r.status === "ANSWERED");
  if (!v.open && !paid) return null;
  return (
    <section className="card no-print space-y-4 p-5 sm:p-6" aria-labelledby="lawyer-h">
      <h2 id="lawyer-h" className="text-xl font-bold">
        {r?.status === "ANSWERED" && !r.refunded ? "Хуульчийн хариу" : "Хуульчаар хянуулах"}
      </h2>
      {paid ? <Ordered v={v} r={r} /> : <Order v={v} api={api} />}
    </section>
  );
}

function Ordered({ v, r }: { v: ReviewView; r: NonNullable<ReviewView["review"]> }) {
  if (r.refunded) return <p className="text-[15px] leading-relaxed">Захиалга {r.orderNo}: төлбөрийг тань буцаасан.</p>;
  return (
    <>
      {r.answer ? (
        <>
          <p className="whitespace-pre-wrap text-[16px] leading-relaxed text-ink">{r.answer}</p>
          <p className="text-[14px] text-muted">
            {v.name}
            {r.answeredAt && ` · ${dateTimeMn(r.answeredAt)}`} · Захиалга {r.orderNo}
          </p>
        </>
      ) : (
        <p className="text-[15px] leading-relaxed" role="status">
          Төлбөр орсон. Захиалгын дугаар <b className="font-semibold text-ink">{r.orderNo}</b>. {v.name} бичгийг тань уншиж байна.
          {r.dueAt && ` Хариу ${dateTimeMn(r.dueAt)} гэхэд энэ хуудсанд гарна.`}
        </p>
      )}
      {r.question && (
        <details>
          <summary className="cursor-pointer py-2 text-[15px] font-semibold text-ink">Таны асуулт</summary>
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{r.question}</p>
        </details>
      )}
    </>
  );
}

function Order({ v, api }: { v: ReviewView; api: string }) {
  const [question, setQuestion] = useState(v.review?.question ?? "");
  const [phone, setPhone] = useState(v.review?.phone ?? "");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missing = [...(question.trim().length >= 10 ? [] : ["асуултаа бичих"]), ...(phone.replace(/\D/g, "").length >= 8 ? [] : ["утасны дугаар"]), ...(ok ? [] : ["зөвшөөрөл"])];

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, phone, consent: ok }) });
      const b = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!r.ok || !b.url) throw new Error(b.error ?? "Уучлаарай, төлбөрийн хуудас нээгдсэнгүй. Дахин оролдоно уу.");
      location.assign(b.url);
    } catch (e) {
      setError(e instanceof Error && !(e instanceof TypeError) ? e.message : "Уучлаарай, интернэт холболтоо шалгаад дахин оролдоно уу.");
      setBusy(false);
    }
  }

  return (
    <>
      <p className="text-[15px] leading-relaxed">
        {v.name} энэ бичгийг тань өөрөө уншиж, асуултад тань бичгээр хариулна. Төлснөөс хойш {v.hours} цагийн дотор хариу нь энэ хуудсанд гарна. Хариулж чадахгүй бол төлбөрийг тань буцаана.
      </p>
      {v.review?.status === "AWAITING_PAYMENT" && <p className="text-[15px] text-ink">Төлбөр хараахан орж ирээгүй байна. Төлсөн бол хэдэн секунд хүлээгээрэй.</p>}
      <label className="block">
        <span className="text-[15px] font-semibold text-ink">Хуульчаас юу асуух вэ?</span>
        <textarea className="field mt-1 min-h-[120px] py-3" value={question} maxLength={QUESTION_MAX} onChange={(e) => setQuestion(e.target.value)} />
      </label>
      <label className="block">
        <span className="text-[15px] font-semibold text-ink">Утас</span>
        <span className="block text-[14px] text-muted">Тодруулах зүйл гарвал хуульч холбогдоно</span>
        <input className="field mt-1" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </label>
      <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--ink-rgb))]" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <span>
          Энэ бичиг, гэрээний уншилт, асуулт, утсыг минь {v.name} үзэхийг зөвшөөрч байна.{" "}
          <Link href="/privacy#huulch" className="link" target="_blank" rel="noopener noreferrer">
            Дэлгэрэнгүй
          </Link>
        </span>
      </label>
      {error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 px-3 py-2 text-[15px] text-ink" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="btn-primary w-full sm:w-auto" disabled={busy || missing.length > 0} onClick={pay}>
        {busy ? "Нээж байна…" : `${tg(v.priceMnt)} төлж хянуулах`}
      </button>
      {missing.length > 0 && <p className="text-[14px] text-muted">Үлдсэн нь: {missing.join(", ")}.</p>}
    </>
  );
}
