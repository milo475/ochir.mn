"use client";

import { useState } from "react";
import { CONTRACT_GROUPS, CONTRACT_OPTIONS, PAPER_OPTIONS, guessDoc, matches, type FreeOption } from "@/lib/bichuuleh/free/options";
import { NAME_MAX, cleanName, nameError } from "@/lib/bichuuleh/input";
import { CONTRACTS } from "@/lib/bichuuleh/registry";
import type { DraftType } from "@/lib/bichuuleh/types";

/** `doc` — «Өөр гэрээ, бичиг»-ийн төрөл; null бол дараагийн алхамд асууна */
export interface Picked {
  type: DraftType;
  doc?: string | null;
  name?: string;
}

const card = (on: boolean) => `rounded-xl border p-4 text-left transition-colors ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface hover:border-ink"}`;
const H3 = "text-[16px] font-bold text-ink";

/**
 * Ямар бичиг хэрэгтэй вэ: хайх буюу өөрөө бичих талбар, бэлэн загварууд, бусад түгээмэл бичиг.
 * `free` false (хуулийн сан дутуу) үед зөвхөн бэлэн загварууд.
 */
export function TypePicker({ free, type, doc, name, onPick }: { free: boolean; type: DraftType | null; doc?: string; name?: string; onPick: (p: Picked) => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const said = cleanName(text);

  const pick = (o: FreeOption) => onPick({ type: "free", doc: o.doc, name: o.label === o.doc ? "" : o.label });
  const own = () => {
    const e = said.length < 3 ? "Ямар гэрээ, бичиг хэрэгтэйгээ бичээрэй." : nameError(said);
    if (e) return setError(e);
    onPick({ type: "free", doc: guessDoc(said), name: said });
  };

  const ready = (list: typeof CONTRACTS) => (
    <ul className="grid gap-2 sm:grid-cols-2">
      {list.map((c) => (
        <li key={c.type} className="grid">
          <button type="button" aria-pressed={type === c.type} onClick={() => onPick({ type: c.type })} className={card(type === c.type)}>
            <span className="block text-[16px] font-semibold">{c.label}</span>
            <span className={`mt-0.5 block text-[13px] ${type === c.type ? "text-surface/80" : "text-muted"}`}>{c.hint}</span>
          </button>
        </li>
      ))}
    </ul>
  );
  const others = (list: readonly FreeOption[]) => (
    <ul className="flex flex-wrap gap-2">
      {list.map((o) => {
        const on = type === "free" && doc === o.doc && (name ?? "") === (o.label === o.doc ? "" : o.label);
        return (
          <li key={o.label}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => pick(o)}
              className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-[15px] transition-colors ${on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"}`}
            >
              {o.label}
            </button>
          </li>
        );
      })}
    </ul>
  );

  if (!free) return ready(CONTRACTS);

  const readyHits = said ? CONTRACTS.filter((c) => matches(said, `${c.label} ${c.hint}`)) : [];
  const otherHits = said ? [...CONTRACT_OPTIONS, ...PAPER_OPTIONS].filter((o) => matches(said, `${o.label} ${o.also ?? ""}`)) : [];
  return (
    <div className="space-y-7">
      <div>
        <label htmlFor="draft-name" className="block text-[15px] leading-relaxed">
          Хэрэгтэй гэрээ, бичгээ өөрөө бичээрэй, эсвэл доороос сонгоорой.
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="draft-name"
            className="field"
            value={text}
            maxLength={NAME_MAX + 1}
            autoComplete="off"
            enterKeyHint="go"
            placeholder="Жишээ: малчин хөлслөх гэрээ"
            aria-describedby={error ? "draft-name-error" : undefined}
            aria-invalid={error ? true : undefined}
            onChange={(e) => {
              setError(null);
              setText(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
              // Маягтын «Цааш» биш, бичсэнээр нь эхэлнэ
              e.preventDefault();
              own();
            }}
          />
          <button type="button" className="btn-primary shrink-0" onClick={own}>
            Бичүүлэх
          </button>
        </div>
        {error && (
          <p id="draft-name-error" className="mt-2 text-[15px] text-ink" role="alert">
            {error}
          </p>
        )}
      </div>

      {readyHits.length + otherHits.length > 0 ? (
        <div className="space-y-3">
          <h3 className={H3}>Үүнтэй төстэй</h3>
          {readyHits.length > 0 && ready(readyHits)}
          {otherHits.length > 0 && others(otherHits)}
          <p className="text-[14px] leading-relaxed text-muted">Аль нь ч биш бол дээрх «Бичүүлэх» товчийг дараарай. Таны бичсэнээр бэлдэнэ.</p>
        </div>
      ) : said ? (
        <p className="text-[15px] leading-relaxed">Жагсаалтад ийм бичиг алга. Зүгээр ээ, «Бичүүлэх» товчийг дараад юу тохирсон, юу хэрэгтэйгээ өөрийн үгээр бичээрэй.</p>
      ) : (
        <>
          <div className="space-y-3">
            <h3 className={H3}>Бэлэн загвартай</h3>
            {ready(CONTRACTS)}
          </div>
          <div className="space-y-3">
            <h3 className={H3}>Бусад гэрээ, сэдвээр</h3>
            <div className="divide-y divide-line rounded-xl border border-line">
              {CONTRACT_GROUPS.map((g) => (
                <details key={g.title} className="group" open={type === "free" && g.options.some((o) => o.label === name) ? true : undefined}>
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0">
                      <span className="block text-[16px] font-semibold text-ink">{g.title}</span>
                      <span className="mt-0.5 block text-[13px] text-muted group-open:hidden">
                        {g.options.length} төрөл:{" "}
                        {g.options
                          .slice(0, 2)
                          .map((o) => o.label)
                          .join(", ")}
                        …
                      </span>
                    </span>
                    <span aria-hidden className="shrink-0 text-[20px] leading-none text-muted transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <div className="px-4 pb-4">{others(g.options)}</div>
                </details>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <h3 className={H3}>Нэхэмжлэл, гомдол, бусад бичиг</h3>
            {others(PAPER_OPTIONS)}
          </div>
        </>
      )}
    </div>
  );
}
