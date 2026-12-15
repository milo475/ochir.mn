"use client";

import { useEffect, useMemo, useState } from "react";
import { CopyButton } from "@/components/geree/CopyButton";
import { lawHeading } from "@/lib/geree/mn";
import type { VerifiedLawRef } from "@/lib/geree/types";
import { renderLetter, type Sender } from "@/lib/gomdol/letter";
import type { ComplaintResult } from "@/lib/gomdol/types";
import { loadSender, saveSender } from "./storage";

function LawText({ law }: { law: VerifiedLawRef }) {
  return (
    <div className="mt-2 rounded-lg border border-line bg-bg p-3 text-[14px] leading-relaxed">
      <p className="font-semibold text-ink">{lawHeading(law)}</p>
      {law.paragraphs.map((p) => (
        <p key={p.num || p.text.slice(0, 20)} className="mt-1.5">
          {p.num ? <span className="font-semibold">{p.num}. </span> : null}
          {p.text}
        </p>
      ))}
      <a href={law.sourceUrl} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-block text-[13px]">
        legalinfo.mn-д харах
      </a>
    </div>
  );
}

/** Бэлэн гомдол: нэр, утсыг зөвхөн энэ төхөөрөмж дээр бөглөж, хуулах, хэвлэх */
export function LetterView({ result, date }: { result: ComplaintResult; date: string }) {
  const [sender, setSender] = useState<Sender>({ name: "", phone: "", contact: "" });
  useEffect(() => setSender(loadSender()), []);
  const update = (k: keyof Sender, v: string) =>
    setSender((s) => {
      const next = { ...s, [k]: v };
      saveSender(next);
      return next;
    });
  const text = useMemo(() => renderLetter(result, sender, new Date(date)), [result, sender, date]);

  return (
    <div className="space-y-6">
      <section className="card no-print p-5" aria-labelledby="sender-h">
        <h2 id="sender-h" className="text-base font-bold">
          Таны мэдээлэл
        </h2>
        <p className="mt-1 text-[13px] text-muted">Зөвхөн энэ төхөөрөмжид хадгалагдана, бидэн рүү илгээгдэхгүй.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <input className="field" placeholder="Овог нэр" value={sender.name} onChange={(e) => update("name", e.target.value)} autoComplete="name" maxLength={100} />
          <input className="field" placeholder="Утас" value={sender.phone} onChange={(e) => update("phone", e.target.value)} autoComplete="tel" inputMode="tel" maxLength={40} />
          <input
            className="field"
            placeholder="Хаяг эсвэл и-мэйл (заавал биш)"
            value={sender.contact}
            onChange={(e) => update("contact", e.target.value)}
            maxLength={200}
          />
        </div>
      </section>

      <div>
        <div className="no-print mb-3 flex flex-wrap items-center gap-2">
          <CopyButton text={text} label="Гомдлыг хуулах" />
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-ink"
          >
            Хэвлэх / PDF
          </button>
        </div>
        <article
          id="gomdol-letter"
          aria-label="Гомдлын текст"
          className="card whitespace-pre-wrap break-words p-5 text-[15px] leading-relaxed text-ink sm:p-8 print:border-0 print:p-0 print:text-[12pt]"
        >
          {text}
        </article>
      </div>

      {result.missingInfo.length > 0 && (
        <section className="card no-print border-accent/50 p-5" aria-labelledby="missing-h">
          <h2 id="missing-h" className="text-base font-bold">
            Илгээхээсээ өмнө нөхөх
          </h2>
          <p className="mt-1 text-[14px] text-muted">«[ ]» хаалтанд байгаа газрыг өөрөө бичнэ үү.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px]">
            {result.missingInfo.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </section>
      )}

      {result.legal.length > 0 && (
        <section className="no-print" aria-labelledby="legal-h">
          <h2 id="legal-h" className="text-lg font-bold">
            Хуулийн үндэслэл
          </h2>
          <p className="mt-1 text-[14px] text-muted">Гомдолд иш татсан заалтын албан ёсны текст (legalinfo.mn).</p>
          <ul className="mt-3 space-y-4">
            {result.legal.map((l) => (
              <li key={`${l.law.articleId}-${l.paragraph}`} className="text-[15px] leading-relaxed">
                <p>{l.claim}</p>
                <LawText law={l.law} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {result.escalation.length > 0 && (
        <section className="no-print" aria-labelledby="esc-h">
          <h2 id="esc-h" className="text-lg font-bold">
            Хариу ирэхгүй бол
          </h2>
          <p className="mt-1 text-[14px] text-muted">Хуульд нэрлэгдсэн, хандаж болох байгууллага.</p>
          <ul className="mt-3 space-y-4">
            {result.escalation.map((e) => (
              <li key={e.body} className="text-[15px] leading-relaxed">
                <p className="font-semibold text-ink">{e.body}</p>
                {e.note && <p>{e.note}</p>}
                <LawText law={e.law} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="no-print text-[13px] leading-relaxed text-muted">
        AI-ийн бичсэн загвар — хуулийн зөвлөгөө биш. Илгээхээсээ өмнө баримт, дүн, огноог өөрөө шалгаарай. Хуулийн ишлэлийг програм legalinfo.mn-ийн
        тексттэй тулгадаг ч хэрэглээг нь хуульчаас асууж болно.
      </p>
    </div>
  );
}
