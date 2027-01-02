"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CopyButton } from "@/components/geree/CopyButton";
import { LawCards } from "@/components/LawCards";
import type { ChatAnswer, ChatTurn, Offer } from "@/lib/chat/types";

export type Offers = Partial<Record<Offer, { href: string; label: string }>>;

export const answerText = (a: ChatAnswer) => [a.text, ...a.steps, a.ask].filter(Boolean).join("\n");

const TICK_MS = 30;
const TICKS = 45;

/** Шалгагдаж дууссан хариуг бичиж буй мэт гаргана (1.5 секунд хүртэл). Дэлгэц уншигч бүтнээр нь нэг удаа уншина */
function Typed({ text, onDone }: { text: string; onDone: () => void }) {
  const words = text.split(/(?<=\s)/);
  const [n, setN] = useState(0);
  const over = n >= words.length;
  useEffect(() => {
    if (over || matchMedia("(prefers-reduced-motion: reduce)").matches) return onDone();
    const t = setTimeout(() => setN(n + Math.ceil(words.length / TICKS)), TICK_MS);
    return () => clearTimeout(t);
  }, [n, over, words.length, onDone]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{words.slice(0, n).join("")}</span>
    </>
  );
}

export function Said({ text }: { text: string }) {
  return <p className="ml-auto w-fit max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-[16px] leading-relaxed text-surface">{text}</p>;
}

/** Нэг мессеж, түүний хариу. `fresh` — дөнгөж ирсэн хариу */
export function Answer({ t, offers, fresh = false }: { t: ChatTurn; offers: Offers; fresh?: boolean }) {
  const { answer: a } = t;
  const offer = offers[a.offer];
  const [typing, setTyping] = useState(fresh);
  const [done] = useState(() => () => setTyping(false));
  return (
    <article className="space-y-5">
      <Said text={t.question} />
      <div className="space-y-4 text-[16px] leading-relaxed text-ink">
        <p className="whitespace-pre-line break-words">{typing ? <Typed text={a.text} onDone={done} /> : a.text}</p>
        {!typing && (
          <>
            {a.steps.length > 0 && (
              <ol className="list-decimal space-y-1 pl-5" aria-label="Юу хийх вэ">
                {a.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            )}
            {a.ask && <p>{a.ask}</p>}
            {a.kind === "advice" && <p className="text-[14px] text-muted">Энэ хариуг хуулийн заалттай тулгаж чадаагүй тул ерөнхий зөвлөмж гэж ойлгоорой.</p>}
            {a.kind === "law" && <p className="text-[14px] text-muted">Энэ бол хуульд юу гэж заасны тайлбар. Аль тохиолдол танд хамаарахыг дээрх нөхцөлүүдтэй тулгаж үзээрэй. Ишилсэн заалт бүрийг доороос эх бичвэрээр нь уншиж болно.</p>}
            {a.law.length > 0 && (
              <details className="group rounded-xl border border-line bg-surface px-4">
                <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                  Үндэслэсэн хуулийн заалт ({a.law.length})
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180">
                    <path d="m3 6 5 5 5-5" />
                  </svg>
                </summary>
                <div className="space-y-3 pb-4">
                  <LawCards law={a.law} />
                </div>
              </details>
            )}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <CopyButton text={answerText(a)} className="!min-h-[44px]" />
              {offer && (
                <Link href={offer.href} className="link inline-flex min-h-[44px] items-center text-[15px]">
                  {offer.label}
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </article>
  );
}
