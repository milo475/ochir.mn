"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LawCards } from "@/components/LawCards";
import { send } from "@/components/minii/api";
import { QUESTION_MAX, QUESTION_MIN, type ChatTurn, type Offer } from "@/lib/chat/types";
import { dateMn } from "@/lib/geree/date";

const SAMPLES = [
  "Түрээсийн барьцаа мөнгийг эзэн буцаож өгөхгүй байна. Яах вэ?",
  "Дэлгүүрээс авсан бараа гэмтэлтэй байвал буцааж болох уу?",
  "Ажлаас гарахад сүүлийн цалинг хэзээ өгдөг вэ?",
  "Зээлийн гэрээнд заасан алданги хэт өндөр байвал яах вэ?",
];
export type Offers = Partial<Record<Offer, { href: string; label: string }>>;

export function Answer({ t, offers }: { t: ChatTurn; offers: Offers }) {
  const { answer: a } = t;
  const offer = offers[a.offer];
  return (
    <article className="space-y-4">
      <p className="ml-auto w-fit max-w-[90%] whitespace-pre-line break-words rounded-2xl rounded-br-sm bg-ink px-4 py-3 text-[16px] leading-relaxed text-surface">{t.question}</p>
      <div className="space-y-4">
        <p className="whitespace-pre-line break-words text-[16px] leading-relaxed text-ink">{a.text}</p>
        {a.steps.length > 0 && (
          <div>
            <h3 className="text-[15px] font-bold text-ink">Юу хийх вэ?</h3>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-[16px] leading-relaxed">
              {a.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        )}
        {a.ask && <p className="text-[16px] leading-relaxed text-ink">{a.ask}</p>}
        {a.law.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-[15px] font-bold text-ink">Үндэслэсэн хууль</h3>
            <LawCards law={a.law} />
          </div>
        )}
        {a.kind === "advice" && <p className="text-[14px] text-muted">Энэ хариуг хуулийн заалттай тулгаж чадаагүй тул ерөнхий зөвлөмж гэж ойлгоорой.</p>}
        {offer && (
          <Link href={offer.href} className="link inline-flex min-h-[44px] items-center text-[16px] font-semibold">
            {offer.label}
          </Link>
        )}
      </div>
    </article>
  );
}

export function Chat({
  open,
  signedIn,
  threads,
  thread: startThread,
  turns: startTurns,
  offers,
}: {
  open: boolean;
  signedIn: boolean;
  threads: { id: string; title: string; updatedAt: string }[];
  thread: string | null;
  turns: ChatTurn[];
  offers: Offers;
}) {
  const router = useRouter();
  const [turns, setTurns] = useState(startTurns);
  const [thread, setThread] = useState(startThread);
  const [text, setText] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const last = useRef<HTMLDivElement>(null);
  const busy = asked !== null;
  const length = text.trim().length;

  // Шинэ асуулт, хариуны эхийг дэлгэцэд гаргана; хадгалсан яриаг нээхэд гүйлгэхгүй
  useEffect(() => {
    if (busy || turns.length > startTurns.length) last.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [busy, turns.length, startTurns.length]);

  async function submit() {
    const q = text.trim();
    if (busy || q.length < QUESTION_MIN || !ok) return;
    setAsked(q);
    setText("");
    setError(null);
    try {
      const past = signedIn ? [] : turns.slice(-3).map((t) => ({ question: t.question, answer: [t.answer.text, ...t.answer.steps, t.answer.ask].filter(Boolean).join("\n") }));
      const r = await send<{ turn: ChatTurn; left: number; thread: string | null }>("/api/chat", "POST", { text: q, consent: true, thread, history: past });
      setTurns((x) => [...x, r.turn]);
      setLeft(r.left);
      if (r.thread && r.thread !== thread) {
        setThread(r.thread);
        window.history.replaceState(null, "", `/chat?yaria=${r.thread}`);
      }
      if (signedIn && !r.thread) setError("Уучлаарай, энэ хариу бүртгэлд тань хадгалагдсангүй. Хэрэгтэй бол хуулж аваарай.");
    } catch (e) {
      setText(q);
      setError(e instanceof Error ? e.message : "Уучлаарай, болсонгүй. Дахин оролдоно уу.");
    } finally {
      setAsked(null);
    }
  }
  async function remove() {
    try {
      await send("/api/chat", "DELETE", { thread });
      setThread(null);
      setTurns([]);
      setAsking(false);
      router.replace("/chat");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, болсонгүй. Дахин оролдоно уу.");
    }
  }

  return (
    <div className="space-y-6">
      {signedIn && threads.length > 0 && (
        <details className="card px-5 py-2">
          <summary className="flex min-h-[44px] cursor-pointer items-center text-[16px] font-semibold text-ink">Өмнөх яриа ({threads.length})</summary>
          <ul className="divide-y divide-line pb-2">
            {threads.map((t) => (
              <li key={t.id}>
                {/* Бүтнээр ачаалж, яриаг серверээс шинээр авна */}
                <a href={`/chat?yaria=${t.id}`} aria-current={t.id === thread ? "page" : undefined} className="flex min-h-[48px] flex-wrap items-center justify-between gap-x-4 py-2 text-[15px] text-ink hover:underline">
                  <span className="min-w-0 break-words">{t.title}</span>
                  <span className="text-[13px] text-muted">{dateMn(t.updatedAt)}</span>
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}

      {turns.length > 0 || busy ? (
        <div className="space-y-10" aria-live="polite">
          {turns.map((t, i) => (
            <div key={i} ref={!busy && i === turns.length - 1 ? last : undefined} className="scroll-mt-20">
              <Answer t={t} offers={offers} />
            </div>
          ))}
          {busy && (
            <div ref={last} className="scroll-mt-20 space-y-4">
              <p className="ml-auto w-fit max-w-[90%] whitespace-pre-line break-words rounded-2xl rounded-br-sm bg-ink px-4 py-3 text-[16px] leading-relaxed text-surface">{asked}</p>
              <p className="animate-pulse text-[16px] text-ink motion-reduce:animate-none">Хуулийн заалтуудаас хайж, хариу бичиж байна. Нэг минут хүртэл болж магадгүй.</p>
            </div>
          )}
        </div>
      ) : (
        open && (
          <div>
            <h2 className="text-[17px] font-bold">Жишээ асуулт</h2>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {SAMPLES.map((s) => (
                <li key={s}>
                  <button type="button" className="h-full min-h-[48px] w-full rounded-xl border border-line bg-surface px-4 py-3 text-left text-[15px] leading-snug text-ink transition-colors hover:border-ink" onClick={() => setText(s)}>
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )
      )}

      {error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 px-3 py-2 text-[15px] text-ink" role="alert">
          {error}
        </p>
      )}

      {open ? (
        <form
          className="card space-y-3 p-4 sm:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label htmlFor="asuult" className="text-[17px] font-bold text-ink">
            {turns.length ? "Үргэлжлүүлж асуух" : "Танд юу тохиолдсон бэ?"}
          </label>
          <textarea
            id="asuult"
            className="field min-h-[110px] py-3"
            value={text}
            maxLength={QUESTION_MAX}
            aria-describedby="asuult-hint"
            onChange={(e) => setText(e.target.value)}
          />
          <p id="asuult-hint" className="text-[14px] leading-relaxed text-muted">
            Хүний нэр, регистр, дансны дугаар бичих шаардлагагүй.{!signedIn && " Нэвтрээгүй тул энэ яриа хадгалагдахгүй, хуудсаа хаахад арилна."}
          </p>
          {turns.length === 0 && (
            <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--ink-rgb))]" checked={ok} onChange={(e) => setOk(e.target.checked)} />
              <span>
                AI хариулж байгааг, энэ нь хуулийн зөвлөгөө биш гэдгийг ойлгосон.{" "}
                <Link href="/terms#chat" className="link" target="_blank" rel="noopener noreferrer">
                  Үйлчилгээний нөхцөл
                </Link>
                ,{" "}
                <Link href="/privacy#chat" className="link" target="_blank" rel="noopener noreferrer">
                  Нууцлалын бодлого
                </Link>
                -ыг зөвшөөрч байна.
              </span>
            </label>
          )}
          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={busy || length < QUESTION_MIN || !ok}>
            {busy ? "Хариулж байна…" : "Асуух"}
          </button>
          {left !== null && <p className="text-[14px] text-muted">{left > 0 ? `Өнөөдөр дахин ${left} асуулт үнэгүй асууж болно.` : "Өнөөдрийн үнэгүй асуулт тань дууслаа. Маргааш дахин асуугаарай."}</p>}
        </form>
      ) : (
        <div className="card p-5 sm:p-8" role="status">
          <h2 className="text-xl font-bold">Түр хаалттай</h2>
          <p className="mt-2 text-[15px] leading-relaxed">Уучлаарай, асуулт хариулт түр ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу.</p>
        </div>
      )}

      {thread && !busy && (
        <div className="flex flex-wrap items-center gap-x-6 text-[15px]">
          <a href="/chat" className="link inline-flex min-h-[44px] items-center">
            Шинэ яриа эхлүүлэх
          </a>
          {asking ? (
            <>
              <span className="text-ink">Энэ яриаг устгах уу?</span>
              <button type="button" className="link min-h-[44px]" onClick={() => void remove()}>
                Тийм, устгах
              </button>
              <button type="button" className="link min-h-[44px]" onClick={() => setAsking(false)}>
                Болих
              </button>
            </>
          ) : (
            <button type="button" className="link min-h-[44px]" onClick={() => setAsking(true)}>
              Энэ яриаг устгах
            </button>
          )}
        </div>
      )}
    </div>
  );
}
