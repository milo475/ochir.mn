"use client";

import { useState, type FormEvent } from "react";
import { Answer, answerText, Said } from "@/components/chat/Answer";
import { send } from "@/components/minii/api";
import { HISTORY, QUESTION_MAX, type ChatTurn } from "@/lib/chat/types";

/** Зочны чаттай ижил AI, ижил харагдац; яриа зөвхөн энэ хуудсанд байна */
export function TestChat() {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [text, setText] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const q = text.trim();
    if (!q || asked) return;
    setAsked(q);
    setText("");
    setError(null);
    try {
      const history = turns.slice(-HISTORY).map((t) => ({ question: t.question, answer: answerText(t.answer) }));
      const r = await send<{ turn: ChatTurn }>("/admin/chat/test", "POST", { text: q, history });
      setTurns((x) => [...x, r.turn]);
    } catch (x) {
      setText(q);
      setError(x instanceof Error ? x.message : "Болсонгүй. Дахин оролдоно уу.");
    } finally {
      setAsked(null);
    }
  }

  return (
    <div className="space-y-6">
      {turns.map((t, i) => (
        <Answer key={i} t={t} offers={{}} />
      ))}
      {asked && (
        <div className="space-y-4" role="status">
          <Said text={asked} />
          <p className="text-[15px] text-muted">Хариулж байна. 30 секунд орчим.</p>
        </div>
      )}
      {error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 px-3 py-2 text-sm text-ink" role="alert">
          {error}
        </p>
      )}
      <form onSubmit={submit} className="space-y-3">
        <label className="text-sm font-semibold" htmlFor="q">
          Асуулт
        </label>
        <textarea id="q" className="field min-h-[96px] py-2" value={text} maxLength={QUESTION_MAX} onChange={(e) => setText(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary min-h-[44px]" disabled={!!asked || !text.trim()}>
            Асуух
          </button>
          {turns.length > 0 && (
            <button type="button" className="btn-ghost min-h-[44px]" disabled={!!asked} onClick={() => setTurns([])}>
              Шинэ яриа
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
