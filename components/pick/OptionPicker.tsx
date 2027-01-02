"use client";

import Link from "next/link";
import { useState } from "react";
import { NAME_MAX, cleanName, matches, nameError, type PickOption } from "@/lib/pick";

/** Том товч: түгээмэл, тусгай асуулттай төрөл */
export interface PickCard extends PickOption {
  key: string;
  hint?: string;
}
export interface PickGroup<T> {
  title: string;
  options: readonly T[];
}

const OFF = "cursor-not-allowed border-dashed border-line bg-bg text-muted";
const card = (on: boolean, off?: string) => `rounded-xl border p-4 text-left transition-colors ${off ? OFF : on ? "border-ink bg-ink text-surface" : "border-line bg-surface hover:border-ink"}`;
const chip = (on: boolean, off?: string) =>
  `min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-[15px] transition-colors ${off ? OFF : on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"}`;
const H3 = "text-[16px] font-bold text-ink";

/** Том товчнууд дангаараа (жагсаалт, хайлт хэрэггүй үед) */
export function CardGrid({ cards, chosen, onCard }: { cards: readonly PickCard[]; chosen: string | null; onCard: (key: string) => void }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {cards.map((c) => (
        <li key={c.key} className="grid">
          <button type="button" disabled={!!c.off} aria-pressed={chosen === c.key} onClick={() => onCard(c.key)} className={card(chosen === c.key, c.off)}>
            <span className="block text-[16px] font-semibold">{c.label}</span>
            {(c.off ?? c.hint) && <span className={`mt-0.5 block text-[13px] ${chosen === c.key && !c.off ? "text-surface/80" : "text-muted"}`}>{c.off ?? c.hint}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Гурван маягтын эхний алхам: хайх буюу өөрийн үгээр бичих талбар, түгээмэл төрлүүд, сэдвээр бүлэглэсэн бүрэн жагсаалт.
 * Жагсаалтад байхгүй зүйлийг хүн өөрөө нэрлэнэ — «таных энд алга» гэж хэзээ ч хэлэхгүй.
 */
export function OptionPicker<T extends PickOption>(p: {
  id: string;
  intro: string;
  placeholder: string;
  /** Товчны нэр */
  action: string;
  /** Юу ч бичээгүй үед */
  ask: string;
  /** Хайлтад олдсон, олдоогүй үеийн тайлбар */
  hitsNote: string;
  noneNote: string;
  cards: readonly PickCard[];
  cardsTitle: string;
  groups: readonly PickGroup<T>[];
  groupsTitle: string;
  extra?: PickGroup<T> & { note?: string };
  /** Одоогийн сонголт */
  chosenCard: string | null;
  chosen: (o: T) => boolean;
  /** Өөр маягт руу дагуулах сонголт */
  href?: (o: T) => string | null;
  onCard: (key: string) => void;
  onOption: (o: T) => void;
  onOwn: (name: string) => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const said = cleanName(text);
  const own = () => {
    const e = said.length < 3 ? p.ask : nameError(said);
    if (e) return setError(e);
    p.onOwn(said);
  };

  const chips = (list: readonly T[]) => (
    <ul className="flex flex-wrap gap-2">
      {list.map((o) => {
        const to = p.href?.(o);
        return (
          <li key={o.label}>
            {to ? (
              <Link href={to} className={`${chip(false)} inline-flex items-center gap-2`}>
                {o.label}
                <span aria-hidden>→</span>
              </Link>
            ) : (
              <button type="button" disabled={!!o.off} aria-pressed={p.chosen(o)} onClick={() => p.onOption(o)} className={chip(p.chosen(o), o.off)}>
                {o.label}
                {o.off && <span className="block text-[13px]">{o.off}</span>}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );

  const cardHits = said ? p.cards.filter((c) => matches(said, `${c.label} ${c.hint ?? ""} ${c.also ?? ""}`)) : [];
  const optionHits = said ? [...p.groups.flatMap((g) => g.options), ...(p.extra?.options ?? [])].filter((o) => matches(said, `${o.label} ${o.also ?? ""}`)) : [];
  return (
    <div className="space-y-7">
      <div>
        <label htmlFor={p.id} className="block text-[15px] leading-relaxed">
          {p.intro}
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id={p.id}
            className="field"
            value={text}
            maxLength={NAME_MAX + 1}
            autoComplete="off"
            enterKeyHint="go"
            placeholder={p.placeholder}
            aria-describedby={error ? `${p.id}-error` : undefined}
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
            {p.action}
          </button>
        </div>
        {error && (
          <p id={`${p.id}-error`} className="mt-2 text-[15px] text-ink" role="alert">
            {error}
          </p>
        )}
      </div>

      {cardHits.length + optionHits.length > 0 ? (
        <div className="space-y-3">
          <h3 className={H3}>Үүнтэй төстэй</h3>
          {cardHits.length > 0 && <CardGrid cards={cardHits} chosen={p.chosenCard} onCard={p.onCard} />}
          {optionHits.length > 0 && chips(optionHits)}
          <p className="text-[14px] leading-relaxed text-muted">{p.hitsNote}</p>
        </div>
      ) : said ? (
        <p className="text-[15px] leading-relaxed">{p.noneNote}</p>
      ) : (
        <>
          <div className="space-y-3">
            <h3 className={H3}>{p.cardsTitle}</h3>
            <CardGrid cards={p.cards} chosen={p.chosenCard} onCard={p.onCard} />
          </div>
          <div className="space-y-3">
            <h3 className={H3}>{p.groupsTitle}</h3>
            <div className="divide-y divide-line rounded-xl border border-line">
              {p.groups.map((g) => (
                <details key={g.title} className="group" open={g.options.some(p.chosen) ? true : undefined}>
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
                  <div className="px-4 pb-4">{chips(g.options)}</div>
                </details>
              ))}
            </div>
          </div>
          {p.extra && p.extra.options.length > 0 && (
            <div className="space-y-3">
              <h3 className={H3}>{p.extra.title}</h3>
              {p.extra.note && <p className="text-[14px] leading-relaxed text-muted">{p.extra.note}</p>}
              {chips(p.extra.options)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
