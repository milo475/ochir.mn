"use client";

import { PRINT_A4_CSS, PrintStyle } from "@/components/PrintStyle";
import { useEffect, useMemo, useState } from "react";
import { CopyButton } from "@/components/geree/CopyButton";
import { PdfButtons } from "@/components/PdfButtons";
import { lawHeading } from "@/lib/geree/mn";
import type { VerifiedLawRef } from "@/lib/geree/types";
import { letterModel, renderLetter, type Sender } from "@/lib/gomdol/letter";
import type { ComplaintResult } from "@/lib/gomdol/types";
import { letterPdf } from "@/lib/pdf/document";
import { LetterDocument } from "./LetterDocument";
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
  const [sender, setSender] = useState<Sender>({ name: "", address: "", phone: "", email: "" });
  useEffect(() => setSender(loadSender()), []);
  const update = (k: keyof Sender, v: string) =>
    setSender((s) => {
      const next = { ...s, [k]: v };
      saveSender(next);
      return next;
    });
  const text = useMemo(() => renderLetter(result, sender, new Date(date)), [result, sender, date]);
  const model = useMemo(() => letterModel(result, sender, new Date(date)), [result, sender, date]);
  // PDF файл одоохондоо зөвхөн шаардлагад
  const pdf = useMemo(() => (model.title === "ШААРДЛАГА" ? letterPdf(model) : null), [model]);

  return (
    <div className="space-y-6">
      <section className="card no-print p-5" aria-labelledby="sender-h">
        <h2 id="sender-h" className="text-base font-bold">
          Таны мэдээлэл
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Зөвхөн энэ төхөөрөмжид хадгалагдана, бидэн рүү илгээгдэхгүй. Төрийн байгууллагад гаргах гомдолд овог, нэр, оршин суугаа буюу
          шуудангийн хаяг, гарын үсэг заавал байна — дутуу бол буцаана (Өргөдөл, гомдлыг шийдвэрлэх тухай хууль 10.1, 14.2).
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input className="field" placeholder="Овог, нэр (ж: Б.Батболд)" value={sender.name} onChange={(e) => update("name", e.target.value)} autoComplete="name" maxLength={100} aria-label="Овог, нэр" />
          <input
            className="field"
            placeholder="Оршин суугаа хаяг"
            value={sender.address}
            onChange={(e) => update("address", e.target.value)}
            autoComplete="street-address"
            maxLength={200}
            aria-label="Оршин суугаа хаяг"
          />
          <input className="field" placeholder="Утас" value={sender.phone} onChange={(e) => update("phone", e.target.value)} autoComplete="tel" inputMode="tel" maxLength={40} aria-label="Утас" />
          <input
            className="field"
            placeholder="И-мэйл (заавал биш)"
            value={sender.email}
            onChange={(e) => update("email", e.target.value)}
            autoComplete="email"
            inputMode="email"
            maxLength={120}
            aria-label="И-мэйл"
          />
        </div>
      </section>

      <div>
        {pdf && (
          <div className="mb-4">
            <PdfButtons doc={pdf} />
          </div>
        )}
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
        {/* Хэвлэхэд A4, захын зай зүүн 30, баруун 15, дээд, доод 20 мм — зөвхөн энэ хуудсанд */}
        <PrintStyle css={PRINT_A4_CSS} />
        <LetterDocument m={model} id="gomdol-letter" />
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
