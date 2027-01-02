"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Fix } from "@/lib/geree/check/fix";
import type { CheckView } from "@/lib/geree/service";
import type { PassOffer } from "@/lib/pass/offer";
import { messengerUrl, phone, phoneHref } from "@/lib/site";
import { dateMn as dateText } from "@/lib/geree/date";
import type { CheckStatus } from "@/lib/geree/types";
import { LawyerReview } from "../huulch/LawyerReview";
import { InAppHint } from "../InAppHint";
import { PayChoice } from "../pass/PayChoice";
import { SaveLink } from "../SaveLink";
import { PagePicker, appendPages, type PageItem } from "./PagePicker";
import { ProposalPanel } from "./ProposalPanel";
import { proposalItems } from "@/lib/geree/proposal";
import { ReportView } from "./ReportView";
import { forgetCheck, saveCheck } from "./storage";

const POLLING: CheckStatus[] = ["AWAITING_PAYMENT", "PAID", "READING", "ANALYZING"];
const priceText = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}₮`;

const STEPS = ["Төлбөр", "Унших", "Шалгах", "Тайлан"] as const;
function stepOf(s: CheckStatus): number {
  if (s === "AWAITING_PAYMENT") return 0;
  if (s === "PAID" || s === "READING") return 1;
  if (s === "ANALYZING") return 2;
  return 3;
}

function Progress({ status }: { status: CheckStatus }) {
  const at = stepOf(status);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Явц">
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

export function CheckPage({ token, initial, proposal = false, offer }: { token: string; initial: CheckView; proposal?: boolean; offer?: PassOffer }) {
  const [tab, setTab] = useState<"report" | "proposal">("report");
  const [v, setV] = useState<CheckView>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pages, setPages] = useState<PageItem[]>([]);

  // Энэ хөтөч дээр «Миний шалгалтууд»-д санана (линкээр нээсэн ч)
  useEffect(() => {
    if (initial.status !== "DELETED" && !initial.inAccount) saveCheck({ id: initial.id, token, type: initial.typeLabel, createdAt: initial.createdAt });
  }, [initial, token]);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch(`/api/geree/${token}`, { cache: "no-store" });
      if (r.ok) setV((await r.json()) as CheckView);
      // Линк солигдсон — дахин ачаалахад тайлбар нь гарна (app/geree/not-found.tsx)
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
      const r = await fetch(`/api/geree/${token}/pay`, { method: "POST" });
      const body = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!r.ok || !body.url) throw new Error(body.error ?? "Уучлаарай, төлбөрийн хуудас нээгдсэнгүй. Дахин оролдоно уу.");
      location.assign(body.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
      setBusy(false);
    }
  }

  async function sendAgain() {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      appendPages(form, pages);
      const r = await fetch(`/api/geree/${token}/files`, { method: "POST", body: form });
      if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Уучлаарай, илгээж чадсангүй. Дахин оролдоно уу.");
      setPages([]);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  /** Уншилтыг засах, тал, төрлөө солих: тайлан шинэчлэгдэнэ */
  const fix = useCallback(
    async (f: Fix): Promise<string | null> => {
      try {
        const r = await fetch(`/api/geree/${token}/fix`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
        const body = (await r.json().catch(() => null)) as (CheckView & { error?: string }) | null;
        if (!r.ok || !body?.status) return body?.error ?? "Уучлаарай, хадгалж чадсангүй. Дахин оролдоно уу.";
        setV(body);
        if (f.act === "rules") window.scrollTo({ top: 0 });
        return null;
      } catch {
        return "Интернэт холболтоо шалгаад дахин оролдоно уу.";
      }
    },
    [token],
  );

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/geree/${token}`, { method: "DELETE" });
      if (!r.ok && r.status !== 404) throw new Error("Уучлаарай, устгаж чадсангүй. Дахин оролдоно уу.");
      forgetCheck(v.id);
      setConfirmDelete(false);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  const running = v.status === "PAID" || v.status === "READING" || v.status === "ANALYZING";

  return (
    <div className="space-y-6">
      {v.status !== "DELETED" && v.status !== "EXPIRED" && <InAppHint />}
      <div>
        <p className="text-[13px] font-semibold text-muted">
          {v.typeLabel} · {v.pageCount} хуудас · {dateText(v.createdAt)} · Захиалгын дугаар <span className="text-ink">{v.orderNo}</span>
        </p>
        <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          {v.status === "DONE" ? "Гэрээний шалгалтын тайлан" : "Гэрээ шалгалт"}
        </h1>
      </div>

      {v.status !== "DELETED" && v.status !== "EXPIRED" && <SaveLink what="Тайлан" inAccount={v.inAccount} />}

      {v.status === "AWAITING_PAYMENT" && (
        <section className="card space-y-4 p-5 sm:p-6">
          <Progress status={v.status} />
          <h2 className="text-xl font-bold">Төлбөр хүлээгдэж байна</h2>
          <p className="text-[15px] leading-relaxed">
            Төлбөр ормогц шалгалт автоматаар эхэлнэ. Төлсөн бол хэдэн секунд хүлээгээрэй, хуудас өөрөө шинэчлэгдэнэ.
          </p>
          <PayChoice kind="geree" token={token} offer={offer} label={`${priceText(v.priceMnt)} төлөх`} busy={busy} onPay={() => void pay()} onDone={refresh} />
          {v.deleteAt && <p className="text-[13px] text-muted">Төлбөр хийгдээгүй бол оруулсан хуудсуудыг тань {dateText(v.deleteAt)}-нд автоматаар устгана.</p>}
        </section>
      )}

      {running && (
        <section className="card space-y-4 p-5 sm:p-6" aria-live="polite">
          <Progress status={v.status} />
          <h2 className="text-xl font-bold">{v.status === "ANALYZING" ? "Гэрээг шалгаж байна…" : "Гэрээг уншиж байна…"}</h2>
          <p className="text-[15px] leading-relaxed">
            {v.status === "ANALYZING"
              ? "Гэрээг хоёр удаа тусад нь уншиж, заалтуудыг тогтсон дүрэмтэй тулгаж байна. Ихэвчлэн хэдэн минут болно."
              : "Хуудсуудыг уншиж текст болгож байна. Уншиж дуусмагц зургуудыг устгана."}
          </p>
          {v.delayed && (
            <p className="rounded-lg border border-accent/50 bg-accent-soft p-3.5 text-[15px] leading-relaxed text-ink">
              Ердийнхөөс удаж байна, уучлаарай. Тайлан тань бэлэн болтол систем өөрөө үргэлжлүүлэн ажиллана. Дахин төлбөр шаардлагагүй.
            </p>
          )}
          <p className="text-[13px] text-muted">Энэ хуудсыг хааж болно. Дараа нь линкээрээ ороод үзээрэй.</p>
        </section>
      )}

      {v.status === "NEEDS_REUPLOAD" && (
        <section className="card space-y-4 p-5 sm:p-6">
          <h2 className="text-xl font-bold">Хуудсуудаа дахин оруулна уу</h2>
          {v.message && <p className="text-[15px] leading-relaxed text-ink">{v.message}</p>}
          {v.reuploadAvailable ? (
            <>
              <p className="text-[13px] text-muted">Нэмэлт төлбөргүй. Хуудсууд тань уншигдмагц шалгалт үргэлжилнэ.</p>
              <PagePicker items={pages} onChange={setPages} disabled={busy} />
              <button type="button" className="btn-primary w-full sm:w-auto" disabled={busy || !pages.length} onClick={sendAgain}>
                {busy ? "Илгээж байна…" : "Дахин илгээх"}
              </button>
            </>
          ) : (
            <Contact orderNo={v.orderNo} />
          )}
        </section>
      )}

      {v.status === "FAILED" && (
        <section className="card space-y-3 p-5 sm:p-6">
          <h2 className="text-xl font-bold">{v.refunded ? "Захиалга цуцлагдсан" : "Шалгалт дуусаагүй"}</h2>
          <p className="text-[15px] leading-relaxed text-ink">{v.message ?? "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу."}</p>
          <Contact orderNo={v.orderNo} />
        </section>
      )}

      {v.status === "EXPIRED" && (
        <section className="card space-y-3 p-5 sm:p-6">
          <h2 className="text-xl font-bold">Хугацаа дууссан</h2>
          <p className="text-[15px] leading-relaxed">Төлбөр хийгдээгүй тул оруулсан хуудсуудыг 24 цагийн дараа устгасан.</p>
          <Link href="/geree" className="btn-primary w-full sm:w-auto">
            Шинээр шалгуулах
          </Link>
        </section>
      )}

      {v.status === "DELETED" && (
        <section className="card space-y-3 p-5 sm:p-6">
          <h2 className="text-xl font-bold">Устгагдсан</h2>
          <p className="text-[15px] leading-relaxed">Энэ шалгалтын хуудас, текст, тайланг бүрмөсөн устгасан.</p>
          <Link href="/geree" className="link inline-block text-[15px]">
            Өөр гэрээ шалгуулах
          </Link>
        </section>
      )}

      {v.status === "DONE" && v.report && (
        <>
          <div className="no-print flex flex-wrap gap-3">
            <a href={`/geree/${token}/print`} className="btn-ghost">
              PDF болгох
            </a>
            <button type="button" className="btn-ghost" onClick={() => setConfirmDelete(true)} disabled={busy}>
              Одоо устгах
            </button>
          </div>
          {v.deleteAt && <p className="text-[13px] text-muted">Тайлан, уншсан текст {dateText(v.deleteAt)}-нд автоматаар устна.</p>}
          {v.message && (
            <p className="no-print rounded-lg border border-accent/50 bg-accent-soft p-3.5 text-[15px] leading-relaxed text-ink" role="status">
              {v.message}
            </p>
          )}
          {proposal && proposalItems(v.report, v.transcript).length > 0 && (
            <div className="no-print flex gap-2" role="tablist" aria-label="Бичиг">
              {(
                [
                  ["report", "Тайлан"],
                  ["proposal", "Гэрээнд өөрчлөлт оруулах санал"],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={tab === k}
                  onClick={() => setTab(k)}
                  className={`min-h-[44px] rounded-full border px-4 text-[15px] font-semibold ${tab === k ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          )}
          {proposal && tab === "proposal" ? (
            <ProposalPanel report={v.report} transcript={v.transcript} context={v.context} date={v.createdAt} />
          ) : (
            <ReportView report={v.report} transcript={v.transcript} typeLabel={v.typeLabel} date={v.createdAt} pages={v.pageCount} switches={v.switches} onFix={fix} />
          )}
          <LawyerReview kind="geree" token={token} />
        </>
      )}

      {confirmDelete && (
        <div className="no-print rounded-xl border border-ink bg-surface p-5" role="alertdialog" aria-labelledby="del-h" aria-describedby="del-d">
          <h2 id="del-h" className="text-lg font-bold">
            Бүрмөсөн устгах уу?
          </h2>
          <p id="del-d" className="mt-1 text-[15px]">
            Устгасны дараа тайлан, уншсан текст, хуульчийн хариуг (захиалсан бол) сэргээх боломжгүй.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="btn-dark" onClick={remove} disabled={busy}>
              {busy ? "Устгаж байна…" : "Тийм, устгах"}
            </button>
            <button type="button" className="btn-ghost" onClick={() => setConfirmDelete(false)} disabled={busy}>
              Болих
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 px-3 py-2 text-sm text-ink" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
