"use client";

import { NONE, joinPicked, picked } from "@/lib/bichuuleh/multi";
import { BLANK } from "@/lib/bichuuleh/questions";
import type { DraftQuestion } from "@/lib/bichuuleh/types";

/** Сонголтын товч. `off` — одоо сонгох боломжгүй бол шалтгаан нь */
export function Chip({ on, off, onClick, children }: { on: boolean; off?: string | null; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={!!off}
      onClick={onClick}
      className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-[15px] transition-colors ${off ? "cursor-not-allowed border-dashed border-line bg-bg text-muted" : on ? "border-ink bg-ink text-surface" : "border-line bg-surface text-ink hover:border-ink"}`}
    >
      {children}
      {off && <span className="block text-[13px]">{off}</span>}
    </button>
  );
}

/** Нэг сонголтыг нэмэх, хасах; «Байхгүй» бусдыгаа арилгана */
function toggle(options: readonly string[], value: string, o: string): string {
  if (o === NONE) return value === NONE ? "" : NONE;
  const now = picked(value);
  const next = now.includes(o) ? now.filter((x) => x !== o) : [...now, o];
  return next.length ? joinPicked(options, next) : "";
}

/** Нэг асуултын хариулт авах талбар: гэрээ бичүүлэх, гомдлын маягтад ижил */
export function QuestionInput({ q, value, off, onChange }: { q: DraftQuestion; value: string; off?: (option: string) => string | null; onChange: (v: string) => void }) {
  const blank = value === BLANK;
  const chips = (options: readonly string[]) => (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <Chip key={o} on={value === o} off={off?.(o)} onClick={() => onChange(o)}>
          {o}
        </Chip>
      ))}
    </div>
  );
  const common = { "aria-label": q.label, className: "field", value: blank ? "" : value, disabled: blank };
  return (
    <div className="space-y-3">
      {(q.kind === "choice" || q.kind === "yesno") &&
        (q.groups ? (
          <div className="space-y-5">
            {q.groups.map((g) => (
              <section key={g.title} className="space-y-2">
                <h3 className="text-[15px] font-bold text-ink">{g.title}</h3>
                {chips(g.options)}
              </section>
            ))}
          </div>
        ) : (
          chips(q.options ?? [])
        ))}
      {q.kind === "multi" && (
        <>
          <p className="text-[14px] text-muted">Хэдийг ч сонгож болно.</p>
          <ul className="space-y-2">
            {q.options?.map((o) => {
              const on = o === NONE ? value === NONE : picked(value).includes(o);
              return (
                <li key={o}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => onChange(toggle(q.options ?? [], value, o))}
                    className={`flex min-h-[48px] w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[15px] leading-snug text-ink transition-colors ${on ? "border-ink bg-accent-soft" : "border-line bg-surface hover:border-ink"}`}
                  >
                    <span aria-hidden className={`grid h-5 w-5 shrink-0 place-items-center rounded border text-[13px] font-bold leading-none ${on ? "border-ink bg-ink text-surface" : "border-muted"}`}>
                      {on ? "✓" : ""}
                    </span>
                    <span>{o}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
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
