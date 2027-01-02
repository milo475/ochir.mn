"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/geree/CopyButton";
import { LawCards } from "@/components/LawCards";
import { Chip } from "@/components/wizard/Question";
import { tg } from "@/data/prices";
import { CHECK_KINDS, kindLabel, type CheckKey } from "@/lib/geree/check/kinds";
import { lawsOf, valueText } from "@/lib/geree/check/show";
import type { Side } from "@/lib/geree/check/types";
import { CONTRACT_TYPE_LABEL, CONTRACT_TYPES, isContractType, type ContractType } from "@/lib/geree/types";
import type { ClauseAnswer } from "@/lib/zaalt/clause";

const MIN = 20;
const MAX = 1200;
const SAMPLE = "Түрээсийн төлбөрийг хугацаанд нь төлөөгүй бол хоног тутамд төлөгдөөгүй дүнгийн 1 хувиар алданги тооцно.";
const VERDICT = {
  limit: { label: "Хуультай зөрсөн зүйл байна", mark: "bg-tertiary" },
  care: { label: "Анхаарах зүйл байна", mark: "bg-accent" },
  fine: { label: "Манай дүрмээр асуудал олдсонгүй", mark: "bg-muted" },
  none: { label: "Энэ заалтад тохирох дүрэм алга", mark: "bg-muted" },
} as const;

export function ClauseResult({ a, fromMnt, left }: { a: ClauseAnswer; fromMnt: number; left: number }) {
  const [side, setSide] = useState<Side>("a");
  const { items, pairs } = a.sides[side];
  const v = VERDICT[items.some((x) => x.level === "limit") ? "limit" : items.length ? "care" : a.read.length ? "fine" : "none"];
  const by = new Map(a.clauses.map((c) => [c.id, c]));
  return (
    <section aria-labelledby="clause-h" className="space-y-5 border-t border-line pt-6">
      {a.read.length > 0 && (
        <div>
          <p className="text-[15px] font-semibold text-ink">Та аль тал нь вэ?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["a", "b"] as const).map((s) => (
              <Chip key={s} on={side === s} onClick={() => setSide(s)}>
                {a.roles[s]}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <h2 id="clause-h" tabIndex={-1} className="flex items-center gap-2 text-xl font-bold leading-snug text-ink outline-none">
        <span aria-hidden="true" className={`h-3 w-3 shrink-0 ${v.mark}`} />
        {v.label}
      </h2>
      {!a.read.length && (
        <p className="text-[16px] leading-relaxed">
          Бид түгээмэл заалтуудад зориулсан бэлэн дүрмээр шалгадаг. Энэ заалт тэдгээрт хамаарсангүй. Энэ нь заалт зүгээр гэсэн үг биш: нөгөө талаас утгыг нь тодруулж, холбогдох хуулийг нь{" "}
          <Link href="/chat" className="link">
            AI чатаас
          </Link>{" "}
          асуугаарай.
        </p>
      )}
      {items.map((x) => (
        <article key={x.id} className="space-y-3">
          <h3 className="text-[17px] font-bold leading-snug text-ink">{x.title}</h3>
          <p className="text-[16px] leading-relaxed">{x.explain}</p>
          <LawCards law={lawsOf(a.laws, x.law)} />
          <div>
            <h4 className="text-[15px] font-bold text-ink">Юу хийх вэ?</h4>
            <p className="mt-1 text-[16px] leading-relaxed">{x.advice}</p>
          </div>
          {x.text && (
            <div className="rounded-xl border-2 border-ink p-4">
              <h4 className="text-[15px] font-bold text-ink">Ингэж засуулахыг санал болгоно</h4>
              <p className="mt-2 font-serif text-[17px] leading-relaxed text-ink">{x.text}</p>
              <CopyButton text={x.text} className="mt-3" />
            </div>
          )}
        </article>
      ))}
      {pairs.map((x) => (
        <article key={x.topic} className="space-y-3">
          <h3 className="text-[17px] font-bold leading-snug text-ink">{x.label}: хуульд юу гэж заасан бэ?</h3>
          {x.note && <p className="text-[16px] leading-relaxed">{x.note}</p>}
          <LawCards law={lawsOf(a.laws, x.law)} />
        </article>
      ))}
      {a.read.some((t) => t.fields.length > 0) && (
        <details>
          <summary className="link inline-flex min-h-[44px] cursor-pointer items-center text-[15px]">Заалтаас тань юу уншсан бэ?</summary>
          <dl className="mt-2 space-y-1 text-[15px]">
            {a.read.flatMap((t) =>
              t.clauses.flatMap((id) =>
                t.fields.map((f) => {
                  const x = by.get(id)?.values[f.id];
                  return (
                    <div key={`${id}.${f.id}`} className="flex flex-wrap gap-x-2">
                      <dt className="text-muted">
                        {t.label}, {f.label}:
                      </dt>
                      <dd className="text-ink">
                        {valueText(f, x?.v ?? "")}
                        {x?.sure === false && " (баттай уншиж чадсангүй, дүрэмд оруулаагүй)"}
                      </dd>
                    </div>
                  );
                }),
              ),
            )}
          </dl>
        </details>
      )}
      <p className="text-[14px] leading-relaxed text-muted">
        Дүгнэлт бүр урьдчилан бичсэн дүрмээр гарсан, AI зөвхөн заалтыг уншсан. Гэрээний бусад хэсгээс шалтгаалах зүйлийг шалгаагүй. Хуулийн зөвлөгөө биш. {left > 0 ? `Өнөөдөр дахин ${left} заалт үнэгүй шалгуулж болно.` : ""}
      </p>
      <div className="rounded-xl bg-accent-soft p-4 sm:p-5">
        <p className="text-[16px] font-bold text-ink">Гэрээний үлдсэн заалтууд яаж бичигдсэн бэ?</p>
        <p className="mt-1 text-[15px] leading-relaxed">Гэрээгээ бүтнээр нь оруулбал заалтуудыг нь уншиж, дутуу зүйлийг олж, нөгөө талд өгөх засварын саналыг бэлдэж өгнө.</p>
        <Link href={isContractType(a.key) ? `/geree?type=${a.key}` : "/geree"} className="btn-primary mt-4 w-full text-center sm:w-auto">
          Бүтнээр нь шалгуулах · {tg(fromMnt)}-өөс
        </Link>
      </div>
    </section>
  );
}

/** Товчоор гарсан түгээмэл төрлөөс бусад нь, жагсаалтаар */
const REST = (Object.keys(CHECK_KINDS) as CheckKey[]).filter((k) => !isContractType(k));

export function ClauseForm({ initialType, fromMnt }: { initialType: ContractType | null; fromMnt: number }) {
  const [type, setType] = useState<ContractType | null>(initialType);
  /** «Бусад»-ыг сонгоод нарийвчилсан төрөл */
  const [rest, setRest] = useState<CheckKey | "">("");
  const [text, setText] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ a: ClauseAnswer; left: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const length = text.trim().length;
  const missing = [...(type ? [] : ["гэрээний төрлөө сонгох"]), ...(length < MIN ? ["заалтаа бичих"] : []), ...(ok ? [] : ["нөхцөлийг зөвшөөрөх"])];

  useEffect(() => {
    if (result) box.current?.querySelector<HTMLElement>("#clause-h")?.focus();
  }, [result]);

  async function submit() {
    if (busy || missing.length || !type) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const r = await fetch("/api/zaalt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: (type === "other" && rest) || type, text, consent: true }) });
      const b = (await r.json().catch(() => ({}))) as { answer?: ClauseAnswer; left?: number; error?: string };
      if (!r.ok || !b.answer) throw new Error(b.error ?? "Уучлаарай, шалгаж чадсангүй. Дахин оролдоно уу.");
      setResult({ a: b.answer, left: b.left ?? 0 });
    } catch (e) {
      setError(e instanceof Error && !(e instanceof TypeError) ? e.message : "Уучлаарай, интернэт холболтоо шалгаад дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="text-lg font-bold text-ink">1. Ямар гэрээ вэ?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {CONTRACT_TYPES.map((t) => (
            <label
              key={t}
              className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-full border px-4 text-[15px] font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink ${
                type === t ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"
              }`}
            >
              <input type="radio" name="type" value={t} className="sr-only" checked={type === t} onChange={() => setType(t)} />
              {CONTRACT_TYPE_LABEL[t]}
            </label>
          ))}
        </div>
        {type === "other" && (
          <label className="mt-4 block">
            <span className="text-[15px] font-semibold text-ink">Аль нь вэ? Мэдэхгүй бол хоосон үлдээгээрэй</span>
            <select className="field mt-1" value={rest} onChange={(e) => setRest(e.target.value as CheckKey | "")}>
              <option value="">Мэдэхгүй</option>
              {REST.map((k) => (
                <option key={k} value={k}>
                  {kindLabel(k)}
                </option>
              ))}
            </select>
          </label>
        )}
      </fieldset>
      <div>
        <label htmlFor="clause" className="text-lg font-bold text-ink">
          2. Эргэлзэж байгаа заалт
        </label>
        <p id="clause-hint" className="mt-1 text-[14px] leading-relaxed text-muted">
          Гэрээн дээрх шигээ үгчлэн бичээрэй. Хүний нэр, регистр, дансны дугаар бичих шаардлагагүй.
        </p>
        <textarea id="clause" className="field mt-2 min-h-[150px] py-3" value={text} maxLength={MAX} aria-describedby="clause-hint" onChange={(e) => setText(e.target.value)} />
        <div className="mt-1 flex items-center justify-between gap-3 text-[13px] text-muted">
          <button type="button" className="link min-h-[44px] text-[14px]" onClick={() => { setText(SAMPLE); setType("rental"); }}>
            Жишээ заалтаар туршиж үзэх
          </button>
          <span className="tabular-nums">
            {length}/{MAX}
          </span>
        </div>
      </div>
      <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--ink-rgb))]" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <span>
          Энэ бол хуулийн зөвлөгөө биш гэдгийг ойлгосон.{" "}
          <Link href="/terms#zaalt" className="link" target="_blank" rel="noopener noreferrer">
            Үйлчилгээний нөхцөл
          </Link>
          ,{" "}
          <Link href="/privacy#zaalt" className="link" target="_blank" rel="noopener noreferrer">
            Нууцлалын бодлого
          </Link>
          -ыг зөвшөөрч байна.
        </span>
      </label>
      {error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 px-3 py-2 text-[15px] text-ink" role="alert">
          {error}
        </p>
      )}
      <div>
        <button type="button" className="btn-primary w-full sm:w-auto" disabled={busy || missing.length > 0} onClick={submit}>
          {busy ? "Шалгаж байна…" : "Үнэгүй шалгуулах"}
        </button>
        <p className="mt-3 text-[15px] text-ink" role="status">
          {busy ? "Заалтыг хоёр удаа уншиж, дүрэмтэй тулгаж байна. Нэг минут хүртэл болж магадгүй." : missing.length && !result ? `Үлдсэн нь: ${missing.join(", ")}.` : ""}
        </p>
      </div>
      <div ref={box}>{result && <ClauseResult a={result.a} fromMnt={fromMnt} left={result.left} />}</div>
    </div>
  );
}
