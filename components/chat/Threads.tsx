"use client";

import { useState, type ReactNode } from "react";
import { GoogleLogin } from "@/components/account/GoogleLogin";
import { send } from "@/components/minii/api";

export interface Thread {
  id: string;
  title: string;
}

const Plus = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M10 4v12M4 10h12" />
  </svg>
);
/** Бүтнээр ачаалж, шинэ эсвэл хадгалсан яриаг серверээс авна */
export const NewChat = ({ className = "", short = false }: { className?: string; /** Нарийн дэлгэцэнд зөвхөн тэмдэг */ short?: boolean }) => (
  <a href="/chat" className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[15px] font-semibold text-ink transition-colors hover:border-ink ${className}`}>
    <Plus />
    <span className={short ? "max-sm:sr-only" : undefined}>Шинэ чат</span>
  </a>
);

/** Хажуугийн самбар: нэвтэрсэн хүний яриа, эсвэл нэвтрэх санал */
export function Threads({ signedIn, canLogin, threads, current, onRemoved, foot }: { signedIn: boolean; canLogin: boolean; threads: Thread[]; current: string | null; onRemoved: (id: string) => void; /** Доод талд үргэлж харагдах хэсэг */ foot: ReactNode }) {
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove(id: string) {
    setBusy(true);
    setError(null);
    try {
      await send("/api/chat", "DELETE", { thread: id });
      setAsking(null);
      onRemoved(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Уучлаарай, болсонгүй. Дахин оролдоно уу.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        <NewChat className="shrink-0" />
        {error && (
          <p className="text-[14px] text-ink" role="alert">
            {error}
          </p>
        )}
        {signedIn ? (
          <nav aria-label="Өмнөх яриа">
            <h2 className="px-2 text-[13px] font-semibold text-muted">Өмнөх яриа</h2>
            {threads.length ? (
              <ul className="mt-1 space-y-0.5">
                {threads.map((t) => (
                  <li key={t.id} className={`rounded-lg ${t.id === current ? "bg-bg" : "hover:bg-bg"}`}>
                    <div className="flex items-center">
                      <a href={`/chat?yaria=${t.id}`} aria-current={t.id === current ? "page" : undefined} title={t.title} className="flex min-h-[44px] min-w-0 flex-1 items-center px-2 text-[15px] text-ink">
                        <span className="truncate">{t.title}</span>
                      </a>
                      <button type="button" className="grid h-11 w-11 shrink-0 place-items-center text-muted transition-colors hover:text-ink" aria-label={`${t.title}: устгах`} onClick={() => setAsking(asking === t.id ? null : t.id)}>
                        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 5.5h14M8 5.5V3.5h4v2M5 5.5l.8 11h8.4l.8-11M8.5 9v4.5M11.5 9v4.5" />
                        </svg>
                      </button>
                    </div>
                    {asking === t.id && (
                      <p className="flex flex-wrap items-center gap-x-4 px-2 text-[14px] text-ink">
                        Бүрмөсөн устгах уу?
                        <button type="button" className="link min-h-[44px]" disabled={busy} onClick={() => void remove(t.id)}>
                          Тийм
                        </button>
                        <button type="button" className="link min-h-[44px]" disabled={busy} onClick={() => setAsking(null)}>
                          Болих
                        </button>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 px-2 text-[14px] leading-relaxed">Таны яриа энд хадгалагдана.</p>
            )}
          </nav>
        ) : (
          <div className="space-y-3 text-[14px] leading-relaxed">
            <p>
              Нэвтрээгүй тул яриа хадгалагдахгүй, хуудсаа хаахад арилна.
              {canLogin && " Нэвтэрвэл яриа тань үлдэж, өөр төхөөрөмжөөс ч нээгдэнэ."}
            </p>
            {canLogin && <GoogleLogin to="/chat" />}
          </div>
        )}
      </div>
      {foot}
    </div>
  );
}
