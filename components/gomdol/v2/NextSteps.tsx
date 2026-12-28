"use client";

import { useEffect, useState } from "react";
import { addDays, dots, type GuideStep } from "@/lib/gomdol/v2/guide";

const key = (token: string) => `ochir-gomdol-given:${token}`;

/** Шаардлагаа өгсөн өдрөө бичвэл хариу хүлээх сүүлийн өдрийг хэлнэ. Огноо зөвхөн энэ төхөөрөмжид */
function ReplyBy({ token, days }: { token: string; days: number }) {
  const [given, setGiven] = useState("");
  useEffect(() => {
    try {
      setGiven(localStorage.getItem(key(token)) ?? "");
    } catch {
      /* хувийн горим г.м. */
    }
  }, [token]);
  const until = addDays(given, days);
  return (
    <div className="mt-2 rounded-lg border border-line bg-bg p-3">
      <label className="block text-[14px] font-semibold text-ink">
        Шаардлагаа хэзээ өгсөн бэ?
        <input
          type="date"
          className="field mt-1 max-w-[220px] font-normal"
          value={given}
          onChange={(e) => {
            setGiven(e.target.value);
            try {
              localStorage.setItem(key(token), e.target.value);
            } catch {
              /* хувийн горим г.м. */
            }
          }}
        />
      </label>
      <p className="mt-2 text-[15px] text-ink" role="status">
        {until ? (
          <>
            Хариу хүлээх сүүлийн өдөр: <b>{dots(until)}</b>
          </>
        ) : (
          <span className="text-[13px] text-muted">Огноо зөвхөн энэ төхөөрөмжид хадгалагдана.</span>
        )}
      </p>
    </div>
  );
}

/** «Одоо юу хийх вэ?» — бичгийн доор; хэвлэгдэхгүй */
export function NextSteps({ steps, reply }: { steps: GuideStep[]; reply?: { token: string; days: number; at: number } }) {
  return (
    <section className="card no-print p-5 sm:p-6" aria-labelledby="next-h">
      <h2 id="next-h" className="text-lg font-bold">
        Одоо юу хийх вэ?
      </h2>
      <ol className="mt-4 space-y-5">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-bold text-surface">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1 space-y-1.5 text-[15px] leading-relaxed">
              <h3 className="text-[16px] font-bold leading-snug text-ink">{s.title}</h3>
              {s.text.map((t) => (
                <p key={t}>{t}</p>
              ))}
              {s.items && (
                <ul className="space-y-1.5">
                  {s.items.map((x) => (
                    <li key={x} className="flex gap-2.5">
                      <span aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 rounded border border-ink" />
                      <span className="min-w-0">{x}</span>
                    </li>
                  ))}
                </ul>
              )}
              {reply?.at === i && <ReplyBy token={reply.token} days={reply.days} />}
              {s.link && (
                <p>
                  <a href={s.link.url} target="_blank" rel="noopener noreferrer" className="link">
                    {s.link.label}
                  </a>
                </p>
              )}
              {s.law && (
                <p className="text-[13px] text-muted">
                  <a href={s.law.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                    {s.law.label}
                  </a>
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
