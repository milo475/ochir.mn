"use client";

import Link from "next/link";
import { Suspense, use, useCallback, useEffect, useMemo, useState } from "react";
import { InAppHint } from "../InAppHint";
import { PayChoice } from "../pass/PayChoice";
import { SaveLink } from "../SaveLink";
import { buildContract, context, contractNotes, type ContractModel } from "@/lib/bichuuleh/build";
import { isPaper } from "@/lib/bichuuleh/catalog";
import { contractDef } from "@/lib/bichuuleh/defs";
import { loadDef } from "@/lib/bichuuleh/load";
import type { DraftView } from "@/lib/bichuuleh/service";
import { group } from "@/lib/bichuuleh/text";
import { EMPTY_DETAILS, type Details, type DraftInput, type DraftResult, type DraftStatus, type FreeDoc } from "@/lib/bichuuleh/types";
import { dateMn } from "@/lib/geree/date";
import type { VerifiedLawRef } from "@/lib/geree/types";
import type { PassOffer } from "@/lib/pass/offer";
import { messengerUrl, phone, phoneHref } from "@/lib/site";
import { DraftWizard } from "./DraftWizard";
import { Basis, Cautions, DetailsForm, Explained, Laws, List, NOTICE, PaperView, Todo } from "./parts";
import { forgetDraft, loadDetails, saveDetails, saveDraft } from "./storage";

const POLLING: DraftStatus[] = ["AWAITING_PAYMENT", "PAID", "WRITING"];
const STEPS = ["Төлбөр", "Бичих", "Бэлэн"] as const;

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

export function DraftPage({ token, initial, offer }: { token: string; initial: DraftView; offer?: PassOffer }) {
  const [v, setV] = useState<DraftView>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (initial.status !== "DELETED" && !initial.inAccount) saveDraft({ id: initial.id, token, type: initial.typeLabel, createdAt: initial.createdAt });
  }, [initial, token]);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch(`/api/bichuuleh/${token}`, { cache: "no-store" });
      if (r.ok) setV((await r.json()) as DraftView);
      // Линк солигдсон — дахин ачаалахад тайлбар нь гарна (not-found.tsx)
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

  // 30 хоногийн дараа серверээс устсан гэрээний нэр, хаяг хөтөчид үлдэхгүй (Нууцлалын бодлого, 7-р хэсэг)
  useEffect(() => {
    if (v.status === "DELETED") forgetDraft(v.id, token);
  }, [v.status, v.id, token]);

  async function act(run: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await run();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
      setBusy(false);
    }
  }
  const pay = () =>
    act(async () => {
      const r = await fetch(`/api/bichuuleh/${token}/pay`, { method: "POST" });
      const body = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!r.ok || !body.url) throw new Error(body.error ?? "Уучлаарай, төлбөрийн хуудас нээгдсэнгүй. Дахин оролдоно уу.");
      location.assign(body.url);
    });
  const remove = () =>
    act(async () => {
      const r = await fetch(`/api/bichuuleh/${token}`, { method: "DELETE" });
      if (!r.ok && r.status !== 404) throw new Error("Уучлаарай, устгаж чадсангүй. Дахин оролдоно уу.");
      forgetDraft(v.id, token);
      setConfirmDelete(false);
      await refresh();
      setBusy(false);
    });

  const running = v.status === "PAID" || v.status === "WRITING";
  const gone = v.status === "DELETED" || v.status === "EXPIRED";
  const paper = v.type === "free" ? v.result?.doc?.form !== "contract" : isPaper(v.type);
  /** Хуулиа тулгаж дуусаагүй бичгийг харуулахгүй */
  const contract = v.input && v.result && (v.type !== "free" || v.result.doc) && (v.status === "DONE" || v.status === "FAILED" || running) ? { input: v.input, result: v.result } : null;
  const at = v.status === "AWAITING_PAYMENT" ? 0 : running || v.status === "NEEDS_REVISION" ? 1 : 2;
  const title = contract
    ? paper
      ? "Таны бичиг бэлэн"
      : "Таны гэрээ бэлэн"
    : v.status === "AWAITING_PAYMENT"
      ? "Төлбөр төлөх"
      : v.status === "NEEDS_REVISION"
        ? "Мэдээллээ дахин бөглөөрэй"
        : paper
          ? "Бичиг бичүүлэх"
          : "Гэрээ бичүүлэх";

  return (
    <div className="space-y-6">
      {!gone && <InAppHint />}
      <div className="no-print">
        <p className="text-[13px] font-semibold text-muted">
          {v.typeLabel} · {dateMn(v.createdAt)} · Захиалгын дугаар <span className="text-ink">{v.orderNo}</span>
        </p>
        <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">{title}</h1>
      </div>
      {!gone && v.status !== "FAILED" && (
        <ol className="no-print grid grid-cols-3 gap-2" aria-label="Явц">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === at ? "step" : undefined}>
              <span className={`block h-1.5 rounded-full ${i < at ? "bg-ink" : i === at ? "animate-pulse bg-accent" : "bg-line"}`} />
              <span className={`mt-1.5 block text-[12px] ${i === at ? "font-semibold text-ink" : "text-muted"}`}>{s}</span>
            </li>
          ))}
        </ol>
      )}
      {!gone && <SaveLink what="Бичиг" inAccount={v.inAccount} />}

      {v.status === "AWAITING_PAYMENT" && (
        <section className="card space-y-4 p-5 sm:p-6">
          <p className="text-[15px] leading-relaxed">Төлбөр орсныг мэдмэгц {paper ? "бичиг" : "гэрээ"} тань энд шууд гарна.</p>
          <p className="text-2xl font-bold">{group(v.priceMnt)}₮</p>
          <PayChoice kind="bichuuleh" token={token} offer={offer} label="QPay эсвэл банкны аппаар төлөх" busy={busy} onPay={() => void pay()} onDone={refresh} />
          <p className="text-[13px] text-muted">Бичсэн мэдээллийг тань 24 цаг хадгална. Энэ хугацаанд төлбөр хийгдээгүй бол автоматаар устна.</p>
        </section>
      )}

      {running && !contract && (
        <section className="card p-5 sm:p-6" role="status">
          <p className="text-[17px] font-semibold">{paper ? "Бичгийг" : "Гэрээг"} тань гаргаж байна…</p>
          <p className="mt-1 text-[15px] text-muted">
            {v.delayed
              ? "Ердийнхөөс удаж байна, уучлаарай. Хуучирсан хуулиар бичиг гаргахгүйн тулд үндэслэл болсон хуулийг нь legalinfo.mn-тэй дахин тулгаж байна. Бэлэн болмогц энэ линк дээр гарна, дахин төлбөр авахгүй."
              : "Хэдхэн секунд болно. Хуудсаа хаасан ч энэ линкээр ороод үзэж болно."}
          </p>
        </section>
      )}
      {v.status === "DONE" && v.message && (
        <p className={NOTICE} role="status">
          {v.message}
        </p>
      )}

      {v.status === "NEEDS_REVISION" && (
        <section className="space-y-5">
          <div className={NOTICE} role="alert">
            {v.message}
          </div>
          <div className="card p-5 sm:p-8">
            <DraftWizard mode="revise" token={token} type={v.type} initial={v.reviseInput} onDone={() => void refresh()} />
          </div>
        </section>
      )}

      {v.status === "FAILED" && (
        <section className="card no-print space-y-3 p-5 sm:p-6" role="alert">
          <p className="text-[15px] leading-relaxed">
            {contract ? "Уучлаарай, алдаа гарлаа. Өмнө гарсан бичиг тань доор хэвээр байна. Бид асуудлыг шалгаж байна." : (v.message ?? "Бичиг гарсангүй.")}
          </p>
          <Contact orderNo={v.orderNo} />
        </section>
      )}

      {contract && editing && (
        <section className="card no-print p-5 sm:p-8">
          <DraftWizard
            mode="revise"
            token={token}
            type={v.type}
            initial={v.reviseInput}
            onCancel={() => setEditing(false)}
            onDone={() => {
              setEditing(false);
              void refresh();
            }}
          />
        </section>
      )}
      {contract && !editing && (
        <Suspense
          fallback={
            <p className="card p-5 text-[15px] text-muted sm:p-6" role="status">
              Ачаалж байна…
            </p>
          }
        >
          <Contract id={v.id} token={token} {...contract} paper={paper} date={v.doneAt ?? v.createdAt} onEdit={v.editable && v.status === "DONE" ? () => setEditing(true) : null} />
        </Suspense>
      )}

      {v.status === "EXPIRED" && (
        <section className="card space-y-3 p-5 sm:p-6">
          <p className="text-[15px] leading-relaxed">Төлбөр 24 цагийн дотор хийгдээгүй тул энэ хүсэлтийг устгасан.</p>
          <Link href="/geree-bichuuleh" className="link text-[15px]">
            Дахин эхлэх
          </Link>
        </section>
      )}
      {v.status === "DELETED" && (
        <section className="card p-5 sm:p-6">
          <p className="text-[15px]">Энэ гэрээг устгасан.</p>
        </section>
      )}

      {error && (
        <p className="no-print rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-[15px] text-ink" role="alert">
          {error}
        </p>
      )}

      {!gone && (
        <section className="no-print space-y-2 text-[13px] text-muted">
          {v.deleteAt && <p>Энэ гэрээ {dateMn(v.deleteAt)}-нд автоматаар устна.{contract && " PDF-ээ татаж хадгалаарай."}</p>}
          {confirmDelete ? (
            <p className="flex flex-wrap items-center gap-3">
              <span className="text-ink">Одоо устгах уу? Устгасны дараа сэргээх боломжгүй.</span>
              <button type="button" className="link text-[13px]" onClick={() => void remove()} disabled={busy}>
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

/** Хуучин бичигт ишилсэн заалт бүр, албан текстээрээ */
function Grounds({ m, doc }: { m: ContractModel; doc: FreeDoc }) {
  const no = new Map(m.sections.flatMap((s) => s.clauses.map((c) => [c.key, c.no] as const)));
  const seen = new Map<string, { law: VerifiedLawRef; at: string[] }>();
  for (const x of doc.sections.flatMap((s) => s.items))
    for (const { ref } of x.law) {
      const key = `${ref.articleId}:${ref.paragraphs[0]?.num ?? ""}`;
      const hit = seen.get(key) ?? { law: ref, at: [] };
      if (no.get(x.id)) hit.at.push(no.get(x.id)!);
      seen.set(key, hit);
    }
  return <Laws rows={[...seen.values()]} />;
}

function Contract({ id, token, input, result, paper, date, onEdit }: { id: string; token: string; input: DraftInput; result: DraftResult; paper: boolean; date: string; onEdit: (() => void) | null }) {
  // Энэ төрлийн заалтууд татагдтал хүлээнэ (lib/bichuuleh/load.ts)
  use(loadDef(input.type));
  const [details, setDetails] = useState<Details>(EMPTY_DETAILS);
  useEffect(() => setDetails(loadDetails(id, token)), [id, token]);
  const change = (d: Details) => {
    setDetails(d);
    saveDetails(id, d);
  };
  const def = contractDef(input.type);
  const m = useMemo(() => buildContract(input, result, details), [input, result, details]);
  const todo = useMemo(() => def.beforeSigning(context(input)), [def, input]);
  const notes = useMemo(() => contractNotes(input), [input]);
  const written = result.doc;
  /** Хуучин захиалга: AI-ийн нэмсэн заалт, тайлбар. `laws`-гүй бол тайлбар нь гэрээг бүхэлд нь давхар тайлбарладаг байсан */
  const old = result.version === 1 ? result : null;
  const more = old && (old.doc || old.laws) ? old : null;
  const cautions = [...notes.cautions.map((n) => ({ text: n.text, law: (n.law && result.laws?.[n.law]) || null, cite: n.law })), ...(more?.cautions ?? []).map((x) => ({ ...x, cite: undefined }))];
  const explanation = [...notes.explanation, ...(more?.explanation ?? [])];
  const no = new Map(m.sections.flatMap((s) => s.clauses.filter((c) => c.ai).map((c) => [c.ai!, c.no] as const)));
  const own = m.sections.flatMap((s) => s.clauses.filter((c) => /^own\d+$/.test(c.key)));

  return (
    <div className="space-y-6">
      {!!old?.unused.length && (
        <List title={written ? "Бичигт ороогүй зүйл" : "Гэрээнд ороогүй зүйл"} note={old.stale ? "Энэ жагсаалт нөхцөлөө өөрчлөхөөс тань өмнө гарсан. Өөрчилсөн зүйл тань одоо гэрээнд орсон байж магадгүй тул гэрээгээ уншиж шалгаарай." : "Таны бичсэнээс эдгээрийг оруулаагүй. Гарын үсэг зурахаасаа өмнө уншаарай."}>
          {old.unused.map((u, i) => (
            <li key={i}>
              <p className="font-semibold text-ink">«{u.quote}»</p>
              <p>{u.reason}</p>
            </li>
          ))}
        </List>
      )}
      {!!old?.questions.length && (
        <List title={paper ? "Тодруулах зүйл" : "Хоёулаа ярилцаж тодруулах зүйл"} note={paper ? "Хариугаа зураастай хэсэгт гараар бөглөөрэй." : "Тохирсон хариугаа тусдаа цаасан дээр бичиж, хоёулаа гарын үсэг зураад гэрээтэйгээ хамт хадгалаарай."}>
          {old.questions.map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </List>
      )}

      <DetailsForm def={def} answers={input.answers} doc={written} paper={paper} details={details} onChange={change} />

      <section aria-labelledby="contract-h">
        <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="contract-h" className="text-xl font-bold">
            {paper ? "Бичиг" : "Гэрээ"}
          </h2>
          {onEdit && (
            <button type="button" className="btn-ghost min-h-[40px] text-sm" onClick={onEdit}>
              {paper ? "Бичгээ засах" : "Нөхцөлөө засах"}
            </button>
          )}
        </div>
        <PaperView m={m} date={date} />
      </section>

      {!!old?.clauses.length && (
        <List title="Таны хэлснээр нэмсэн нөхцөл" note="AI эдгээрийг таны бичсэнээс найруулсан. Санаа тань зөв буусан эсэхийг шалгаарай.">
          {old.clauses.map((c) => (
            <li key={c.id}>
              <p className="font-semibold text-ink">
                {no.get(c.id)}. {c.text}
              </p>
              <p className="text-muted">Таны бичсэн: «{c.basis}»</p>
            </li>
          ))}
        </List>
      )}
      {!!own.length && (
        <List title="Таны өөрийн нэмсэн нөхцөл" note="Эдгээр таны бичсэн үгээр орсон, хуультай тулгасан бэлэн заалт биш. Хоёулаа ижил ойлгож байгаа эсэхээ шалгаарай.">
          {own.map((c) => (
            <li key={c.key} className="font-semibold text-ink">
              {c.no}. {c.text}
            </li>
          ))}
        </List>
      )}
      {old?.stale && <p className={NOTICE}>Та нөхцөлөө өөрчилсөн тул хуучин тайлбар, анхааруулгыг хассан. Доорх тайлбар шинэ нөхцөлөөр тань гарсан.</p>}
      <Explained title={paper ? "Энэ бичиг юу гэсэн үг вэ?" : "Энэ гэрээ юу гэсэн үг вэ?"} items={explanation} />
      <Cautions items={cautions} />
      <Todo title={paper ? "Гарын үсэг зурах, өгөхөөс өмнө" : "Гарын үсэг зурахаас өмнө"} items={todo} />
      {written ? <Grounds m={m} doc={written} /> : result.laws && <Basis m={m} laws={result.laws} />}
      <p className="no-print text-[13px] leading-relaxed text-muted">
        {old ? "Энэ үйлчилгээ хуульчийн зөвлөгөөг орлохгүй." : `Энэ ${paper ? "бичгийг" : "гэрээг"} хуультай тулгасан бэлэн заалтаас таны хариултаар угсарсан. Тохирох эсэхийг нь та өөрөө шийднэ.`} Ашиглахаасаа өмнө эхнээс нь дуустал уншаарай.
      </p>
    </div>
  );
}
