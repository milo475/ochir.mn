"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { dateMn as dateText } from "@/lib/geree/date";
import { clearDraft, draftKey, readDraft } from "@/lib/gomdol/draft";
import type { ComplaintView } from "@/lib/gomdol/service";
import { isV2Input, isV2Result, type ComplaintStatus } from "@/lib/gomdol/types";
import type { PassOffer } from "@/lib/pass/offer";
import { messengerUrl, phone, phoneHref } from "@/lib/site";
import { InAppHint } from "../InAppHint";
import { PayChoice } from "../pass/PayChoice";
import { SaveLink } from "../SaveLink";
import { PagePicker, appendPages, type PageItem } from "../geree/PagePicker";
import { ComplaintForm } from "./ComplaintForm";
import { LetterView } from "./LetterView";
import { ResultV2 } from "./v2/ResultV2";
import { Wizard } from "./v2/Wizard";
import { forgetComplaint, saveComplaint } from "./storage";
import { WAIT_MINUTES } from "@/lib/gomdol/v2/presummary";

const POLLING: ComplaintStatus[] = ["AWAITING_PAYMENT", "PAID", "WRITING"];
const priceText = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}₮`;

const STEPS = ["Төлбөр", "Бичих", "Бэлэн"] as const;
const stepOf = (s: ComplaintStatus) => (s === "AWAITING_PAYMENT" ? 0 : s === "PAID" || s === "WRITING" || s === "NEEDS_REUPLOAD" ? 1 : 2);

function Progress({ status }: { status: ComplaintStatus }) {
  const at = stepOf(status);
  return (
    <ol className="no-print grid grid-cols-3 gap-2" aria-label="Явц">
      {STEPS.map((s, i) => (
        <li key={s} aria-current={i === at ? "step" : undefined}>
          <span className={`block h-1.5 rounded-full ${i < at ? "bg-ink" : i === at ? "animate-pulse bg-accent" : "bg-line"}`} />
          <span className={`mt-1.5 block text-[12px] ${i === at ? "font-semibold text-ink" : "text-muted"}`}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

function Contact({ orderNo }: { orderNo: string }) {
  return (
    <p className="text-[15px] leading-relaxed">
      Захиалгын дугаар <b className="font-semibold text-ink">{orderNo}</b>-г хэлээрэй:{" "}
      <a href={messengerUrl} target="_blank" rel="noopener noreferrer" className="link">
        Messenger-ээр бичих
      </a>{" "}
      эсвэл{" "}
      <a href={phoneHref} className="link">
        {phone}
      </a>
    </p>
  );
}

export function ComplaintPage({ token, initial, offer }: { token: string; initial: ComplaintView; offer?: PassOffer }) {
  const [v, setV] = useState<ComplaintView>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (initial.status !== "DELETED" && !initial.inAccount) saveComplaint({ id: initial.id, token, type: initial.typeLabel, createdAt: initial.createdAt });
  }, [initial, token]);

  // Засварын маягтад бичээд хуудсаа шинэчилсэн бол маягтыг нээлттэй үлдээнэ (ноорог нь сэргээгдэнэ)
  useEffect(() => {
    if (readDraft(localStorage, draftKey(token))) setEditing(true);
  }, [token]);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch(`/api/gomdol/${token}`, { cache: "no-store" });
      if (r.ok) setV((await r.json()) as ComplaintView);
      // Линк солигдсон — дахин ачаалахад тайлбар нь гарна (app/gomdol/not-found.tsx)
      else if (r.status === 404) location.reload();
    } catch {
      /* сүлжээ — дараагийн удаа */
    }
  }, [token]);

  useEffect(() => {
    if (!POLLING.includes(v.status)) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 3000);
    return () => clearInterval(t);
  }, [v.status, refresh]);

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/gomdol/${token}/pay`, { method: "POST" });
      const body = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!r.ok || !body.url) throw new Error(body.error ?? "Уучлаарай, төлбөрийн хуудас нээгдсэнгүй. Дахин оролдоно уу.");
      location.assign(body.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/gomdol/${token}`, { method: "DELETE" });
      if (!r.ok && r.status !== 404) throw new Error("Уучлаарай, устгаж чадсангүй. Дахин оролдоно уу.");
      forgetComplaint(v.id);
      clearDraft(localStorage, draftKey(token));
      setConfirmDelete(false);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  const running = v.status === "PAID" || v.status === "WRITING";
  const v2Input = isV2Input(v.input) ? v.input : null;
  // Засварын маягтыг бүтээгүй засварынх нь хариултаар бөглөж нээнэ — хүн дахин бичихгүй
  const v1Revise = isV2Input(v.reviseInput) ? null : v.reviseInput;
  const v2Revise = isV2Input(v.reviseInput) ? v.reviseInput : null;
  const signed = v.door === "signed";
  /** Гэрээ хийсэн: уншилт + бичилт (12/19 хэмжилт: 3 хуудас уншихад ~25 сек, бичихэд 1.5–2 мин) */
  const minutes = signed ? WAIT_MINUTES.signed : v2Input ? WAIT_MINUTES.none : "1–3";
  const title =
    v.status === "DONE"
      ? v2Input
        ? "Таны бичгүүд бэлэн"
        : "Таны гомдол бэлэн"
      : v.status === "NEEDS_REVISION"
        ? v.input
          ? "Мэдээллээ засаарай"
          : "Мэдээллээ дахин бөглөөрэй"
        : v.status === "NEEDS_REUPLOAD"
          ? "Гэрээгээ дахин оруулна уу"
          : v.status === "AWAITING_PAYMENT"
            ? "Төлбөр төлөх"
            : signed
              ? "Гэрээ хийсэн — маргаан"
              : "Гомдол бичих";

  return (
    <div className="space-y-6">
      {v.status !== "DELETED" && v.status !== "EXPIRED" && <InAppHint />}
      <div className="no-print">
        <p className="text-[13px] font-semibold text-muted">
          {v.typeLabel} · {dateText(v.createdAt)} · Захиалгын дугаар <span className="text-ink">{v.orderNo}</span>
        </p>
        <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">{title}</h1>
      </div>
      {!["EXPIRED", "DELETED", "FAILED"].includes(v.status) && <Progress status={v.status} />}
      {/* Устсан, хугацаа нь дууссан бичгийн линк хэрэггүй */}
      {v.status !== "DELETED" && v.status !== "EXPIRED" && <SaveLink what="Бичиг" inAccount={v.inAccount} />}

      {v.status === "AWAITING_PAYMENT" && (
        <section className="card space-y-4 p-5 sm:p-6">
          <p className="text-[15px] leading-relaxed">
            {signed
              ? `Төлбөр төлмөгц AI гэрээг тань уншиж, тайлан, шаардлага, нэхэмжлэлийг бичиж эхэлнэ — ихэвчлэн ${minutes} минут.`
              : v2Input
                ? `Төлбөр төлмөгц AI тайлан, шаардлага, нэхэмжлэлийг тань бичиж эхэлнэ — ихэвчлэн ${minutes} минут.`
                : `Төлбөр төлмөгц AI гомдлыг тань бичиж эхэлнэ — ихэвчлэн ${minutes} минут.`}
          </p>
          <p className="text-2xl font-bold">{priceText(v.priceMnt)}</p>
          <PayChoice kind="gomdol" token={token} offer={offer} label="QPay эсвэл банкны аппаар төлөх" busy={busy} onPay={() => void pay()} onDone={refresh} />
          <p className="text-[13px] text-muted">Бичсэн мэдээллийг тань 24 цаг хадгална. Энэ хугацаанд төлбөр хийгдээгүй бол автоматаар устна.</p>
        </section>
      )}

      {running && (
        <section className="card p-5 sm:p-6" role="status">
          <p className="text-[17px] font-semibold">
            {v.reading ? `Гэрээг уншиж байна… (${v.pageCount} хуудас)` : v2Input ? "Тайлан, шаардлага, нэхэмжлэлийг бичиж байна…" : "Гомдлыг тань бичиж байна…"}
          </p>
          {v.delayed && (
            <p className="mt-3 rounded-lg border border-accent/50 bg-accent-soft p-3.5 text-[15px] leading-relaxed text-ink">
              Ердийнхөөс удаж байна, уучлаарай. Бичиг тань бэлэн болтол систем өөрөө үргэлжлүүлэн ажиллана. Дахин төлбөр шаардлагагүй.
            </p>
          )}
          <p className="mt-1 text-[15px] text-muted">Ихэвчлэн {minutes} минут. Хуудсаа хааж болно. Дараа нь энэ линкээр ороод үзээрэй.</p>
        </section>
      )}

      {v.status === "NEEDS_REVISION" && (
        <section className="space-y-5">
          <div className="rounded-lg border border-accent/50 bg-accent-soft p-4 text-[15px] leading-relaxed text-ink" role="alert">
            {v.message}
          </div>
          {v.revisionAvailable ? (
            <div className="card p-5 sm:p-8">
              {v1Revise ? (
                <ComplaintForm priceMnt={v.priceMnt} mode="revise" token={token} initial={v1Revise} onDone={() => void refresh()} />
              ) : (
                <Wizard priceMnt={v.priceMnt} door={v.door} mode="revise" type={v.type} token={token} initial={v2Revise} onDone={() => void refresh()} />
              )}
            </div>
          ) : (
            <Contact orderNo={v.orderNo} />
          )}
        </section>
      )}

      {v.status === "NEEDS_REUPLOAD" && (
        <section className="space-y-5">
          <div className="rounded-lg border border-accent/50 bg-accent-soft p-4 text-[15px] leading-relaxed text-ink" role="alert">
            {v.message}
          </div>
          {v.reuploadAvailable ? <Reupload token={token} onDone={() => void refresh()} /> : <Contact orderNo={v.orderNo} />}
        </section>
      )}

      {v.status === "DONE" && v.message && (
        <p className="no-print rounded-lg border border-accent/50 bg-accent-soft p-4 text-[15px] leading-relaxed text-ink" role="status">
          {v.message}
        </p>
      )}

      {v.status === "DONE" && isV2Result(v.result) && v2Input && (
        <ResultV2
          token={token}
          result={v.result}
          input={v2Input}
          reviseInput={v2Revise ?? v2Input}
          date={v.doneAt ?? v.createdAt}
          priceMnt={v.priceMnt}
          revisionAvailable={v.revisionAvailable}
          onRevised={() => void refresh()}
        />
      )}

      {v.status === "DONE" && v.result && !isV2Result(v.result) && (
        <>
          <LetterView result={v.result} date={v.doneAt ?? v.createdAt} />
          <section className="card no-print space-y-3 p-5">
            {v.revisionAvailable ? (
              editing ? (
                <ComplaintForm
                  priceMnt={v.priceMnt}
                  mode="revise"
                  token={token}
                  initial={v1Revise}
                  onDone={() => {
                    setEditing(false);
                    void refresh();
                  }}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[15px]">Мэдээллээ нэмэх, засах зүйл байна уу? Нэг удаа үнэгүй засаад дахин бичүүлж болно.</p>
                  <button type="button" className="btn-ghost min-h-[40px] text-sm" onClick={() => setEditing(true)}>
                    Засуулах
                  </button>
                </div>
              )
            ) : (
              <p className="text-[14px] text-muted">Үнэгүй засвараа ашигласан байна.</p>
            )}
          </section>
        </>
      )}

      {v.status === "FAILED" && (
        <section className="card space-y-3 p-5 sm:p-6" role="alert">
          <p className="text-[15px] leading-relaxed">{v.message ?? "Гомдол бичигдсэнгүй."}</p>
          <Contact orderNo={v.orderNo} />
        </section>
      )}

      {v.status === "EXPIRED" && (
        <section className="card space-y-3 p-5 sm:p-6">
          <p className="text-[15px] leading-relaxed">Төлбөр 24 цагийн дотор хийгдээгүй тул энэ хүсэлтийг устгасан.</p>
          <Link href={signed ? "/margaan" : "/gomdol"} className="link text-[15px]">
            Дахин эхлэх
          </Link>
        </section>
      )}

      {v.status === "DELETED" && (
        <section className="card p-5 sm:p-6">
          <p className="text-[15px]">Энэ гомдлыг устгасан.</p>
        </section>
      )}

      {error && (
        <p className="no-print rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-[15px] text-ink" role="alert">
          {error}
        </p>
      )}

      {v.status !== "DELETED" && v.status !== "EXPIRED" && (
        <section className="no-print space-y-2 text-[13px] text-muted">
          {v.deleteAt && <p>Энэ гомдол {dateText(v.deleteAt)}-нд автоматаар устна.</p>}
          {confirmDelete ? (
            <p className="flex flex-wrap items-center gap-3">
              <span className="text-ink">Одоо устгах уу? Устгасны дараа сэргээх боломжгүй.</span>
              <button type="button" className="link text-[13px]" onClick={remove} disabled={busy}>
                Тийм, устгах
              </button>
              <button type="button" className="link text-[13px]" onClick={() => setConfirmDelete(false)}>
                Болих
              </button>
            </p>
          ) : (
            <button type="button" className="link text-[13px]" onClick={() => setConfirmDelete(true)}>
              Одоо устгах
            </button>
          )}
        </section>
      )}
    </div>
  );
}

/** Гэрээ уншигдсангүй — дахин оруулах (төлбөр дахин авахгүй) */
function Reupload({ token, onDone }: { token: string; onDone: () => void }) {
  const [items, setItems] = useState<PageItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function send() {
    if (!items.length) return setError("Гэрээнийхээ хуудсыг оруулна уу.");
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      appendPages(form, items);
      const r = await fetch(`/api/gomdol/${token}/reupload`, { method: "POST", body: form });
      const res = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(res.error ?? "Уучлаарай, илгээж чадсангүй. Дахин оролдоно уу.");
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="card space-y-4 p-5 sm:p-8">
      <p className="text-[15px] leading-relaxed">Гэрээний бүх хуудсыг тод, бүтнээр нь дахин оруулаарай. Нэмэлт төлбөргүй, уншигдмагц бичгийг тань бичиж эхэлнэ.</p>
      <PagePicker items={items} onChange={setItems} disabled={busy} />
      {error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-[15px] text-ink" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="btn-primary" onClick={() => void send()} disabled={busy || !items.length}>
        {busy ? "Илгээж байна…" : "Дахин оруулах"}
      </button>
    </div>
  );
}
