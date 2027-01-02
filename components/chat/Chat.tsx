"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { send, SendError } from "@/components/minii/api";
import { HISTORY, QUESTION_MAX, type ChatTurn } from "@/lib/chat/types";
import { Answer, answerText, Said, type Offers } from "./Answer";
import { FREE_DAILY } from "@/lib/chat/config";
import type { PlanId } from "@/lib/pass/plans";
import type { PassView } from "@/lib/pass/service";
import { PassCard, PassDialog } from "./Pass";
import { NewChat, Threads, type Thread } from "./Threads";

const SAMPLES = [
  "Түрээсийн барьцаа мөнгийг эзэн буцаож өгөхгүй байна. Яах вэ?",
  "Дэлгүүрээс авсан бараа гэмтэлтэй байвал буцааж болох уу?",
  "Ажлаас гарахад сүүлийн цалинг хэзээ өгдөг вэ?",
  "Зээлийн гэрээнд заасан алданги хэт өндөр байвал яах вэ?",
];
/** Нөхцөлийг нэг төхөөрөмж дээр нэг л удаа асууна */
const OK_KEY = "os-chat-ok";
const SLOW_MS = 6000;
/** Шинэ мессеж дэлгэцийн дээд талд гарч, хариу нь бичих хэсгийн ард биш, доор нь багтана */
const ROOM = "min-h-[calc(100dvh-240px)]";
const FAILED = "Уучлаарай, болсонгүй. Дахин оролдоно уу.";
/** Төлбөрийн хуудаснаас буцсаны дараа: 3 секунд тутам, 2 минут орчим */
const PAY_EVERY_MS = 3000;
const PAY_TRIES = 40;

/** Удвал яагаад гэдгийг хэлнэ: хуулийн асуулт энгийн яриагаар бодвол удаан */
function Waiting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex min-h-[28px] items-center gap-3 text-[15px] text-text" role="status">
      <span className="flex gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className="typing-dot h-2 w-2 rounded-full bg-ink" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </span>
      {slow ? "Хуулийн асуултад нэг минут хүртэл болж магадгүй." : <span className="sr-only">Хариу бичиж байна</span>}
    </div>
  );
}

export function Chat({
  open,
  signedIn,
  canLogin,
  threads: startThreads,
  thread: startThread,
  turns: startTurns,
  offers,
  about,
  pass: startPass,
  onSale,
  erh,
}: {
  open: boolean;
  signedIn: boolean;
  canLogin: boolean;
  threads: Thread[];
  thread: string | null;
  turns: ChatTurn[];
  offers: Offers;
  /** Хоосон чатын доод тайлбар */
  about: ReactNode;
  /** Нэвтэрсэн хүний багц */
  pass: PassView | null;
  onSale: boolean;
  /** Нэвтрэхээсээ өмнө сонгосон багц, эсвэл төлбөрийн хуудаснаас буцаж ирсэн */
  erh: PlanId | "paid" | null;
}) {
  const [threads, setThreads] = useState(startThreads);
  const [turns, setTurns] = useState(startTurns);
  const [thread, setThread] = useState(startThread);
  const [text, setText] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  // Хадгалсан яриа нээсэн бол эхлүүлэхдээ зөвшөөрсөн
  const [ok, setOk] = useState(startTurns.length > 0);
  const [askOk, setAskOk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const router = useRouter();
  const [pass, setPass] = useState(startPass);
  const hasPack = !!pass?.open.length;
  const [plan, setPlan] = useState<PlanId>(erh && erh !== "paid" ? erh : "month");
  const [more, setMore] = useState(false);
  const [paying, setPaying] = useState<"wait" | "done" | "late" | null>(null);
  const shop = useRef<HTMLDialogElement>(null);
  const last = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const busy = asked !== null;
  const empty = turns.length === 0 && !busy;

  useEffect(() => {
    let stored = false;
    try {
      stored = localStorage.getItem(OK_KEY) === "1";
    } catch {
      // Хөтөч хадгалахыг хориглосон: дараагийн удаа дахин асууна
    }
    if (stored) setOk(true);
    else if (!startTurns.length) setAskOk(true);
  }, [startTurns.length]);

  // Хадгалсан яриа сүүлийн мессежээсээ нээгдэнэ; шинэ мессеж, хариуны эх дэлгэцийн дээд талд гарна
  useEffect(() => {
    if (startTurns.length) window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  }, [startTurns.length]);
  useEffect(() => {
    if (busy) last.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [busy]);

  // Бичих хэсэг текстээ дагаж өндөрсөнө
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [text]);

  // Нэвтэрч ирсэн бол сонгосон багцаа үргэлжлүүлнэ
  useEffect(() => {
    if (!erh || erh === "paid") return;
    window.history.replaceState(null, "", "/chat");
    if (onSale) shop.current?.showModal();
  }, [erh, onSale]);

  // Төлөөд буцаж ирсэн: Wire төлбөрийг баталтал хүлээнэ
  useEffect(() => {
    if (erh !== "paid" || !startPass) return;
    const done = () => {
      setPaying("done");
      window.history.replaceState(null, "", "/chat");
    };
    if (!startPass.pending) {
      if (startPass.open.length || startPass.next) done();
      return;
    }
    setPaying("wait");
    let tries = 0;
    let t: ReturnType<typeof setTimeout>;
    let gone = false;
    const check = async () => {
      const v = await fetch("/api/chat/erh", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<PassView>) : null))
        .catch(() => null);
      if (gone) return;
      const ids = (x: PassView) => JSON.stringify([x.open.map((a) => a.orderNo), x.next]);
      if (v && (v.open.length || v.next) && ids(v) !== ids(startPass)) {
        setPass(v);
        done();
        // Бусад хуудасны «Багц авах» товч алга болно
        router.refresh();
      } else if (++tries >= PAY_TRIES) setPaying("late");
      else t = setTimeout(() => void check(), PAY_EVERY_MS);
    };
    void check();
    return () => {
      gone = true;
      clearTimeout(t);
    };
  }, [erh, startPass, router]);

  function pick(p?: PlanId) {
    if (p) setPlan(p);
    drawer.current?.close();
    shop.current?.showModal();
  }

  async function submit(words = text) {
    const q = words.trim();
    if (busy || !q) return;
    if (!ok) {
      setText(words);
      setError("Эхлээд доорх нөхцөлийг зөвшөөрч тэмдэглээрэй.");
      return;
    }
    try {
      localStorage.setItem(OK_KEY, "1");
    } catch {
      // Хадгалж чадаагүй ч чатлахад саадгүй
    }
    setAskOk(false);
    setAsked(q);
    setText("");
    setError(null);
    setMore(false);
    setPaying(null);
    try {
      const history = signedIn ? [] : turns.slice(-HISTORY).map((t) => ({ question: t.question, answer: answerText(t.answer) }));
      const r = await send<{ turn: ChatTurn; left: number | null; paid: boolean; thread: string | null }>("/api/chat", "POST", { text: q, consent: true, thread, history });
      setTurns((x) => [...x, r.turn]);
      if (r.left !== null) {
        const n = r.left;
        if (r.paid) {
          // Сервер асуулт үлдсэн эхний багцаас тооцдог
          setPass((x) => {
            const used = x?.open.find((a) => a.left > 0);
            return x && { ...x, open: x.open.map((a) => (a === used ? { ...a, left: n } : a)) };
          });
        }
        setLeft(r.paid ? null : n);
      }
      const id = r.thread;
      if (id) {
        setThreads((x) => [x.find((t) => t.id === id) ?? { id, title: r.turn.question }, ...x.filter((t) => t.id !== id)]);
        if (id !== thread) {
          setThread(id);
          window.history.replaceState(null, "", `/chat?yaria=${id}`);
        }
      } else if (signedIn) setError("Уучлаарай, энэ хариу бүртгэлд тань хадгалагдсангүй. Хэрэгтэй бол хуулж аваарай.");
    } catch (e) {
      setText((now) => now || q);
      setError(e instanceof Error ? e.message : FAILED);
      setMore(e instanceof SendError && (e.reason === "person" || e.reason === "full"));
    } finally {
      setAsked(null);
    }
  }

  const side = (
    <Threads
      signedIn={signedIn}
      canLogin={canLogin}
      threads={threads}
      current={thread}
      onRemoved={(id) => (id === thread ? location.assign("/chat") : setThreads((x) => x.filter((t) => t.id !== id)))}
      foot={<PassCard pass={pass} onSale={onSale} free={FREE_DAILY} onPick={pick} />}
    />
  );

  return (
    <div className="lg:grid lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="sticky top-[65px] hidden h-[calc(100dvh-65px)] border-r border-line bg-surface lg:block" aria-label="Ярианууд">
        {side}
      </aside>
      <dialog
        ref={drawer}
        className="m-0 h-dvh max-h-none w-[300px] max-w-[85vw] bg-surface p-0 text-text backdrop:bg-ink/50"
        aria-label="Ярианууд"
        onClick={(e) => e.target === drawer.current && drawer.current.close()}
      >
        <div className="flex h-full flex-col">
          <button type="button" className="link min-h-[48px] self-end px-4 text-[15px]" onClick={() => drawer.current?.close()}>
            Хаах
          </button>
          <div className="min-h-0 flex-1">{side}</div>
        </div>
      </dialog>
      <PassDialog box={shop} plan={plan} onPlan={setPlan} pass={pass} signedIn={signedIn} drafting={!!offers.write_contract} onPaid={() => location.assign("/chat?erh=tulsun")} />

      <div className="flex min-h-[calc(100dvh-65px)] flex-col">
        <div className="flex items-center justify-between gap-3 px-4 pt-3 lg:hidden">
          <button type="button" className="inline-flex min-h-[44px] items-center rounded-lg border border-line bg-surface px-3 text-[15px] font-semibold text-ink" onClick={() => drawer.current?.showModal()}>
            {signedIn ? "Өмнөх яриа" : "Яриа хадгалах"}
          </button>
          <div className="flex gap-2">
            {(onSale || hasPack) && (
              <button type="button" className="inline-flex min-h-[44px] items-center rounded-lg border border-line bg-surface px-3 text-[15px] font-semibold text-ink" onClick={() => (hasPack ? drawer.current?.showModal() : pick())}>
                {hasPack ? "Миний багц" : "Багц авах"}
              </button>
            )}
            {!empty && <NewChat short />}
          </div>
        </div>

        <div className={`mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:px-6 ${empty ? "justify-center" : ""}`}>
          {empty ? (
            <div>
              <h1 className="text-balance text-center text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Танд юугаар туслах вэ?</h1>
              <p className="mt-3 text-center text-[16px] leading-relaxed">Би зөвхөн хуулийн асуултад хариулна. Танд юу тохиолдсоныг бичээрэй.</p>
              {open && (
                <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                  {SAMPLES.map((s) => (
                    <li key={s} className="max-sm:[&:nth-child(4)]:hidden">
                      <button type="button" className="h-full min-h-[48px] w-full rounded-xl border border-line bg-surface px-4 py-3 text-left text-[15px] leading-snug text-ink transition-colors hover:border-ink" onClick={() => void submit(s)}>
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {about}
            </div>
          ) : (
            <>
              <h1 className="sr-only">AI чат</h1>
              <div className="space-y-10" aria-live="polite">
                {turns.map((t, i) => (
                  <div key={i} className={!busy && i >= startTurns.length && i === turns.length - 1 ? ROOM : undefined}>
                    <Answer t={t} offers={offers} fresh={i >= startTurns.length} />
                  </div>
                ))}
                {busy && (
                  <div ref={last} className={`${ROOM} scroll-mt-20 space-y-5`}>
                    <Said text={asked} />
                    <Waiting />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="sticky bottom-0 bg-surface pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
          <div className="mx-auto w-full max-w-3xl space-y-2 px-4 sm:px-6">
            {paying && (
              <p className="rounded-lg border border-line bg-surface px-3 py-2 text-[15px] text-ink" role="status">
                {paying === "wait" && "Төлбөрийг тань шалгаж байна. Хэдэн секунд хүлээгээрэй."}
                {paying === "done" && "Төлбөр орлоо, багц тань бүртгэлд тань нэмэгдсэн. Асуултаа бичээрэй, эсвэл гэрээ, гомдлын бичгээ эхлүүлээрэй."}
                {paying === "late" && "Төлбөр хараахан баталгаажаагүй байна. Төлсөн бол багц тань хэдэн минутын дараа өөрөө нэмэгдэнэ, дахин төлөх шаардлагагүй."}
              </p>
            )}
            {error && (
              <p className="rounded-lg border border-tertiary/40 bg-surface px-3 py-2 text-[15px] text-ink" role="alert">
                {error}
              </p>
            )}
            {more && onSale && (
              <button type="button" className="btn-dark w-full sm:w-auto" onClick={() => pick()}>
                Эрх авах
              </button>
            )}
            {open ? (
              <form
                className="space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void submit();
                }}
              >
                {askOk && (
                  <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--ink-rgb))]"
                      checked={ok}
                      onChange={(e) => {
                        setOk(e.target.checked);
                        setError(null);
                      }}
                    />
                    <span>
                      AI хариулж байгааг, хуулийн зөвлөгөө биш гэдгийг ойлгосон.{" "}
                      <Link href="/terms#chat" className="link" target="_blank" rel="noopener noreferrer">
                        Нөхцөл
                      </Link>
                      ,{" "}
                      <Link href="/privacy#chat" className="link" target="_blank" rel="noopener noreferrer">
                        нууцлалын бодлогыг
                      </Link>{" "}
                      зөвшөөрч байна.
                    </span>
                  </label>
                )}
                <div className="flex items-end gap-2 rounded-3xl border border-line bg-surface py-1.5 pl-4 pr-1.5 transition-colors focus-within:border-ink">
                  <label htmlFor="asuult" className="sr-only">
                    Мессеж
                  </label>
                  <textarea
                    ref={input}
                    id="asuult"
                    rows={1}
                    className="max-h-[200px] min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[16px] leading-6 text-ink placeholder:text-muted focus:outline-none"
                    placeholder="Хуулийн асуултаа бичих"
                    value={text}
                    maxLength={QUESTION_MAX}
                    aria-describedby="asuult-hint"
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      // Утасны гар дээр Enter шинэ мөр хэвээр
                      if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || !matchMedia("(pointer: fine)").matches) return;
                      e.preventDefault();
                      void submit();
                    }}
                  />
                  <button type="submit" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50" aria-label="Илгээх" disabled={busy || !text.trim()}>
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" />
                    </svg>
                  </button>
                </div>
                <p id="asuult-hint" className="text-center text-[13px] leading-snug text-muted">
                  AI алдаж болно. Регистр, дансны дугаар бичих шаардлагагүй.
                  {left !== null && (left > 0 ? ` Өнөөдөр хуулийн ${left} үнэгүй асуулт үлдсэн.` : " Өнөөдрийн үнэгүй асуулт тань дууслаа.")}
                  {left === null && hasPack && ` Багцад тань хуулийн ${pass!.open.reduce((n, a) => n + a.left, 0)} асуулт үлдсэн.`}
                </p>
              </form>
            ) : (
              <p className="card p-4 text-[15px] text-ink" role="status">
                Уучлаарай, AI чат түр ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
