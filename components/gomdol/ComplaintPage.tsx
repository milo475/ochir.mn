"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { dateMn as dateText } from "@/lib/geree/date";
import type { Fix } from "@/lib/geree/check/fix";
import type { ComplaintView } from "@/lib/gomdol/service";
import { isV2Input, isV2Result, isV3Input, isV3Result, type ComplaintStatus } from "@/lib/gomdol/types";
import { oldStory } from "@/lib/gomdol/v3/input";
import type { PassOffer } from "@/lib/pass/offer";
import { messengerUrl, phone, phoneHref } from "@/lib/site";
import { InAppHint } from "../InAppHint";
import { PayChoice } from "../pass/PayChoice";
import { SaveLink } from "../SaveLink";
import { PagePicker, appendPages, type PageItem } from "../geree/PagePicker";
import { LetterView } from "./LetterView";
import { ResultV2 } from "./v2/ResultV2";
import { Result } from "./v3/Result";
import { Wizard } from "./v3/Wizard";
import { forgetComplaint, saveComplaint } from "./storage";

const POLLING: ComplaintStatus[] = ["AWAITING_PAYMENT", "PAID", "WRITING"];
const WAIT = "Ихэвчлэн хэдэн минут болно";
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
      forgetComplaint(v.id, token);
      setConfirmDelete(false);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  // 30 хоногийн дараа серверээс устсан бичгийн нэр, хаяг хөтөчид үлдэхгүй (Нууцлалын бодлого, 7-р хэсэг)
  useEffect(() => {
    if (v.status === "DELETED") forgetComplaint(v.id, token);
  }, [v.status, v.id, token]);

  const running = v.status === "PAID" || v.status === "WRITING";
  const signed = v.door === "signed";
  const v2Input = isV2Input(v.input) ? v.input : null;
  const flow =
    v.status === "DONE" && isV3Input(v.input) && isV3Result(v.result)
      ? { input: v.input, laws: v.result.laws, ...(v.result.contract ? { contract: { report: v.result.contract, transcript: v.transcript ?? [] }, pages: v.pageCount } : {}) }
      : null;
  /** Гэрээний уншилтаа засах: дүрэм тэр дороо дахин ажиллана */
  const fix = useCallback(
    async (f: Fix): Promise<string | null> => {
      try {
        const r = await fetch(`/api/gomdol/${token}/fix`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
        const body = (await r.json().catch(() => ({}))) as ComplaintView & { error?: string };
        if (!r.ok) return body.error ?? "Уучлаарай, хадгалж чадсангүй. Дахин оролдоно уу.";
        setV(body);
        return null;
      } catch {
        return "Уучлаарай, интернэт холболтоо шалгаад дахин оролдоно уу.";
      }
    },
    [token],
  );
  const edited = () => {
    setEditing(false);
    void refresh();
  };
  const title =
    v.status === "DONE"
      ? v2Input || flow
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
            {signed ? `Төлбөр төлмөгц гэрээг тань уншиж, тайлан, бүх бичгийг тань гаргана. ${WAIT}.` : "Төлбөр орсныг мэдмэгц бүх бичиг тань энд шууд гарна."}
          </p>
          <p className="text-2xl font-bold">{priceText(v.priceMnt)}</p>
          <PayChoice kind="gomdol" token={token} offer={offer} label="QPay эсвэл банкны аппаар төлөх" busy={busy} onPay={() => void pay()} onDone={refresh} />
          <p className="text-[13px] text-muted">Бичсэн мэдээллийг тань 24 цаг хадгална. Энэ хугацаанд төлбөр хийгдээгүй бол автоматаар устна.</p>
        </section>
      )}

      {running && (
        <section className="card p-5 sm:p-6" role="status">
          <p className="text-[17px] font-semibold">
            {v.reading ? `Гэрээг уншиж байна… (${v.pageCount} хуудас)` : signed ? "Гэрээний заалтуудыг хуультай тулгаж байна…" : "Бичгүүдийг тань гаргаж байна…"}
          </p>
          {v.delayed && (
            <p className="mt-3 rounded-lg border border-accent/50 bg-accent-soft p-3.5 text-[15px] leading-relaxed text-ink">
              {signed
                ? "Ердийнхөөс удаж байна, уучлаарай. Бичиг тань бэлэн болтол систем өөрөө үргэлжлүүлэн ажиллана. Дахин төлбөр шаардлагагүй."
                : "Ердийнхөөс удаж байна, уучлаарай. Хуучирсан хуулиар бичиг гаргахгүйн тулд үндэслэл болсон хуулийг нь legalinfo.mn-тэй дахин тулгаж байна. Бэлэн болмогц энэ линк дээр гарна, дахин төлбөр авахгүй."}
            </p>
          )}
          <p className="mt-1 text-[15px] text-muted">{signed ? `${WAIT}. Хуудсаа хааж болно. Дараа нь энэ линкээр ороод үзээрэй.` : "Хэдхэн секунд болно. Хуудсаа хаасан ч энэ линкээр ороод үзэж болно."}</p>
        </section>
      )}

      {v.status === "NEEDS_REVISION" && (
        <section className="space-y-5">
          <div className="rounded-lg border border-accent/50 bg-accent-soft p-4 text-[15px] leading-relaxed text-ink" role="alert">
            {v.message}
          </div>
          {v.revisionAvailable ? (
            <div className="card p-5 sm:p-8">
              <Revise token={token} v={v} onDone={edited} />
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

      {v.status === "DONE" && editing && (
        <section className="card no-print p-5 sm:p-8">
          <Revise token={token} v={v} onDone={edited} onCancel={() => setEditing(false)} />
        </section>
      )}
      {flow && !editing && <Result id={v.id} token={token} {...flow} date={v.doneAt ?? v.createdAt} onEdit={v.revisionAvailable ? () => setEditing(true) : null} onFix={fix} />}

      {/* Хуучин маягтаар бичигдсэн бичгүүд: гарсан хэвээрээ харагдана */}
      {v.status === "DONE" && !editing && isV2Result(v.result) && v2Input && (
        <ResultV2
          token={token}
          result={v.result}
          input={v2Input}
          date={v.doneAt ?? v.createdAt}
        />
      )}
      {v.status === "DONE" && !editing && v.result && !isV2Result(v.result) && !isV3Result(v.result) && <LetterView result={v.result} date={v.doneAt ?? v.createdAt} />}
      {v.status === "DONE" && !editing && !flow && v.revisionAvailable && (
        <section className="card no-print flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-[15px]">Асуултад дахин хариулаад бичгээ шинэчилж болно. Үнэгүй, {signed ? "хэдэн минутад гарна" : "хариулмагц шууд гарна"}.</p>
          <button type="button" className="btn-ghost" onClick={() => setEditing(true)}>
            Бичгээ шинэчлэх
          </button>
        </section>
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

/** Хариултаа засахад бичгүүд нь шууд шинэчлэгдэнэ. Хуучин маягтаар бөглөсөн бол шинээр асууна */
function Revise({ token, v, onDone, onCancel }: { token: string; v: ComplaintView; onDone: () => void; onCancel?: () => void }) {
  return <Wizard mode="revise" door={v.door} token={token} initial={isV3Input(v.reviseInput) ? v.reviseInput : null} story={oldStory(v.reviseInput)} kindFixed={v.kindFixed} onDone={onDone} onCancel={onCancel} />;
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
      <p className="text-[15px] leading-relaxed">Гэрээний бүх хуудсыг тод, бүтнээр нь дахин оруулаарай. Нэмэлт төлбөргүй, уншигдмагц бичгүүд тань гарна.</p>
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
