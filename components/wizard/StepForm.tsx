"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormSteps } from "@/components/stats/track";
import { clearWizard, readWizard, saveWizard } from "@/lib/gomdol/v2/local";
import type { StatService } from "@/lib/stats/stats";

/**
 * Асуулт бүр тусдаа дэлгэцтэй маягтын нийтлэг яс: алхам хооронд шилжих, ноорог хадгалж сэргээх, алдаа, хэмжилт.
 * Асуултууд, илгээх хаяг нь маягт бүрд өөр (components/bichuuleh/DraftWizard.tsx, components/gomdol/v3/Wizard.tsx).
 */
export interface StepDef {
  /** Давтагдашгүй нэр; хэмжилтэд ч ийм (lib/stats/form-steps.ts) */
  id: string;
  title: string;
  help?: string;
  /** Цааш явж болохгүй бол шалтгаан нь */
  error(): string | null;
  /** Хураангуйд гарах мөр */
  row?: [label: string, value: string];
  /** Сонгосон зүйлээс нь аль хэдийн мэдэгдэж байгаа: асуулгүй алгасна, хураангуйгаас засаж болно */
  known?: boolean;
}
export interface Start<S> {
  state: S;
  step: number;
  /** «Өмнө бичсэнийг сэргээлээ» гэж хэлнэ */
  restored: boolean;
  /** Өмнөх ноорогоо үргэлжлүүлж байгаа: алхмыг дахин тоолохгүй */
  resumed: boolean;
}
export interface StepForm<S> {
  state: S;
  /** Байдлыг өөрчилнө; өмнөх алдааны бичвэр арилна */
  set: (change: (s: S) => S) => void;
  steps: StepDef[];
  idx: number;
  step: StepDef;
  editing: boolean;
  restored: boolean;
  error: string | null;
  busy: boolean;
  /** Хэдэн удаа алхам сольсон: солих бүрд шинэ асуултын гарчиг руу фокус шилжинэ */
  moved: number;
  go: (n: number) => void;
  next: () => void;
  back: () => void;
  reset: () => void;
  /** Бүх алхам зөв бол `run`-ыг ажиллуулна; шидсэн алдааг нь хүнд харуулна */
  submit: (run: (sent: () => void) => Promise<void>) => Promise<void>;
  /** Тодорхой алхам дээр алдаа заана */
  fail: (message: string, id?: string) => void;
}

/** Холбоосоор ирсэн сонголт ноорогт орсны дараа хаягаас арилгана, эс бөгөөс дахин ачаалахад маягт эхнээсээ эхэлнэ */
export function dropQuery() {
  // Дараагийн мөчид: Next өөрийн түүхээ бичиж дууссаны дараа, эс бөгөөс буцах товч эвдэрнэ
  window.setTimeout(() => window.history.replaceState(null, "", window.location.pathname), 0);
}

/** Сүүлийн алхам — хураангуй: үргэлж `review` нэртэй */
export const REVIEW = "review";
const LAST = 999;

export function useStepForm<S>(o: {
  stats: StatService;
  storeKey: string;
  base: S;
  /** Бүрэн бөглөгдсөн бичгээ засаж байна: хураангуйгаас эхэлнэ */
  editing: boolean;
  /** Олон нийтийн шинэ захиалга: алхмыг нь тоолно */
  counted: boolean;
  /** Зөвхөн эхний удаа, хөтөчид: үлдсэн ноорог, холбоосоор ирсэн сонголтоос хаанаас эхлэхийг хэлнэ */
  begin: (draft: { step: number; state: S } | null) => Start<S> | null;
  steps: (s: S) => StepDef[];
  /** Алхам урагшлах бүрд */
  onNext?: (s: S) => void;
}): StepForm<S> {
  const { base, editing, storeKey } = o;
  const [state, setState] = useState<S>(base);
  const [at, setAt] = useState(editing ? LAST : 0);
  const [restored, setRestored] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [moved, setMoved] = useState(0);

  useEffect(() => {
    const start = o.begin(readWizard<S>(storeKey, base));
    if (start) {
      setState(start.state);
      setAt(start.step);
      setRestored(start.restored);
      setResumed(start.resumed);
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- зөвхөн эхний удаа сэргээнэ
  }, []);

  const steps = o.steps(state);
  const idx = Math.min(at, steps.length - 1);
  const step = steps[idx]!;
  const stat = useFormSteps(o.stats, step.id, idx, hydrated && o.counted, resumed);

  useEffect(() => {
    if (hydrated) saveWizard(storeKey, idx, state, base);
  }, [hydrated, storeKey, idx, state, base]);

  const go = (n: number) => {
    setError(null);
    setAt(Math.max(0, n));
    setMoved((x) => x + 1);
  };
  const settled = (x: StepDef | undefined) => !!x?.known && x.error() === null;
  const next = () => {
    const e = step.error();
    if (e) {
      stat.block(step.id);
      return setError(e);
    }
    o.onNext?.(state);
    // Засварт нэг хариуг өөрчлөөд, шинэ асуулт гараагүй бол шууд хураангуй руу буцна
    const open = steps.findIndex((x, n) => n > idx && x.error() !== null);
    if (editing) return go(open < 0 ? steps.length - 1 : open);
    let to = idx + 1;
    while (settled(steps[to])) to += 1;
    go(to);
  };
  const back = () => {
    if (editing) return go(steps.length - 1);
    let to = idx - 1;
    while (to > 0 && settled(steps[to])) to -= 1;
    go(to);
  };
  const fail = (message: string, id?: string) => {
    const n = id ? steps.findIndex((x) => x.id === id) : -1;
    if (n >= 0) go(n);
    stat.block(id ?? step.id);
    setError(message);
  };

  return {
    state,
    set: (change) => {
      setError(null);
      setState(change);
    },
    steps,
    idx,
    step,
    editing,
    restored,
    error,
    busy,
    moved,
    go,
    next,
    back,
    reset: () => {
      clearWizard(storeKey);
      setState(base);
      setAt(editing ? LAST : 0);
      setRestored(false);
      setError(null);
    },
    fail,
    submit: async (run) => {
      const wrong = steps.find((x) => x.error() !== null);
      if (wrong) return fail(wrong.error()!, wrong.id);
      setBusy(true);
      setError(null);
      try {
        await run(stat.finish);
        clearWizard(storeKey);
      } catch (e) {
        stat.block(REVIEW);
        setError(e instanceof Error ? e.message : "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу.");
      } finally {
        setBusy(false);
      }
    },
  };
}

/** Шалгалтын алдаа аль алхамд хамаатай вэ */
export function stepOf(e: { issues: { path: (string | number)[] }[] }): string {
  const at = String(e.issues[0]?.path[0] ?? "");
  return at === "situation" || at === "name" ? at : `q.${at}`;
}

/** Маягтаа илгээх; алдааг нь хүнд ойлгомжтой бичвэрээр шиднэ */
export async function send<T>(url: string, body: BodyInit | object): Promise<T> {
  const plain = !(body instanceof FormData);
  const r = await fetch(url, { method: "POST", ...(plain ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { body }) }).catch(() => {
    throw new Error("Уучлаарай, интернэт холболтоо шалгаад дахин оролдоно уу.");
  });
  const res = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new Error(res.error ?? "Уучлаарай, илгээж чадсангүй. Дахин оролдоно уу.");
  return res;
}

/** Алхмын хүрээ: явц, асуулт, алдаа, товчнууд. `children` — тухайн алхмын хариулт авах хэсэг */
export function StepFrame<S>({
  f,
  label,
  nextText = "Цааш",
  hideNext = false,
  submitText,
  ready = true,
  onSubmit,
  onCancel,
  after,
  children,
}: {
  f: StepForm<S>;
  /** Сонгосон зүйлийн нэр, явцын хажууд */
  label?: string;
  nextText?: string;
  hideNext?: boolean;
  submitText: string;
  /** Илгээж болох эсэх (зөвшөөрөл) */
  ready?: boolean;
  onSubmit: () => void;
  onCancel?: () => void;
  after?: ReactNode;
  children: ReactNode;
}) {
  const { step, idx, steps, editing, moved } = f;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (moved) heading.current?.focus();
  }, [moved]);
  const review = step.id === REVIEW;
  // Асуухгүй алгасдаг алхмыг тоолохгүй
  const asked = (list: StepDef[]) => list.filter((x) => !x.known).length;
  const [no, total] = [asked(steps.slice(0, idx)) + 1, asked(steps) + (step.known ? 1 : 0)];
  return (
    <div className="space-y-5">
      {f.restored && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-line bg-bg px-4 py-3 text-[14px]" role="status">
          Өмнө бичсэн хариултуудыг тань сэргээлээ.
          <button type="button" className="link text-[14px]" onClick={f.reset}>
            Арилгах
          </button>
        </p>
      )}

      {!editing && (
        <div>
          <div className="flex items-center justify-between text-[13px] font-semibold text-muted">
            <span>
              {no} / {total}
            </span>
            {label && <span className="min-w-0 truncate pl-4">{label}</span>}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
            <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${(no / total) * 100}%` }} />
          </div>
        </div>
      )}

      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (review) onSubmit();
          else f.next();
        }}
      >
        <div>
          <h2 ref={heading} tabIndex={-1} className="scroll-mt-24 text-[22px] font-bold leading-snug tracking-tight outline-none sm:text-2xl">
            {step.title}
          </h2>
          {step.help && <p className="mt-1.5 whitespace-pre-line text-[14px] leading-relaxed text-muted">{step.help}</p>}
        </div>

        {children}

        {f.error && (
          <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-[15px] text-ink" role="alert">
            {f.error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {idx > 0 && !(editing && review) && (
            <button type="button" className="btn-ghost" onClick={f.back}>
              Буцах
            </button>
          )}
          {onCancel && (!editing || review) && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                f.reset();
                onCancel();
              }}
            >
              Болих
            </button>
          )}
          {review ? (
            <button type="submit" className="btn-primary" disabled={f.busy || !ready}>
              {f.busy ? "Илгээж байна…" : submitText}
            </button>
          ) : (
            !hideNext && (
              <button type="submit" className="btn-primary min-w-[8rem]">
                {nextText}
              </button>
            )
          )}
        </div>
        {review && after}
      </form>
    </div>
  );
}

/** Хураангуй: хариулт бүр «Засах» товчтой */
export function Answered<S>({ f }: { f: StepForm<S> }) {
  return (
    <dl className="divide-y divide-line rounded-xl border border-line">
      {f.steps.map(
        (x, n) =>
          x.row && (
            <div key={x.id} className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <dt className="text-[13px] font-semibold text-muted">{x.row[0]}</dt>
                <dd className="mt-0.5 whitespace-pre-line break-words text-[15px]">{x.row[1]}</dd>
              </div>
              <button type="button" className="link shrink-0 text-[14px]" aria-label={`${x.row[0]} — засах`} onClick={() => f.go(n)}>
                Засах
              </button>
            </div>
          ),
      )}
    </dl>
  );
}

/** Өөрийн үгээр бичих алхам */
export function OwnWords({ label, value, min, max, examples = [], onChange }: { label: string; value: string; min: number; max: number; examples?: readonly string[]; onChange: (v: string) => void }) {
  return (
    <div className="space-y-3">
      <textarea
        className={`field py-3 ${min ? "min-h-[240px]" : "min-h-[150px]"}`}
        aria-label={label}
        value={value}
        maxLength={max}
        placeholder={examples.length ? `Жишээ:\n${examples.join("\n")}` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="text-[14px] leading-relaxed text-muted">Регистр, утас, дансны дугааргүйгээр бичээрэй. Хүний нэр, хаягийг бичиг бэлэн болсны дараа өөрийн төхөөрөмж дээр бөглөнө.</p>
    </div>
  );
}
