"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackStart, trackSubmitted, useFormSteps } from "@/components/stats/track";
import { PayNote } from "../PayNote";
import { buildContract } from "@/lib/bichuuleh/build";
import { freeKind } from "@/lib/bichuuleh/free/kinds";
import { BLANK, answerError, draftInputError, draftInputZ, normalizeDraftAnswer, situationError, situationMax, visibleDraftQuestions } from "@/lib/bichuuleh/input";
import { contractDef } from "@/lib/bichuuleh/registry";
import { group, percent } from "@/lib/bichuuleh/text";
import { startDraft, withDraftType, type WizardState as State } from "@/lib/bichuuleh/start";
import type { DraftInput, DraftQuestion, DraftType } from "@/lib/bichuuleh/types";
import { clearWizard, readWizard, saveWizard } from "@/lib/gomdol/v2/local";
import { NAME_MAX, cleanName, nameError } from "@/lib/pick";
import { TypePicker, type Picked } from "./TypePicker";
import { saveDraft, wizardKey } from "./storage";

/**
 * Гэрээний нөхцөлийг асуулт бүр тусдаа дэлгэцэнд асууна. Нэр, регистр, хаяг, данс энд асуухгүй —
 * гэрээ бэлэн болсны дараа хүний өөрийн төхөөрөмж дээр бөглөнө (DetailsForm).
 */
type Step = { key: "type" } | { key: "q"; q: DraftQuestion } | { key: "situation" } | { key: "review" };

const EMPTY: State = { type: null, answers: {}, situation: "" };

const display = (q: DraftQuestion, raw: string | undefined): string => {
  const v = raw ? normalizeDraftAnswer(q, raw) : null;
  if (v === null) return "—";
  if (v === BLANK) return "Хоосон — гэрээн дээр гараар бөглөнө";
  if (q.kind === "money") return `${group(Number(v))}₮`;
  if (q.kind === "percent") return `${percent(v)} хувь`;
  if (q.kind === "count") return `${v} ${q.unit ?? "сар"}`.trim();
  return q.kind === "date" ? v.replace(/-/g, ".") : v;
};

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

type Props =
  /** `preset` — нүүрнээс сонгосон төрөл (?type=) */
  | { mode: "create"; priceMnt: number; preset?: DraftType | null; /** «Өөр гэрээ, бичиг»-ийн төрөл, нэр (гомдлын маягтаас дагуулсан) */ paper?: { doc: string; name: string } | null; /** Дурын сэдвийн бичиг нээлттэй эсэх (хуулийн сан бүрэн) */ free: boolean; /** Багцад нь бичиг үлдсэн */ inPass?: boolean }
  /** Админы төлбөргүй туршилт */
  | { mode: "test"; free: boolean }
  | { mode: "revise"; token: string; type: DraftType; initial: DraftInput | null; redraftAvailable: boolean; onDone: () => void; onCancel?: () => void };

export function DraftWizard(p: Props) {
  const revise = p.mode === "revise" ? p : null;
  const key = p.mode === "test" ? "ochir-bichuuleh-test" : wizardKey(revise?.token);
  const [base] = useState<State>(() => (revise ? { type: revise.type, answers: revise.initial?.answers ?? {}, ...(revise.initial?.name ? { name: revise.initial.name } : {}), situation: revise.initial?.situation ?? "" } : EMPTY));
  /** Бэлэн гэрээг засаж байгаа — шууд хураангуйгаас эхэлнэ */
  const editing = !!revise?.initial;
  const [s, setS] = useState<State>(base);
  const [i, setI] = useState(editing ? 999 : 0);
  const [redraft, setRedraft] = useState(false);
  const [restored, setRestored] = useState(false);
  /** Хэмжилт: ижил төрлийн ноорогоо үргэлжлүүлж байгаа — алхам, «эхэлсэн»-ийг дахин тоолохгүй */
  const [resumed, setResumed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [consent, setConsent] = useState(p.mode !== "create");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  /** Хэмжилт: төрлөө сонгоход «эхэлсэн» нэг удаа */
  const started = useRef(false);
  const hitStart = (t: DraftType) => {
    if (p.mode !== "create" || started.current) return;
    started.current = true;
    trackStart("bichuuleh", t);
  };

  useEffect(() => {
    const d = readWizard<State>(key, base);
    const draft = d && { step: d.step, state: { ...EMPTY, ...d.state, ...(revise ? { type: revise.type } : {}) } };
    // Хаягт нь байгаа үед л: буцах товчоор ирэхэд хуучин ?type= дараа нь сольсон төрлийг дарахгүй
    const preset = p.mode === "create" && new URLSearchParams(window.location.search).has("type") ? (p.preset ?? null) : null;
    const at = revise ? draft && { ...draft, restored: true } : startDraft({ draft, preset, base, paper: p.mode === "create" ? p.paper : null });
    if (at) {
      setS(at.state);
      setI(at.step);
      setRestored(at.restored);
    }
    if (draft && (!preset || draft.state.type === preset)) {
      setResumed(true);
      started.current = true;
    } else if (preset) hitStart(preset);
    // Сонгосон төрөл ноорогт орсон тул хаягаас арилгана — эс бөгөөс дахин ачаалахад маягт эхнээсээ эхэлнэ
    // Дараагийн мөчид: Next өөрийн түүхээ бичиж дууссаны дараа, эс бөгөөс буцах товч эвдэрнэ
    const t = preset ? window.setTimeout(() => window.history.replaceState(null, "", window.location.pathname), 0) : undefined;
    setHydrated(true);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- зөвхөн эхний удаа сэргээнэ
  }, []);

  const steps = useMemo<Step[]>(
    () => [
      ...(revise ? [] : [{ key: "type" } as const]),
      ...(s.type ? visibleDraftQuestions(s.type, s.answers).map((q) => ({ key: "q", q }) as const) : []),
      { key: "situation" },
      { key: "review" },
    ],
    [s.type, s.answers, revise],
  );
  const idx = Math.min(i, steps.length - 1);
  const step = steps[idx]!;
  const stat = useFormSteps("bichuuleh", stepId(step), idx, hydrated && p.mode === "create", resumed);
  const def = s.type ? contractDef(s.type) : null;
  /** Бүх зүйл нь өөрийн үгээр бичсэн хэсгээс гардаг төрөл */
  const kind = s.type === "free" ? freeKind(s.answers.doc) : null;
  const parsed = useMemo(
    () => (step.key === "review" && s.type ? draftInputZ.safeParse({ v: 1, type: s.type, answers: s.answers, name: s.name, situation: s.situation }) : null),
    [step.key, s],
  );
  const plan = useMemo(() => (parsed?.success ? buildContract(parsed.data) : null), [parsed]);
  const situationChanged = !!revise?.initial && (s.situation.trim() !== revise.initial.situation || (!!kind && (s.answers.doc !== revise.initial.answers.doc || cleanName(s.name ?? "") !== (revise.initial.name ?? ""))));
  /** Дахин найруулах эрхгүй бол өөрийн үгээр бичсэн хэсгийг өөрчлөх боломжгүй */
  const situationLocked = editing && !revise!.redraftAvailable;

  useEffect(() => {
    if (hydrated) saveWizard(key, idx, s, base);
  }, [hydrated, key, idx, s, base]);

  const go = (n: number) => {
    setError(null);
    setI(Math.max(0, n));
    requestAnimationFrame(() => heading.current?.focus());
  };
  const stepError = (st: Step): string | null => {
    if (st.key === "type") return s.type ? null : "Төрлөө сонгоорой.";
    if (st.key === "q") return answerError(st.q, s.answers[st.q.id]) ?? (st.q.id === "doc" ? nameError(s.name ?? "") : null);
    return st.key === "situation" ? situationError(s.situation, s.type!) : null;
  };
  const next = () => {
    const e = stepError(step);
    if (e) {
      stat.block(stepId(step));
      return setError(e);
    }
    // Төрөл ганцхан үед сонгох алхам байхгүй
    if (s.type) hitStart(s.type);
    // Засварт нэг хариуг өөрчлөөд, шинэ асуулт гараагүй бол шууд хураангуй руу буцна
    const open = steps.findIndex((st, n) => n > idx && stepError(st) !== null);
    go(editing ? (open < 0 ? steps.length - 1 : open) : idx + 1);
  };
  const pick = (o: Picked) => {
    setS((x) => {
      const y = withDraftType(x, o.type);
      if (o.type !== "free") return y;
      return { ...y, answers: o.doc ? { doc: o.doc } : {}, name: o.name || undefined };
    });
    hitStart(o.type);
    // Төрөл нь тодорхой бол «ямар бичиг» гэж дахин асуухгүй
    go(o.type === "free" && o.doc ? 2 : 1);
  };
  const answer = (id: string, v: string) => {
    setError(null);
    setS((x) => ({ ...x, answers: { ...x.answers, [id]: v } }));
  };

  async function submit() {
    for (const [n, st] of steps.entries()) {
      const e = stepError(st);
      if (e) {
        stat.block(stepId(st));
        go(n);
        setError(e);
        return;
      }
    }
    if (!parsed) return;
    if (!parsed.success) {
      const at = steps.findIndex((st) => st.key === "q" && st.q.id === parsed.error.issues[0]?.path[0]);
      if (at >= 0) go(at);
      setError(draftInputError(parsed.error));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const url = p.mode === "create" ? "/api/bichuuleh" : p.mode === "test" ? "/admin/bichuuleh/test" : `/api/bichuuleh/${p.token}/revise`;
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed.data, ...(revise ? { redraft: redraft || situationChanged } : { consent: true }) }),
      });
      const res = (await r.json().catch(() => ({}))) as { id?: string; token?: string; error?: string };
      if (!r.ok) throw new Error(res.error ?? "Уучлаарай, илгээж чадсангүй. Дахин оролдоно уу.");
      clearWizard(key);
      if (!revise && res.id && res.token) {
        if (p.mode === "create") {
          stat.finish();
          trackSubmitted("/geree-bichuuleh", "/geree-bichuuleh/*");
        }
        saveDraft({ id: res.id, token: res.token, type: def!.label, createdAt: new Date().toISOString() });
        location.assign(`/geree-bichuuleh/${res.token}`);
        return;
      }
      revise?.onDone();
    } catch (e) {
      stat.block("review");
      setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  const title =
    step.key === "type"
      ? "Ямар гэрээ, бичиг хэрэгтэй вэ?"
      : step.key === "q"
        ? step.q.label
        : step.key === "situation"
          ? kind
            ? "Юу болсон, юу хэрэгтэйг өөрийн үгээр бичээрэй"
            : "Өөр юу тохирсон бэ?"
          : editing
            ? kind
              ? "Бичгээ засах"
              : "Гэрээний нөхцөлөө засах"
            : "Шалгаад илгээх";

  return (
    <div className="space-y-5">
      {restored && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-line bg-bg px-4 py-3 text-[14px]" role="status">
          Өмнө бичсэн хариултуудыг тань сэргээлээ.
          <button
            type="button"
            className="link text-[14px]"
            onClick={() => {
              clearWizard(key);
              setS(base);
              setI(editing ? 999 : 0);
              setRestored(false);
              setError(null);
            }}
          >
            Арилгах
          </button>
        </p>
      )}

      {!editing && (
        <div>
          <div className="flex items-center justify-between text-[13px] font-semibold text-muted">
            <span>
              {idx + 1} / {steps.length}
            </span>
            {def && <span className="min-w-0 truncate pl-4">{(idx > 0 && kind && (s.name || s.answers.doc)) || def.label}</span>}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
            <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${((idx + 1) / steps.length) * 100}%` }} />
          </div>
        </div>
      )}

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
            {title}
          </h2>
          {step.key === "q" && step.q.help && <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{step.q.help}</p>}
        </div>

        {step.key === "type" && (
          <TypePicker free={p.mode !== "revise" && p.free} type={s.type} doc={s.answers.doc} name={s.name} onPick={pick} />
        )}

        {step.key === "q" && <QuestionInput key={step.q.id} q={step.q} value={s.answers[step.q.id] ?? ""} onChange={(v) => answer(step.q.id, v)} />}
        {step.key === "q" && step.q.id === "doc" && (
          <div>
            <label htmlFor="draft-doc-name" className="block text-[15px] font-semibold text-ink">
              Яг ямар бичиг вэ? <span className="font-normal text-muted">(заавал биш)</span>
            </label>
            <input
              id="draft-doc-name"
              className="field mt-2"
              value={s.name ?? ""}
              maxLength={NAME_MAX + 1}
              autoComplete="off"
              placeholder="Жишээ: малчин хөлслөх гэрээ"
              onChange={(e) => {
                setError(null);
                setS((x) => ({ ...x, name: e.target.value || undefined }));
              }}
            />
          </div>
        )}

        {step.key === "situation" && def && (
          <div className="space-y-3">
            {kind ? (
              <div className="text-[14px] leading-relaxed text-muted">
                <p>Энгийн үгээр, болсон дарааллаар нь бичээрэй. AI үүнийг хуулийн хэлээр найруулж, хуулийн үндэслэлийг нь олж нэмнэ. Доорхыг хэлбэл бичиг илүү бүрэн гарна:</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {kind.tell.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-[14px] leading-relaxed text-muted">
                Дээрх асуултад ороогүй тохиролцоогоо энгийн үгээр бичээрэй. AI гэрээний хэлээр найруулж нэмнэ. Байхгүй бол алгасаарай.
              </p>
            )}
            <textarea
              className={`field py-3 ${kind ? "min-h-[240px]" : "min-h-[150px]"}`}
              aria-label={kind ? "Юу болсон, юу хэрэгтэй" : "Нэмэлт тохиролцоо"}
              value={s.situation}
              disabled={situationLocked}
              maxLength={situationMax(def.type)}
              placeholder={kind ? undefined : `Жишээ: ${def.situationExamples.join(" ")}`}
              onChange={(e) => {
                setError(null);
                setS((x) => ({ ...x, situation: e.target.value }));
              }}
            />
            {situationLocked ? (
              <p className="text-[14px] text-muted">AI-аар дахин найруулуулах үнэгүй боломжоо ашигласан тул энэ хэсгийг өөрчлөх боломжгүй.</p>
            ) : (
              <p className="text-[14px] leading-relaxed text-muted">Нэр, регистр, утас, хаяг, дансны дугааргүйгээр бичээрэй. Энд бичсэн зүйл AI-д очно. {kind ? "Байгууллагын нэрийг бичиж болно. Хүнийг «миний ах», «байрны эзэн» гэх мэтээр нэрлээрэй." : `Хүнийг «${def.roles.a}», «${def.roles.b}» эсвэл «миний ах» гэх мэтээр нэрлээрэй.`}</p>
            )}
          </div>
        )}

        {step.key === "review" && def && (
          <>
            <dl className="divide-y divide-line rounded-xl border border-line">
              {steps.map((st, n) => {
                if (st.key !== "q" && st.key !== "situation") return null;
                const [name, value] = st.key === "q" ? [st.q.short, st.q.id === "doc" && s.name ? `${cleanName(s.name)} (${s.answers.doc})` : display(st.q, s.answers[st.q.id])] : [kind ? "Таны бичсэн" : "Нэмэлт тохиролцоо", s.situation.trim() || "Байхгүй"];
                return (
                  <div key={name} className="flex items-start justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <dt className="text-[13px] font-semibold text-muted">{name}</dt>
                      <dd className="mt-0.5 whitespace-pre-line break-words text-[15px]">{value}</dd>
                    </div>
                    <button type="button" className="link shrink-0 text-[14px]" aria-label={`${name} — засах`} onClick={() => go(n)}>
                      Засах
                    </button>
                  </div>
                );
              })}
            </dl>
            {parsed && !parsed.success && (
              <p className="rounded-lg border border-accent/50 bg-accent-soft p-3.5 text-[15px] text-ink" role="status">
                {draftInputError(parsed.error)}
              </p>
            )}
            {kind && !editing && (
              <section className="rounded-xl border border-line bg-bg p-4 text-[15px]">
                <h3 className="font-semibold text-ink">Юу авах вэ</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>Гарын үсэг зурахад бэлэн бичиг, PDF</li>
                  <li>Хуулийн үндэслэл: ишилсэн заалт бүр legalinfo.mn дээрх албан текстээрээ</li>
                  <li>Анхаарах зүйл, тодруулах асуулт</li>
                </ul>
                <p className="mt-2 text-[14px] text-muted">Таны хэлээгүй зүйлийг бичигт нэмэхгүй. Дутуу тоо, огнооны оронд зураас үлдээж, танаас асууна.</p>
              </section>
            )}
            {plan && !kind && !editing && (
              <section className="rounded-xl border border-line bg-bg p-4 text-[15px]">
                <h3 className="font-semibold text-ink">Таны гэрээнд орох зүйл</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {plan.sections.map((x) => (
                    <li key={x.no}>{x.heading}</li>
                  ))}
                  {s.situation.trim() && <li>Таны бичсэн нэмэлт тохиролцоо</li>}
                  {plan.attachments.map((x) => (
                    <li key={x.no}>
                      Хавсралт {x.no}: {x.title}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[14px] text-muted">Хажууд нь энгийн тайлбар, анхаарах зүйл, гарын үсэг зурахаас өмнөх жагсаалт хамт очно.</p>
              </section>
            )}
          </>
        )}

        {step.key === "review" && editing && !situationChanged && revise!.redraftAvailable && (
          <label className="flex items-start gap-3 text-[15px] leading-relaxed">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-ink" checked={redraft} onChange={(e) => setRedraft(e.target.checked)} />
            <span>{kind ? "AI-аар бичгийг дахин бичүүлэх. Нэг удаа үнэгүй, хэдэн минут болно." : "AI-аар нэмэлт нөхцөл, тайлбарыг дахин бичүүлэх. Нэг удаа үнэгүй, хэдэн минут болно."}</span>
          </label>
        )}
        {step.key === "review" && editing && !kind && !situationChanged && !redraft && s.situation.trim() !== "" && (
          <p className="text-[14px] leading-relaxed text-muted">Ингэж засахад AI-ийн өмнө бичсэн нэмэлт тайлбар, анхааруулга хасагдана. Үндсэн тайлбар шинэ нөхцөлөөр тань гарна.</p>
        )}
        {step.key === "review" && editing && situationChanged && (
          <p className="text-[15px] leading-relaxed">{kind ? "Өөрчилсөн" : "Нэмэлт тохиролцоогоо өөрчилсөн"} тул AI дахин найруулна. Энэ боломж нэг удаа үнэгүй.</p>
        )}

        {step.key === "review" && p.mode === "create" && (
          <label className="flex items-start gap-3 text-[15px] leading-relaxed">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-ink" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>
              <Link href="/terms#geree-bichuuleh" className="link" target="_blank">
                Үйлчилгээний нөхцөл
              </Link>
              ,{" "}
              <Link href="/privacy#geree-bichuuleh" className="link" target="_blank">
                нууцлалын бодлогыг
              </Link>{" "}
              зөвшөөрч байна. {kind ? "Бичгийг" : "Гэрээг"} гарын үсэг зурахаасаа өмнө өөрөө уншиж, шалгана.
            </span>
          </label>
        )}

        {error && (
          <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-[15px] text-ink" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {idx > 0 && !(editing && step.key === "review") && (
            <button type="button" className="btn-ghost" onClick={() => go(editing ? steps.length - 1 : idx - 1)}>
              Буцах
            </button>
          )}
          {editing && step.key === "review" && revise!.onCancel && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                clearWizard(key);
                revise!.onCancel?.();
              }}
            >
              Болих
            </button>
          )}
          {step.key === "review" ? (
            <button type="submit" className="btn-primary" disabled={busy || !consent}>
              {busy ? "Илгээж байна…" : p.mode === "create" ? (p.inPass ? "Үргэлжлүүлэх" : `Үргэлжлүүлэх — ${group(p.priceMnt)}₮`) : p.mode === "test" ? "Туршилт эхлүүлэх" : redraft || situationChanged || !editing ? "Дахин бичүүлэх — үнэгүй" : "Хадгалах"}
            </button>
          ) : (
            (step.key !== "type" || s.type) && (
              <button type="submit" className="btn-primary min-w-[8rem]">
                {step.key === "situation" && !kind && !s.situation.trim() ? "Алгасах" : "Цааш"}
              </button>
            )
          )}
        </div>
        {step.key === "review" && p.mode === "create" && <PayNote before />}
      </form>
    </div>
  );
}

function QuestionInput({ q, value, onChange }: { q: DraftQuestion; value: string; onChange: (v: string) => void }) {
  const blank = value === BLANK;
  const common = { "aria-label": q.label, className: "field", value: blank ? "" : value, disabled: blank };
  return (
    <div className="space-y-3">
      {(q.kind === "choice" || q.kind === "yesno") && (
        <div className="flex flex-wrap gap-2">
          {q.options?.map((o) => (
            <Chip key={o} on={value === o} onClick={() => onChange(o)}>
              {o}
            </Chip>
          ))}
        </div>
      )}
      {q.kind === "date" && <input type="date" {...common} onChange={(e) => onChange(e.target.value)} />}
      {(q.kind === "money" || q.kind === "count" || q.kind === "percent") && (
        <div className="flex items-center gap-3">
          <input {...common} inputMode={q.kind === "percent" ? "decimal" : "numeric"} placeholder={`Жишээ: ${q.example}`} onChange={(e) => onChange(e.target.value)} />
          <span className="shrink-0 text-[15px] font-semibold" aria-hidden>
            {q.kind === "money" ? "₮" : q.kind === "percent" ? "%" : (q.unit ?? "сар")}
          </span>
        </div>
      )}
      {q.blankAllowed && (
        <Chip on={blank} onClick={() => onChange(blank ? "" : BLANK)}>
          {BLANK}
        </Chip>
      )}
    </div>
  );
}
