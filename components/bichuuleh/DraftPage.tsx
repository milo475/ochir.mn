"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { InAppHint } from "../InAppHint";
import { PayChoice } from "../pass/PayChoice";
import { PdfButtons } from "../PdfButtons";
import { PRINT_A4_CSS, PrintStyle } from "../PrintStyle";
import { SaveLink } from "../SaveLink";
import { CopyButton } from "../geree/CopyButton";
import { PrintButton } from "../geree/PrintButton";
import { buildContract, context, contractNotes, contractText, hasBlanks, type ContractModel } from "@/lib/bichuuleh/build";
import { contractDef } from "@/lib/bichuuleh/registry";
import type { DraftView } from "@/lib/bichuuleh/service";
import { group } from "@/lib/bichuuleh/text";
import { EMPTY_DETAILS, type Details, type DraftInput, type DraftResult, type DraftStatus, type FreeDoc, type Person } from "@/lib/bichuuleh/types";
import { dateMn } from "@/lib/geree/date";
import type { VerifiedLawRef } from "@/lib/geree/types";
import { contractPdf } from "@/lib/pdf/document";
import type { PassOffer } from "@/lib/pass/offer";
import { messengerUrl, phone, phoneHref } from "@/lib/site";
import { ContractDocument } from "./ContractDocument";
import { DraftWizard } from "./DraftWizard";
import { EXTRA_MAX, forgetDraft, loadDetails, saveDetails, saveDraft } from "./storage";

const POLLING: DraftStatus[] = ["AWAITING_PAYMENT", "PAID", "WRITING"];
const STEPS = ["Төлбөр", "Бичих", "Бэлэн"] as const;
const NOTICE = "no-print rounded-lg border border-accent/50 bg-accent-soft p-4 text-[15px] leading-relaxed text-ink";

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
  /** Үндсэн гэрээг код гаргадаг тул AI удаан, бүтэлгүйтсэн үед ч өгнө */
  const free = v.type === "free";
  /** Дурын бичгийг AI бүтнээр бичдэг тул үр дүн гартал харуулах зүйл алга */
  const contract = v.input && (!free || v.result?.doc) && (v.status === "DONE" || v.status === "FAILED" || (running && (v.delayed || v.result !== null))) ? v.input : null;
  const at = v.status === "AWAITING_PAYMENT" ? 0 : running || v.status === "NEEDS_REVISION" ? 1 : 2;
  const title = contract
    ? free
      ? "Таны бичиг бэлэн"
      : "Таны гэрээ бэлэн"
    : v.status === "AWAITING_PAYMENT"
      ? "Төлбөр төлөх"
      : v.status === "NEEDS_REVISION"
        ? "Мэдээллээ дахин бөглөөрэй"
        : free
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
          <p className="text-[15px] leading-relaxed">{free ? "Төлбөр төлмөгц бичгийг тань бичиж эхэлнэ. Бүх хуулиас үндэслэлийг нь хайж, хоёр дахин шалгадаг тул 5–15 минут болж магадгүй." : "Төлбөр төлмөгц гэрээг тань бичиж эхэлнэ. Ихэвчлэн 1–3 минут."}</p>
          <p className="text-2xl font-bold">{group(v.priceMnt)}₮</p>
          <PayChoice kind="bichuuleh" token={token} offer={offer} label="QPay эсвэл банкны аппаар төлөх" busy={busy} onPay={() => void pay()} onDone={refresh} />
          <p className="text-[13px] text-muted">Бичсэн мэдээллийг тань 24 цаг хадгална. Энэ хугацаанд төлбөр хийгдээгүй бол автоматаар устна.</p>
        </section>
      )}

      {running && !contract && (
        <section className="card p-5 sm:p-6" role="status">
          <p className="text-[17px] font-semibold">{free ? "Бичгийг" : "Гэрээг"} тань бичиж байна…</p>
          <p className="mt-1 text-[15px] text-muted">{free ? "5–15 минут болж магадгүй." : "Ихэвчлэн 1–3 минут."} Хуудсаа хааж болно. Дараа нь энэ линкээр ороод үзээрэй.</p>
        </section>
      )}
      {running && contract && (
        <p className={NOTICE} role="status">
          {v.result
            ? "Шинэ нөхцөлөөр тань дахин найруулж байна. Бэлэн болтол өмнөх гэрээ тань доор хэвээр байна."
            : "Гэрээний үндсэн заалтууд бэлэн. Таны өөрийн үгээр бичсэн нэмэлт нөхцөл, тайлбар ердийнхөөс удаж байна, уучлаарай. Бэлэн болмогц энд нэмэгдэнэ. Нэмэлт тохиролцоо бичсэн бол түүнийг нэмэгдтэл гарын үсэг зурахгүй хүлээгээрэй."}
        </p>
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
          {v.redraftAvailable ? (
            <div className="card p-5 sm:p-8">
              <DraftWizard mode="revise" token={token} type={v.type} initial={free ? v.reviseInput : null} redraftAvailable onDone={() => void refresh()} />
            </div>
          ) : (
            <Contact orderNo={v.orderNo} />
          )}
        </section>
      )}

      {v.status === "FAILED" && (
        <section className="card no-print space-y-3 p-5 sm:p-6" role="alert">
          <p className="text-[15px] leading-relaxed">
            {contract ? "Уучлаарай, нэмэлт нөхцөл, тайлбарыг тань бичиж чадсангүй. Гэрээний үндсэн заалтууд доор бэлэн байна. Бид асуудлыг шалгаж байна." : (v.message ?? "Гэрээ бичигдсэнгүй.")}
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
            redraftAvailable={v.redraftAvailable}
            onCancel={() => setEditing(false)}
            onDone={() => {
              setEditing(false);
              void refresh();
            }}
          />
        </section>
      )}
      {contract && !editing && <Contract id={v.id} token={token} input={contract} result={v.result} redraft={v.redraftAvailable} date={v.doneAt ?? v.createdAt} onEdit={v.editable && v.status === "DONE" && (!free || v.redraftAvailable) ? () => setEditing(true) : null} />}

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

function Law({ law }: { law: VerifiedLawRef }) {
  return (
    <details className="mt-1 text-[14px]">
      <summary className="link cursor-pointer">
        {law.lawTitle}, {law.paragraphs[0]?.num || law.articleNumber}
      </summary>
      <div className="mt-2 space-y-1 border-l-2 border-line pl-3">
        {law.paragraphs.map((p) => (
          <p key={p.num}>
            {p.num}. {p.text}
          </p>
        ))}
        <a href={law.sourceUrl} target="_blank" rel="noopener noreferrer" className="link">
          legalinfo.mn дээр үзэх
        </a>
      </div>
    </details>
  );
}

/** Дурын бичигт ишилсэн заалт бүр, албан текстээрээ */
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
  if (!seen.size) return null;
  return (
    <List title="Хуулийн үндэслэл" note="Энэ бичиг дараах заалтад тулгуурласан. Дарж албан текстийг нь уншаарай.">
      {[...seen.values()].map(({ law, at }) => (
        <li key={`${law.articleId}:${law.paragraphs[0]?.num ?? ""}`}>
          {law.articleTitle}
          {!!at.length && <span className="text-muted"> ({at.join(", ")}-д)</span>}
          <Law law={law} />
        </li>
      ))}
    </List>
  );
}

function List({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="card no-print p-5 sm:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {note && <p className="mt-1 text-[14px] leading-relaxed text-muted">{note}</p>}
      <ul className="mt-3 space-y-3 text-[15px] leading-relaxed">{children}</ul>
    </section>
  );
}

function Contract({ id, token, input, result, redraft, date, onEdit }: { id: string; token: string; input: DraftInput; result: DraftResult | null; redraft: boolean; date: string; onEdit: (() => void) | null }) {
  const [details, setDetails] = useState<Details>(EMPTY_DETAILS);
  useEffect(() => setDetails(loadDetails(id, token)), [id, token]);
  const change = (d: Details) => {
    setDetails(d);
    saveDetails(id, d);
  };
  const def = contractDef(input.type);
  const m = useMemo(() => buildContract(input, result?.clauses ?? [], details, result?.doc), [input, result, details]);
  const doc = useMemo(() => contractPdf(m, dateMn(date)), [m, date]);
  const todo = useMemo(() => def.beforeSigning(context(input)), [def, input]);
  const notes = useMemo(() => contractNotes(input), [input]);
  /** `laws`-гүй үр дүн: AI гэрээг бүхэлд нь тайлбарладаг байсан хуучин захиалга — кодын тайлбартай давхцуулахгүй */
  const ai = result?.laws ? result : null;
  /** Кодын анхааруулга эхэнд, AI-ийнх араас нь */
  const cautions = [...notes.cautions.map((n) => ({ text: n.text, law: (n.law && ai?.laws?.[n.law]) || null })), ...((result?.doc ? result : ai)?.cautions ?? [])];
  const written = result?.doc;
  const no = new Map(m.sections.flatMap((s) => s.clauses.filter((c) => c.ai).map((c) => [c.ai!, c.no] as const)));

  return (
    <div className="space-y-6">
      <PrintStyle css={PRINT_A4_CSS} />
      {!!result?.unused.length && (
        <List title={written ? "Бичигт ороогүй зүйл" : "Гэрээнд ороогүй зүйл"} note={result.stale ? "Энэ жагсаалт нөхцөлөө өөрчлөхөөс тань өмнө гарсан. Өөрчилсөн зүйл тань одоо гэрээнд орсон байж магадгүй тул гэрээгээ уншиж шалгаарай." : "Таны бичсэнээс эдгээрийг оруулаагүй. Гарын үсэг зурахаасаа өмнө уншаарай."}>
          {result.unused.map((u, i) => (
            <li key={i}>
              <p className="font-semibold text-ink">«{u.quote}»</p>
              <p>{u.reason}</p>
            </li>
          ))}
        </List>
      )}
      {!!result?.questions.length && (
        <List
          title={written ? "Тодруулах зүйл" : "Хоёулаа ярилцаж тодруулах зүйл"}
          note={
            written
              ? redraft
                ? "Хариугаа «Бичгээ засах» хэсэгт нэг дор нэмж бичээрэй. AI бичгийг нэг удаа үнэгүй дахин бичнэ."
                : "Хариугаа зураастай хэсэгт гараар бөглөөрэй."
              : redraft
              ? "Хариугаа хоёулаа тохироод, бүгдийг нь «Нөхцөлөө засах» хэсгийн «Нэмэлт тохиролцоо»-нд нэг дор нэмж бичээрэй. AI гэрээг нэг удаа үнэгүй дахин найруулна."
              : "Тохирсон хариугаа тусдаа цаасан дээр бичиж, хоёулаа гарын үсэг зураад гэрээтэйгээ хамт хадгалаарай."
          }
        >
          {result.questions.map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </List>
      )}

      <DetailsForm input={input} doc={written} details={details} onChange={change} />

      <section aria-labelledby="contract-h">
        <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="contract-h" className="text-xl font-bold">
            {written ? "Бичиг" : "Гэрээ"}
          </h2>
          {onEdit && (
            <button type="button" className="btn-ghost min-h-[40px] text-sm" onClick={onEdit}>
              {written ? "Бичгээ засах" : "Нөхцөлөө засах"}
            </button>
          )}
        </div>
        {hasBlanks(m) && <p className="no-print mb-3 text-[14px] leading-relaxed text-muted">Зураастай хэсгийг дээрх маягтаар, эсвэл хэвлэсний дараа гараар бөглөөрэй.</p>}
        <ContractDocument m={m} />
        <PdfButtons doc={doc} />
        <div className="no-print mt-2 flex flex-wrap items-center gap-2">
          <PrintButton />
          <CopyButton text={contractText(m)} label="Текстийг хуулах" className="!min-h-[44px]" />
        </div>
      </section>

      {!!result?.clauses.length && (
        <List title="Таны хэлснээр нэмсэн нөхцөл" note="AI эдгээрийг таны бичсэнээс найруулсан. Санаа тань зөв буусан эсэхийг шалгаарай.">
          {result.clauses.map((c) => (
            <li key={c.id}>
              <p className="font-semibold text-ink">
                {no.get(c.id)}. {c.text}
              </p>
              <p className="text-muted">Таны бичсэн: «{c.basis}»</p>
            </li>
          ))}
        </List>
      )}
      {result?.stale && <p className={NOTICE}>Та нөхцөлөө өөрчилсөн тул AI-ийн хуучин тайлбар, анхааруулгыг хассан. Доорх тайлбар шинэ нөхцөлөөр тань гарсан.{redraft && " «Нөхцөлөө засах» хэсгээс нэг удаа үнэгүй дахин бичүүлж болно."}</p>}
      {written && <Grounds m={m} doc={written} />}
      {(!written || !!result?.explanation.length) && (
        <List title={written ? "Энэ бичиг юу гэсэн үг вэ?" : "Энэ гэрээ юу гэсэн үг вэ?"}>
          {[...notes.explanation, ...((written ? result : ai)?.explanation ?? [])].map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </List>
      )}
      {!!cautions.length && (
        <List title="Танд анхааруулах зүйл">
          {cautions.map((c, i) => (
            <li key={i}>
              <p>{c.text}</p>
              {c.law && <Law law={c.law} />}
            </li>
          ))}
        </List>
      )}
      <List title="Гарын үсэг зурахаас өмнө">
        {todo.map((x) => (
          <li key={x} className="flex gap-3">
            <span aria-hidden className="mt-1 h-4 w-4 shrink-0 rounded border border-ink" />
            <span>{x}</span>
          </li>
        ))}
      </List>
      <p className="no-print text-[13px] leading-relaxed text-muted">Энэ үйлчилгээ хуульчийн зөвлөгөөг орлохгүй. {written ? "Бичгийг" : "Гэрээг"} ашиглахаасаа өмнө өөрөө уншиж шалгаарай.</p>
    </div>
  );
}

/** Нэр, регистр, хаяг, утас, данс — зөвхөн энэ төхөөрөмжид */
function DetailsForm({ input, doc, details, onChange }: { input: DraftInput; doc?: FreeDoc; details: Details; onChange: (d: Details) => void }) {
  const def = contractDef(input.type);
  const own = def.side(input.answers);
  const party = (k: "a" | "b") => {
    // Захидалд нөгөө талын зөвхөн нэр, хаяг, итгэмжлэлд утаснаас бусад нь ордог
    const other = k !== own ? doc?.form : undefined;
    const set = (f: keyof Person, v: string) => onChange({ ...details, [k]: { ...details[k], [f]: v } });
    return (
      <fieldset key={k} className="space-y-3">
        <legend className="text-[15px] font-bold text-ink">
          {(doc ?? def).roles[k]} {k === own ? "(та)" : "(нөгөө тал)"}
        </legend>
        <Field label="Овог, нэр" value={details[k].name} onChange={(v) => set("name", v)} placeholder="Овог, эцэг (эх)-ийн нэр, нэр" />
        {other !== "letter" && <Field label="Регистрийн дугаар" value={details[k].rd} onChange={(v) => set("rd", v)} max={20} />}
        <Field label="Хаяг" value={details[k].address} onChange={(v) => set("address", v)} />
        {other !== "letter" && other !== "deed" && <Field label="Утас" value={details[k].phone} onChange={(v) => set("phone", v)} max={40} />}
      </fieldset>
    );
  };
  return (
    <section className="card no-print space-y-5 p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-bold">Нэр, хаягаа бөглөх</h2>
        <p className="mt-1 text-[14px] leading-relaxed text-muted">
          Бичмэгц доорх {doc ? "бичигт" : "гэрээнд"} орно. Энэ мэдээлэл зөвхөн энэ төхөөрөмж дээр хадгалагдана, бидэн рүү ч, AI руу ч явахгүй. Хоосон үлдээвэл хэвлээд гараар бөглөж болно.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">{[own, own === "a" ? "b" : "a"].filter((k) => !doc || doc.roles[k as "a" | "b"]).map((k) => party(k as "a" | "b"))}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        {def.privateFields(input.answers).map((f) => (
          <Field key={f.key} label={f.label} placeholder={f.placeholder} max={f.multiline ? EXTRA_MAX : 100} multiline={f.multiline} value={details.extra[f.key] ?? ""} onChange={(v) => onChange({ ...details, extra: { ...details.extra, [f.key]: v } })} />
        ))}
        <Field label={doc ? "Бичиг үйлдсэн газар" : "Гэрээ хийх газар"} value={details.place} max={100} onChange={(v) => onChange({ ...details, place: v })} />
        <Field label={doc ? "Огноо" : "Гэрээний огноо"} type="date" value={details.date} onChange={(v) => onChange({ ...details, date: v })} />
      </div>
    </section>
  );
}

function Field({ label, value, onChange, placeholder, max = 200, type = "text", multiline }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; max?: number; type?: "text" | "date"; multiline?: boolean }) {
  return (
    <label className={multiline ? "block sm:col-span-2" : "block"}>
      <span className="text-[14px] font-semibold">{label}</span>
      {multiline ? (
        <textarea className="field mt-1 min-h-[110px]" autoComplete="off" rows={4} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="field mt-1" type={type} autoComplete="off" value={value} maxLength={type === "text" ? max : undefined} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}
