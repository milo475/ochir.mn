"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clearDraft, draftKey, readDraft, sameDraft, writeDraft } from "@/lib/gomdol/draft";
import {
  COMPLAINT_TYPE_HINT,
  COMPLAINT_TYPE_LABEL,
  COMPLAINT_TYPES,
  DEMAND_LABEL,
  DEMANDS_FOR,
  LIMITS,
  RECIPIENT_PLACEHOLDER,
  type ComplaintInput,
  type ComplaintType,
  type Demand,
} from "@/lib/gomdol/types";
import { saveComplaint } from "./storage";

const priceText = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}₮`;

const FACTS_PLACEHOLDER =
  "Жишээ: 12-р сарын 1-нд дэлгүүрээс 450 000 төгрөгөөр утас худалдаж авсан. 3 хоногийн дараа дэлгэц нь асахаа больсон. Солиулахаар очиход худалдагч татгалзсан.";

function Chip({ on, onClick, children, disabled }: { on: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-[15px] transition-colors disabled:opacity-60 ${
        on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Гомдлын маягт. `mode="create"` — шинэ гомдол (төлбөр рүү), `mode="revise"` — нэг удаагийн үнэгүй засвар
 * (төрөл өөрчлөгдөхгүй).
 */
export function ComplaintForm({
  priceMnt,
  inPass = false,
  mode = "create",
  token,
  initial,
  onDone,
}: {
  priceMnt: number;
  /** Багцад нь бичиг үлдсэн */
  inPass?: boolean;
  mode?: "create" | "revise";
  token?: string;
  initial?: ComplaintInput | null;
  onDone?: () => void;
}) {
  const [type, setType] = useState<ComplaintType>(initial?.type ?? "shop");
  const [recipient, setRecipient] = useState(initial?.recipient ?? "");
  const [facts, setFacts] = useState(initial?.facts ?? "");
  const [demands, setDemands] = useState<Demand[]>(initial?.demands ?? []);
  const [demandOther, setDemandOther] = useState(initial?.demandOther ?? "");
  const [evidence, setEvidence] = useState(initial?.evidence ?? "");
  const [consent, setConsent] = useState(mode === "revise");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ноорог: хуудсаа шинэчлэх (refresh), хаах үед бичсэн зүйл алга болохгүй — зөвхөн энэ хөтөчид
  const key = draftKey(mode === "revise" ? token : undefined);
  const [hydrated, setHydrated] = useState(false);
  const [restored, setRestored] = useState(false);
  const initialType = initial?.type;
  useEffect(() => {
    const d = readDraft(localStorage, key);
    if (d && (mode === "create" || d.type === initialType)) {
      setType(d.type);
      setRecipient(d.recipient);
      setFacts(d.facts);
      setDemands(d.demands);
      setDemandOther(d.demandOther);
      setEvidence(d.evidence);
      setRestored(true);
    }
    setHydrated(true);
  }, [key, mode, initialType]);
  useEffect(() => {
    if (!hydrated) return;
    const f = { type, recipient, facts, demands, demandOther, evidence };
    if (mode === "revise" && initial && sameDraft(f, initial)) clearDraft(localStorage, key);
    else writeDraft(localStorage, key, f);
  }, [hydrated, key, mode, initial, type, recipient, facts, demands, demandOther, evidence]);

  const discard = () => {
    setType(initial?.type ?? "shop");
    setRecipient(initial?.recipient ?? "");
    setFacts(initial?.facts ?? "");
    setDemands(initial?.demands ?? []);
    setDemandOther(initial?.demandOther ?? "");
    setEvidence(initial?.evidence ?? "");
    clearDraft(localStorage, key);
    setRestored(false);
  };

  const allowed = DEMANDS_FOR[type];
  const pickType = (t: ComplaintType) => {
    setType(t);
    setDemands((ds) => ds.filter((d) => DEMANDS_FOR[t].includes(d)));
  };
  const toggle = (d: Demand) => setDemands((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d]));

  const factsShort = facts.trim().length < LIMITS.facts[0];
  const ready = recipient.trim().length >= LIMITS.recipient[0] && !factsShort && demands.length > 0 && (!demands.includes("other") || demandOther.trim()) && consent;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    const body = { type, recipient, facts, demands, demandOther, evidence, consent: true };
    try {
      const r = await fetch(mode === "create" ? "/api/gomdol" : `/api/gomdol/${token}/revise`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const res = (await r.json().catch(() => ({}))) as { id?: string; token?: string; error?: string };
      if (!r.ok) throw new Error(res.error ?? "Уучлаарай, илгээж чадсангүй. Дахин оролдоно уу.");
      clearDraft(localStorage, key);
      if (mode === "create" && res.id && res.token) {
        saveComplaint({ id: res.id, token: res.token, type: COMPLAINT_TYPE_LABEL[type], createdAt: new Date().toISOString() });
        location.assign(`/gomdol/${res.token}`);
        return;
      }
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-8" noValidate>
      {restored && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-line bg-bg px-4 py-3 text-[14px] text-muted" role="status">
          <span>Өмнө бичсэн зүйлийг тань сэргээлээ. Илгээх хүртэл зөвхөн энэ хөтөчид хадгалагдана.</span>
          <button type="button" className="link text-[14px]" onClick={discard}>
            Арилгах
          </button>
        </div>
      )}
      <fieldset>
        <legend className="text-[17px] font-bold text-ink">Ямар асуудал вэ?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {COMPLAINT_TYPES.map((t) => (
            <Chip key={t} on={type === t} onClick={() => pickType(t)} disabled={mode === "revise" && t !== type}>
              <span className="block font-semibold">{COMPLAINT_TYPE_LABEL[t]}</span>
              <span className={`block text-[13px] ${type === t ? "text-surface/80" : "text-muted"}`}>{COMPLAINT_TYPE_HINT[t]}</span>
            </Chip>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="text-[17px] font-bold text-ink">Хэнд гомдол гаргах вэ?</span>
        <input
          className="field mt-3"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder={RECIPIENT_PLACEHOLDER[type]}
          maxLength={LIMITS.recipient[1]}
          autoComplete="off"
        />
      </label>

      <label className="block">
        <span className="text-[17px] font-bold text-ink">Юу болсон бэ?</span>
        <span className="mt-1 block text-[14px] leading-relaxed text-muted">
          Хэзээ, юу худалдаж авсан эсвэл ямар үйлчилгээ авсан, хэдэн төгрөг төлсөн, юу болсон, та өмнө нь хандсан эсэх. Огноо, дүн, нэрийг үнэн зөв
          бичээрэй — AI зөвхөн таны бичсэнийг ашиглана.
        </span>
        <textarea
          className="field mt-3 min-h-[190px] py-3 leading-relaxed"
          value={facts}
          onChange={(e) => setFacts(e.target.value)}
          placeholder={FACTS_PLACEHOLDER}
          maxLength={LIMITS.facts[1]}
        />
        <span className={`mt-1 block text-right text-[13px] ${factsShort && facts ? "text-accent-strong" : "text-muted"}`}>
          {facts.trim().length} / {LIMITS.facts[1]}
          {factsShort ? ` · ${LIMITS.facts[0]}-аас дээш тэмдэгт` : ""}
        </span>
      </label>

      <fieldset>
        <legend className="text-[17px] font-bold text-ink">Юу хүсч байна?</legend>
        <span className="mt-1 block text-[14px] text-muted">Нэг эсвэл хэд хэдийг сонгоорой.</span>
        <div className="mt-3 flex flex-wrap gap-2">
          {allowed.map((d) => (
            <Chip key={d} on={demands.includes(d)} onClick={() => toggle(d)}>
              {DEMAND_LABEL[d]}
            </Chip>
          ))}
        </div>
        {demands.includes("other") && (
          <input
            className="field mt-3"
            value={demandOther}
            onChange={(e) => setDemandOther(e.target.value)}
            placeholder="Юу хүсч байгаагаа бичнэ үү"
            maxLength={LIMITS.demandOther[1]}
            aria-label="Бусад шаардлага"
          />
        )}
      </fieldset>

      <label className="block">
        <span className="text-[17px] font-bold text-ink">
          Танд ямар баримт байна? <span className="text-[14px] font-normal text-muted">(заавал биш)</span>
        </span>
        <input
          className="field mt-3"
          value={evidence}
          onChange={(e) => setEvidence(e.target.value)}
          placeholder="Жишээ: төлбөрийн баримт, гэрээ, зураг"
          maxLength={LIMITS.evidence[1]}
        />
        <span className="mt-1 block text-[13px] text-muted">Таслалаар тусгаарлавал гомдлын «Хавсралт» хэсэгт жагсаана.</span>
      </label>

      {mode === "create" && (
        <label className="flex items-start gap-3 text-[15px] leading-relaxed">
          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-ink" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>
            <Link href="/terms#gomdol" className="link" target="_blank">
              Үйлчилгээний нөхцөл
            </Link>
            ,{" "}
            <Link href="/privacy#gomdol" className="link" target="_blank">
              нууцлалын бодлогыг
            </Link>{" "}
            зөвшөөрч байна. AI-ийн бичсэн гомдлыг илгээхээсээ өмнө өөрөө уншиж, шалгана.
          </span>
        </label>
      )}

      {error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-[15px] text-ink" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={!ready || busy}>
        {busy ? "Илгээж байна…" : mode === "create" ? (inPass ? "Үргэлжлүүлэх" : `Үргэлжлүүлэх — ${priceText(priceMnt)}`) : "Засаад дахин бичүүлэх — үнэгүй"}
      </button>
    </form>
  );
}
