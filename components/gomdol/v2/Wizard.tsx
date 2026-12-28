"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { COMPLAINT_TYPE_HINT, COMPLAINT_TYPE_LABEL, DEMANDS_FOR, demandLabel, type ComplaintType, type Demand, type Door } from "@/lib/gomdol/types";
import { UB_DISTRICTS, type District } from "@/lib/gomdol/v2/courts";
import { EMPTY_ME, type Me } from "@/lib/gomdol/v2/docs";
import { MONEY_DEMANDS, complaintInputV2Z, normalizeAnswer, parseMoney, type ComplaintInputV2, type ComplaintInputV2Raw } from "@/lib/gomdol/v2/input";
import { preSummary } from "@/lib/gomdol/v2/presummary";
import { clearWizard, loadMe, readWizard, saveMe, saveWizard, wizardKey } from "@/lib/gomdol/v2/local";
import { LIMITS_V2, UNKNOWN, YES_NO, evidenceFor, type Question } from "@/lib/gomdol/v2/questions";
import { startWizard, withType } from "@/lib/gomdol/v2/start";
import { needsContract, typeChoices, wizardProgress, wizardSteps, type Step, type StepsInput } from "@/lib/gomdol/v2/steps";
import { PayNote } from "../../PayNote";
import { PagePicker, appendPages, pageTotal, type PageItem } from "../../geree/PagePicker";
import { PreSummaryCard } from "./PreSummaryCard";
import { trackStart, trackSubmitted, useFormSteps } from "@/components/stats/track";
import { saveComplaint } from "../storage";

/**
 * Гомдол v2 — асуулт бүр тусдаа дэлгэцэнд (явцын мөр, Буцах / Цааш). Хариулт бүр хөтөчид ноорогоор хадгалагдана.
 * Хувийн мэдээлэл (Me) зөвхөн энэ төхөөрөмжид — API-д илгээхгүй.
 */

interface WizardState {
  type: ComplaintType | null;
  party: { name: string; kind: "org" | "person"; district: District | ""; address: string; regNo: string; phone: string };
  answers: Record<string, string>;
  evidence: string[];
  evidenceOther: string;
  demands: Demand[];
  amounts: Partial<Record<Demand, string>>;
  demandOther: string;
  extra: string;
}

const EMPTY: WizardState = {
  type: null,
  party: { name: "", kind: "org", district: "", address: "", regNo: "", phone: "" },
  answers: {},
  evidence: [],
  evidenceOther: "",
  demands: [],
  amounts: {},
  demandOther: "",
  extra: "",
};

const priceText = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}₮`;
const moneyText = (s: string) => {
  const n = parseMoney(s);
  return n === null ? s : `${priceText(n).replace("₮", "")} төгрөг`;
};

function fromInput(i: ComplaintInputV2): WizardState {
  return {
    type: i.type,
    party: { ...i.party },
    answers: { ...i.answers },
    evidence: [...i.evidence],
    evidenceOther: i.evidenceOther,
    demands: i.demands.map((d) => d.id),
    amounts: Object.fromEntries(i.demands.filter((d) => d.amount !== null).map((d) => [d.id, String(d.amount)])),
    demandOther: i.demandOther,
    extra: i.extra,
  };
}

function toRaw(s: WizardState, door: Door, followUps: { q: string; a: string }[] = []): ComplaintInputV2Raw {
  return {
    v: 2,
    type: s.type ?? "other",
    door,
    party: { ...s.party, district: (s.party.district || "other") as District },
    answers: s.answers,
    evidence: s.evidence,
    evidenceOther: s.evidenceOther,
    demands: s.demands.map((id) => ({ id, amount: MONEY_DEMANDS.includes(id) ? parseMoney(s.amounts[id] ?? "") : null })),
    demandOther: s.demandOther,
    extra: s.extra,
    followUps,
  };
}

function stepError(step: Step, s: WizardState, pages = 0): string | null {
  switch (step.key) {
    case "contract":
      return pages > 0 ? null : "Гэрээнийхээ хуудсыг (зураг эсвэл PDF) оруулаад үргэлжлүүлээрэй.";
    case "type":
      return s.type ? null : "Асуудлынхаа төрлийг сонгоорой.";
    case "party":
      if (s.party.name.trim().length < 2) return "Хэнтэй маргаантай байгаагаа (нэр) бичээрэй.";
      if (!s.party.district) return "Хаана байрладгийг сонгоорой.";
      return null;
    case "q": {
      const v = (s.answers[step.q.id] ?? "").trim();
      if (!v) return step.q.required ? (step.q.unknownAllowed ? "Хариултаа бичээрэй. Мэдэхгүй бол «Мэдэхгүй» гэж дараарай." : "Энэ асуултад хариулаад үргэлжлүүлээрэй.") : null;
      return normalizeAnswer(step.q, v) === null ? (step.q.kind === "money" ? "Дүнгээ тоогоор бичээрэй (ж: 450 000)." : "Хариултаа нэг шалгаарай.") : null;
    }
    case "demands": {
      if (!s.demands.length) return "Юу хүсч байгаагаа сонгоорой.";
      if (s.demands.includes("other") && !s.demandOther.trim()) return "«Бусад» шаардлагаа бичээрэй.";
      const bad = s.demands.find((d) => MONEY_DEMANDS.includes(d) && (s.amounts[d] ?? "").trim() && parseMoney(s.amounts[d] ?? "") === null);
      return bad ? "Дүнгээ тоогоор бичээрэй (ж: 450 000)." : null;
    }
    default:
      return null;
  }
}

/** Хэмжилтийн алхмын нэр (lib/stats/form-steps.ts) */
const stepId = (s: Step) => (s.key === "q" ? `q.${s.q.id}` : s.key);

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-[15px] transition-colors ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"}`}
    >
      {children}
    </button>
  );
}

export function Wizard({
  priceMnt,
  door = "none",
  mode = "create",
  type = null,
  preset = null,
  inPass = false,
  token,
  initial,
  followUps,
  onDone,
}: {
  priceMnt: number;
  /** Багцад нь бичиг үлдсэн: төлөх, ашиглах сонголт дараагийн хуудсанд */
  inPass?: boolean;
  /** «signed» — гэрээ хийсэн хаалга (/margaan): гэрээ оруулах алхамтай, multipart илгээлт */
  door?: Door;
  mode?: "create" | "revise";
  /** Засварт төрөл сонгох алхам байхгүй — хариулт нь устсан (`initial` null) ч төрөл нь мэдэгдэнэ */
  type?: WizardState["type"];
  /** Нүүрний дүрстэй товчноос сонгосон төрөл (`?type=`) — төрлийн алхмыг давтан асуухгүй */
  preset?: ComplaintType | null;
  token?: string;
  initial?: ComplaintInputV2 | null;
  /** Засварт: AI-ийн нэмэлт асуултын хариу (заавал биш) */
  followUps?: { q: string; a: string }[];
  onDone?: () => void;
}) {
  const key = wizardKey(mode === "revise" ? token : undefined, door);
  // Гэрээний файл ноорогт хадгалагдахгүй (хэмжээ) — хуудас сэргээвэл дахин сонгоно
  const [pages, setPages] = useState<PageItem[]>([]);
  const withContract = needsContract({ door, mode });
  /** Маягтын анхны байдал — үүнээс өөрчлөгдсөн үед л ноорог хадгална */
  const [base] = useState<WizardState>(() => (initial ? fromInput(initial) : { ...EMPTY, type }));
  const [s, setS] = useState<WizardState>(() => (preset ? withType(base, preset, door) : base));
  const [i, setI] = useState(preset ? 1 : 0);
  /** Гэрээгээ дахин оруулаад буцаж очих алхам */
  const [resume, setResume] = useState<number | null>(null);
  const [me, setMe] = useState<Me>(EMPTY_ME);
  const [restored, setRestored] = useState(false);
  /** Хэмжилт: ижил төрлийн ноорогоо үргэлжлүүлж байгаа — алхам, «эхэлсэн»-ийг дахин тоолохгүй */
  const [resumed, setResumed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [consent, setConsent] = useState(mode === "revise");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  /** Хэмжилт: эхний алхмыг (төрөл) давахад «эхэлсэн» нэг удаа */
  const started = useRef(false);

  useEffect(() => {
    setMe(loadMe());
    const d = readWizard<WizardState>(key, base);
    const draft = d && { step: d.step, state: { ...EMPTY, ...d.state, party: { ...EMPTY.party, ...d.state.party } } };
    const from = startWizard({ draft, preset, base, door });
    if (from) {
      setS(from.state);
      setI(from.step);
      setRestored(from.restored);
    }
    if (draft && (!preset || draft.state.type === preset)) {
      setResumed(true);
      started.current = true;
    }
    if (preset) {
      if (!started.current) {
        started.current = true;
        trackStart(door === "signed" ? "margaan" : "gomdol", preset);
      }
      // Дахин ачаалахад нүүрнээс сонгосон төрөл дараа нь сольсон төрлийг дарахгүй
      window.history.replaceState(null, "", window.location.pathname);
    }
    setHydrated(true);
  }, [key, base, preset, door]);

  const flow: StepsInput = useMemo(() => ({ type: s.type, answers: s.answers, door, mode }), [s.type, s.answers, door, mode]);
  const steps = useMemo(() => wizardSteps(flow), [flow]);
  const idx = Math.min(i, steps.length - 1);
  const step = steps[idx]!;
  const stat = useFormSteps(door === "signed" ? "margaan" : "gomdol", stepId(step), idx, hydrated && mode === "create", resumed);
  const progress = wizardProgress(step, flow);
  const contractAt = steps.findIndex((x) => x.key === "contract");
  /** Ноорог сэргээсэн ч файл нь хадгалагддаггүй — гэрээний алхмыг өнгөрсөн бол сануулна */
  const contractLost = restored && contractAt >= 0 && idx > contractAt && pages.length === 0;
  // «Хянах» алхам: төлөхөөс өмнөх үнэгүй товч дүн (кодоор); хариулт бүрэн бус бол харуулахгүй
  const pre = useMemo(() => {
    if (step.key !== "review" || mode !== "create" || !s.type) return null;
    const r = complaintInputV2Z.safeParse(toRaw(s, door));
    return r.success ? preSummary(r.data) : null;
  }, [step.key, mode, s, door]);

  useEffect(() => {
    if (hydrated) saveWizard(key, idx, s, base);
  }, [hydrated, key, idx, s, base]);

  const go = (n: number, back: number | null = null) => {
    setError(null);
    setResume(back);
    setI(Math.max(0, Math.min(n, steps.length - 1)));
    requestAnimationFrame(() => heading.current?.focus());
  };
  /** Алхам руу үсрэх; гэрээ рүү бол оруулаад одоогийн алхамдаа буцна (дундах асуултуудыг дахин дамжихгүй) */
  const jump = (n: number) => go(n, steps[n]?.key === "contract" ? idx : null);
  const next = () => {
    const e = stepError(step, s, pageTotal(pages));
    if (e) {
      stat.block(stepId(step));
      return setError(e);
    }
    if (step.key === "type") hitStart(s.type);
    go(step.key === "contract" && resume !== null ? resume : idx + 1);
  };
  const hitStart = (t: ComplaintType | null) => {
    if (mode !== "create" || started.current) return;
    started.current = true;
    trackStart(door === "signed" ? "margaan" : "gomdol", t);
  };
  /** Төрлөө дармагц шууд дараагийн алхам — утсанд «Цааш» товч урт жагсаалтын доор харагдахгүй байсан */
  const pickType = (t: ComplaintType) => {
    setS((x) => withType(x, t, door));
    hitStart(t);
    setError(null);
    setResume(null);
    setI(1);
    requestAnimationFrame(() => heading.current?.focus());
  };
  const set = (patch: Partial<WizardState>) => setS((x) => ({ ...x, ...patch }));
  const answer = (id: string, v: string) => setS((x) => ({ ...x, answers: { ...x.answers, [id]: v } }));
  const updateMe = (k: keyof Me, v: string) =>
    setMe((m) => {
      const n = { ...m, [k]: v };
      saveMe(n);
      return n;
    });

  function discard() {
    clearWizard(key);
    setS(base);
    setI(0);
    setResume(null);
    setRestored(false);
  }

  async function submit() {
    for (const [n, st] of steps.entries()) {
      const e = stepError(st, s, pageTotal(pages));
      if (e) {
        stat.block(stepId(st));
        jump(n);
        setError(e);
        return;
      }
    }
    setBusy(true);
    setError(null);
    try {
      let r: Response;
      if (withContract) {
        // Гэрээ хийсэн: асуултын хариу (JSON) + гэрээний хуудас нэг multipart хүсэлтээр
        const form = new FormData();
        form.append("input", JSON.stringify(toRaw(s, door)));
        form.append("consent", "1");
        appendPages(form, pages);
        r = await fetch("/api/gomdol", { method: "POST", body: form });
      } else {
        const body = { ...toRaw(s, door, followUps ?? []), consent: true };
        r = await fetch(mode === "create" ? "/api/gomdol" : `/api/gomdol/${token}/revise`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }
      const res = (await r.json().catch(() => ({}))) as { id?: string; token?: string; error?: string };
      if (!r.ok) throw new Error(res.error ?? "Уучлаарай, илгээж чадсангүй. Дахин оролдоно уу.");
      clearWizard(key);
      if (mode === "create" && res.id && res.token) {
        const label = COMPLAINT_TYPE_LABEL[s.type!];
        stat.finish();
        trackSubmitted(door === "signed" ? "/margaan" : "/gomdol", "/gomdol/*");
        saveComplaint({ id: res.id, token: res.token, type: door === "signed" ? `Гэрээ хийсэн · ${label}` : label, createdAt: new Date().toISOString() });
        location.assign(`/gomdol/${res.token}`);
        return;
      }
      onDone?.();
    } catch (e) {
      stat.block("review");
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  const label = (() => {
    switch (step.key) {
      case "type":
        return "Ямар асуудал гарсан бэ?";
      case "party":
        return "Хэнтэй маргаантай байна вэ?";
      case "q":
        return step.q.label;
      case "evidence":
        return "Танд ямар нотлох баримт байна вэ?";
      case "demands":
        return "Юу хүсч байна вэ?";
      case "extra":
        return "Нэмж хэлэх зүйл байна уу?";
      case "contract":
        return "Гэрээгээ оруулна уу";
      case "me":
        return "Таны мэдээлэл";
      case "review":
        return "Шалгаад илгээх";
    }
  })();

  return (
    <div className="space-y-5">
      {restored && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-line bg-bg px-4 py-3 text-[14px]" role="status">
          Өмнө бичсэн хариултуудыг тань сэргээлээ.
          <button type="button" className="link text-[14px]" onClick={discard}>
            Арилгах
          </button>
          {contractLost && (
            <span className="basis-full">
              Гэрээний файл ноорогт хадгалагддаггүй тул дахин оруулаарай.{" "}
              <button type="button" className="link text-[14px]" onClick={() => jump(contractAt)}>
                Гэрээгээ оруулах
              </button>
            </span>
          )}
        </p>
      )}

      <div>
        <div className="flex items-center justify-between text-[13px] font-semibold text-muted">
          <span>{s.type ? `${progress.at} / ${progress.total}` : "Асуудлаа сонгоод эхлээрэй"}</span>
          {s.type && <span>{COMPLAINT_TYPE_LABEL[s.type]}</span>}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: s.type ? `${(progress.at / progress.total) * 100}%` : "6%" }} />
        </div>
      </div>

      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (step.key === "review") void submit();
          else next();
        }}
      >
        <div>
          <h2 ref={heading} tabIndex={-1} className="scroll-mt-24 text-[22px] font-bold leading-snug tracking-tight outline-none sm:text-2xl">
            {label}
          </h2>
          {step.key === "q" && step.q.help && <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{step.q.help}</p>}
        </div>

        {step.key === "type" && (
          <div className="grid gap-2 sm:grid-cols-2">
            {typeChoices(door).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={s.type === t}
                onClick={() => pickType(t)}
                className={`rounded-xl border p-4 text-left transition-colors ${s.type === t ? "border-ink bg-ink text-surface" : "border-line bg-surface hover:border-ink"}`}
              >
                <span className="block text-[16px] font-semibold">{COMPLAINT_TYPE_LABEL[t]}</span>
                <span className={`mt-0.5 block text-[13px] ${s.type === t ? "text-surface/80" : "text-muted"}`}>{COMPLAINT_TYPE_HINT[t]}</span>
              </button>
            ))}
          </div>
        )}

        {step.key === "party" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Chip on={s.party.kind === "org"} onClick={() => set({ party: { ...s.party, kind: "org" } })}>
                Байгууллага, дэлгүүр
              </Chip>
              <Chip on={s.party.kind === "person"} onClick={() => set({ party: { ...s.party, kind: "person" } })}>
                Хувь хүн
              </Chip>
            </div>
            <label className="block">
              <span className="text-[14px] font-semibold">Нэр</span>
              <input
                className="field mt-1"
                value={s.party.name}
                maxLength={200}
                placeholder={s.party.kind === "org" ? "Жишээ: «…» ХХК, дэлгүүрийн нэр" : "Жишээ: Д.Батбаяр"}
                onChange={(e) => set({ party: { ...s.party, name: e.target.value } })}
              />
            </label>
            <label className="block">
              <span className="text-[14px] font-semibold">Хаана байрладаг вэ?</span>
              <select className="field mt-1" value={s.party.district} onChange={(e) => set({ party: { ...s.party, district: e.target.value as District } })}>
                <option value="">Сонгох</option>
                {UB_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    Улаанбаатар, {d} дүүрэг
                  </option>
                ))}
                <option value="other">Аймаг, сум эсвэл мэдэхгүй</option>
              </select>
              <span className="mt-1 block text-[13px] text-muted">Нэхэмжлэлийг хариуцагчийн байршлын шүүхэд өгдөг.</span>
            </label>
            <label className="block">
              <span className="text-[14px] font-semibold">Хаяг</span>
              <input
                className="field mt-1"
                value={s.party.address}
                maxLength={300}
                placeholder="Дүүрэг, хороо, гудамж, байр"
                onChange={(e) => set({ party: { ...s.party, address: e.target.value } })}
              />
              <span className="mt-1 block text-[13px] text-muted">Шүүх нэхэмжлэлийг хаягтай нь хүлээж авдаг. Одоо мэдэхгүй байвал хоосон үлдээгээд, дараа нь нөхөж болно.</span>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              {s.party.kind === "org" && (
                <label className="block">
                  <span className="text-[14px] font-semibold">Улсын бүртгэлийн дугаар (мэдэх бол)</span>
                  <input className="field mt-1" value={s.party.regNo} maxLength={20} inputMode="numeric" onChange={(e) => set({ party: { ...s.party, regNo: e.target.value } })} />
                </label>
              )}
              <label className="block">
                <span className="text-[14px] font-semibold">Утас (мэдэх бол)</span>
                <input className="field mt-1" value={s.party.phone} maxLength={30} inputMode="tel" onChange={(e) => set({ party: { ...s.party, phone: e.target.value } })} />
              </label>
            </div>
          </div>
        )}

        {step.key === "q" && <QuestionInput q={step.q} value={s.answers[step.q.id] ?? ""} onChange={(v) => answer(step.q.id, v)} />}

        {step.key === "evidence" && s.type && (
          <div className="space-y-4">
            <p className="text-[14px] text-muted">Сонгосон баримтууд нэхэмжлэлийн хавсралтад жагсагдана. Байхгүй бол алгасахад зүгээр.</p>
            <div className="flex flex-wrap gap-2">
              {evidenceFor(s.type, door).map((e) => (
                <Chip key={e} on={s.evidence.includes(e)} onClick={() => set({ evidence: s.evidence.includes(e) ? s.evidence.filter((x) => x !== e) : [...s.evidence, e] })}>
                  {e}
                </Chip>
              ))}
            </div>
            <label className="block">
              <span className="text-[14px] font-semibold">Бусад баримт</span>
              <input className="field mt-1" value={s.evidenceOther} maxLength={500} placeholder="Таслалаар тусгаарлана" onChange={(e) => set({ evidenceOther: e.target.value })} />
            </label>
          </div>
        )}

        {step.key === "demands" && s.type && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {DEMANDS_FOR[s.type].map((d) => (
                <Chip key={d} on={s.demands.includes(d)} onClick={() => set({ demands: s.demands.includes(d) ? s.demands.filter((x) => x !== d) : [...s.demands, d] })}>
                  {demandLabel(s.type ?? "other", d)}
                </Chip>
              ))}
            </div>
            {s.demands.includes("other") && (
              <input className="field" value={s.demandOther} maxLength={300} placeholder="Бусад шаардлагаа бичнэ үү" onChange={(e) => set({ demandOther: e.target.value })} />
            )}
            {s.demands.filter((d) => MONEY_DEMANDS.includes(d)).map((d) => (
              <label key={d} className="block">
                <span className="text-[14px] font-semibold">{demandLabel(s.type ?? "other", d)} — хэдэн төгрөг?</span>
                <input
                  className="field mt-1"
                  inputMode="numeric"
                  value={s.amounts[d] ?? ""}
                  placeholder="Жишээ: 450 000 (мэдэхгүй бол хоосон)"
                  onChange={(e) => set({ amounts: { ...s.amounts, [d]: e.target.value } })}
                />
              </label>
            ))}
          </div>
        )}

        {step.key === "extra" && (
          <textarea
            className="field min-h-[140px] py-3"
            value={s.extra}
            maxLength={LIMITS_V2.long}
            placeholder="Хүсвэл өмнөх асуултад багтаагүй чухал зүйлээ бичээрэй"
            onChange={(e) => set({ extra: e.target.value })}
          />
        )}

        {step.key === "contract" && (
          <div className="space-y-3">
            <p className="text-[14px] leading-relaxed text-muted">
              Гэрээнийхээ бүх хуудсыг дарааллаар нь зураг авч, эсвэл нэг PDF-ээр оруулаарай (20 хүртэл хуудас). AI гэрээг уншиж, маргаанд холбогдох заалтыг
              иш татна. Файл уншиж дуусмагц устна.
            </p>
            <PagePicker
              items={pages}
              onChange={(x) => {
                setPages(x);
                setError(null);
              }}
              disabled={busy}
            />
          </div>
        )}

        {step.key === "me" && (
          <div className="space-y-3">
            <p className="text-[14px] leading-relaxed text-muted">
              Шаардлага, нэхэмжлэлд таны нэр, хаяг хэрэгтэй. Энэ мэдээлэл зөвхөн энэ төхөөрөмжид хадгалагдаж бичигт орно — бидэн рүү, AI руу илгээгдэхгүй. Одоо
              бөглөхгүй бол дараа нь бичгийн хуудсан дээр нөхөж болно.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <MeField label="Ургийн овог" k="surname" me={me} on={updateMe} auto="family-name" />
              <MeField label="Эцэг (эх)-ийн нэр" k="parentName" me={me} on={updateMe} auto="additional-name" />
              <MeField label="Нэр" k="givenName" me={me} on={updateMe} auto="given-name" />
              <MeField label="Регистрийн дугаар (заавал биш)" k="rd" me={me} on={updateMe} auto="off" />
              <MeField label="Оршин суугаа хаяг" k="address" me={me} on={updateMe} auto="street-address" wide />
              <MeField label="Утас" k="phone" me={me} on={updateMe} auto="tel" />
              <MeField label="И-мэйл (заавал биш)" k="email" me={me} on={updateMe} auto="email" />
            </div>
          </div>
        )}

        {step.key === "review" && s.type && <Review s={s} me={me} steps={steps} go={jump} pages={withContract ? pageTotal(pages) : null} />}

        {pre && <PreSummaryCard p={pre} />}

        {step.key === "review" && mode === "create" && (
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
              зөвшөөрч байна. AI-ийн бичсэн бичгийг илгээх, өгөхөөсөө өмнө өөрөө уншиж, шалгана.
            </span>
          </label>
        )}

        {error && (
          <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-[15px] text-ink" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {idx > 0 && (
            <button type="button" className="btn-ghost" onClick={() => go(idx - 1)}>
              Буцах
            </button>
          )}
          {step.key === "review" ? (
            <button type="submit" className="btn-primary" disabled={busy || (mode === "create" && !consent)}>
              {busy ? "Илгээж байна…" : mode === "create" ? (inPass ? "Үргэлжлүүлэх" : `Үргэлжлүүлэх — ${priceText(priceMnt)}`) : "Засаад дахин бичүүлэх — үнэгүй"}
            </button>
          ) : (
            (step.key !== "type" || s.type) && (
              <button type="submit" className="btn-primary min-w-[8rem]">
                Цааш
              </button>
            )
          )}
        </div>
        {step.key === "review" && mode === "create" && <PayNote before />}
      </form>
    </div>
  );
}

function QuestionInput({ q, value, onChange }: { q: Question; value: string; onChange: (v: string) => void }) {
  const unknown = value === UNKNOWN;
  const ph = q.example ? `Жишээ: ${q.example}` : undefined;
  return (
    <div className="space-y-3">
      {(q.kind === "choice" || q.kind === "yesno") && (
        <div className="flex flex-wrap gap-2">
          {(q.options ?? YES_NO).map((o) => (
            <Chip key={o} on={value === o} onClick={() => onChange(o)}>
              {o}
            </Chip>
          ))}
        </div>
      )}
      {q.kind === "text" && <input className="field" value={unknown ? "" : value} disabled={unknown} maxLength={LIMITS_V2.text} placeholder={ph} onChange={(e) => onChange(e.target.value)} />}
      {q.kind === "long" && (
        <textarea className="field min-h-[150px] py-3" value={unknown ? "" : value} disabled={unknown} maxLength={LIMITS_V2.long} placeholder={ph} onChange={(e) => onChange(e.target.value)} />
      )}
      {q.kind === "date" && <input type="date" className="field" value={unknown ? "" : value} disabled={unknown} onChange={(e) => onChange(e.target.value)} />}
      {q.kind === "money" && (
        <input className="field" inputMode="numeric" value={unknown ? "" : value} disabled={unknown} placeholder="Жишээ: 450 000" onChange={(e) => onChange(e.target.value)} />
      )}
      {q.unknownAllowed && (
        <Chip on={unknown} onClick={() => onChange(unknown ? "" : UNKNOWN)}>
          {UNKNOWN}
        </Chip>
      )}
      {!q.required && !q.unknownAllowed && q.kind !== "choice" && q.kind !== "yesno" && <p className="text-[13px] text-muted">Хүсвэл хариулаарай.</p>}
    </div>
  );
}

function MeField({ label, k, me, on, auto, wide }: { label: string; k: keyof Me; me: Me; on: (k: keyof Me, v: string) => void; auto: string; wide?: boolean }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-[14px] font-semibold">{label}</span>
      <input className="field mt-1" value={me[k]} maxLength={k === "address" ? 300 : 100} autoComplete={auto} onChange={(e) => on(k, e.target.value)} />
    </label>
  );
}

function Review({ s, me, steps, go, pages }: { s: WizardState; me: Me; steps: Step[]; go: (n: number) => void; pages: number | null }) {
  const at = (pred: (st: Step) => boolean) => steps.findIndex(pred);
  const rows: { title: string; lines: string[]; n: number }[] = [
    { title: "Хэнтэй", lines: [s.party.name, s.party.address || "Хаяг: бичээгүй", s.party.district && s.party.district !== "other" ? `${s.party.district} дүүрэг` : "Аймаг, сум эсвэл мэдэхгүй"], n: at((x) => x.key === "party") },
    ...steps
      .filter((x): x is Extract<Step, { key: "q" }> => x.key === "q")
      .map((x) => {
        const a = s.answers[x.q.id];
        const shown = !a ? "—" : x.q.kind === "money" ? moneyText(a) : x.q.kind === "date" ? a.replace(/-/g, ".") : a;
        return { title: x.q.label, lines: [shown], n: at((y) => y === x) };
      }),
    { title: "Нотлох баримт", lines: [[...s.evidence, s.evidenceOther].filter(Boolean).join(", ") || "—"], n: at((x) => x.key === "evidence") },
    {
      title: "Юу хүсч байна",
      lines: s.demands.map((d) => `${d === "other" ? s.demandOther : demandLabel(s.type ?? "other", d)}${s.amounts[d]?.trim() ? ` — ${moneyText(s.amounts[d]!)}` : ""}`),
      n: at((x) => x.key === "demands"),
    },
    ...(s.extra.trim() ? [{ title: "Нэмэлт", lines: [s.extra], n: at((x) => x.key === "extra") }] : []),
    ...(pages !== null ? [{ title: "Гэрээ", lines: [pages ? `${pages} хуудас` : "Оруулаагүй — дахин оруулна уу"], n: at((x) => x.key === "contract") }] : []),
    {
      title: "Таны мэдээлэл (зөвхөн энэ төхөөрөмжид)",
      lines: [[me.surname, me.parentName, me.givenName].filter((x) => x.trim()).join(" ") || "Бөглөөгүй — бичгийн хуудсан дээр нөхнө", me.address, me.phone].filter(Boolean),
      n: at((x) => x.key === "me"),
    },
  ];
  return (
    <dl className="divide-y divide-line rounded-xl border border-line">
      {rows.map((r) => (
        <div key={`${r.title}-${r.n}`} className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <dt className="text-[13px] font-semibold text-muted">{r.title}</dt>
            {r.lines.map((l, k) => (
              <dd key={k} className="mt-0.5 whitespace-pre-line break-words text-[15px]">
                {l}
              </dd>
            ))}
          </div>
          {r.n >= 0 && (
            <button type="button" className="link shrink-0 text-[14px]" onClick={() => go(r.n)}>
              Засах
            </button>
          )}
        </div>
      ))}
    </dl>
  );
}
