"use client";

import { useEffect, useMemo, useState } from "react";
import { PRINT_A4_CSS, PrintStyle } from "@/components/PrintStyle";
import { LetterDocument } from "@/components/gomdol/LetterDocument";
import type { CheckContext } from "@/lib/geree/context";
import { proposalModel, renderProposal } from "@/lib/geree/proposal";
import type { TranscriptPage, VerifiedReport } from "@/lib/geree/types";
import { EMPTY_ME, type Me } from "@/lib/gomdol/v2/docs";
import { loadMe, saveMe } from "@/lib/gomdol/v2/local";
import { letterPdf } from "@/lib/pdf/document";
import { PROPOSAL_GUIDE } from "@/lib/gomdol/v2/guide";
import { NextSteps } from "../gomdol/v2/NextSteps";
import { PdfButtons } from "../PdfButtons";
import { CopyButton } from "./CopyButton";

const FIELDS: { k: keyof Me; label: string; auto: string; wide?: boolean }[] = [
  { k: "surname", label: "Ургийн овог", auto: "family-name" },
  { k: "parentName", label: "Эцэг (эх)-ийн нэр", auto: "additional-name" },
  { k: "givenName", label: "Нэр", auto: "given-name" },
  { k: "phone", label: "Утас", auto: "tel" },
  { k: "address", label: "Хаяг", auto: "street-address", wide: true },
];

/**
 * «Гэрээнд нэмэлт, өөрчлөлт оруулах санал» — нөгөө талд өгөх албан бичиг. Нэр, хаяг зөвхөн энэ төхөөрөмжид
 * (гомдлын бичигтэй нэг хадгалалт), серверт илгээхгүй.
 */
export function ProposalPanel({ report, transcript, context, date }: { report: VerifiedReport; transcript: TranscriptPage[] | null; context: CheckContext | null; date: string }) {
  const [me, setMe] = useState<Me>(EMPTY_ME);
  useEffect(() => setMe(loadMe()), []);
  const m = useMemo(() => proposalModel(report, transcript, context, me, new Date(date)), [report, transcript, context, me, date]);
  const doc = useMemo(() => m && letterPdf(m), [m]);
  if (!m || !doc) return null;
  const update = (k: keyof Me, v: string) =>
    setMe((x) => {
      const n = { ...x, [k]: v };
      saveMe(n);
      return n;
    });
  return (
    <div className="space-y-5">
      <section className="card no-print space-y-3 p-5">
        <p className="text-[14px] leading-relaxed text-muted">
          Тайланд санал болгосон текстээс бэлдсэн. Нөгөө талд өгөхөөсөө өмнө уншиж, өөрт тохируулна уу. Таны нэр, хаяг зөвхөн энэ төхөөрөмжид хадгалагдана.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <label key={f.k} className={`block ${f.wide ? "sm:col-span-2" : ""}`}>
              <span className="text-[14px] font-semibold">{f.label}</span>
              <input className="field mt-1" value={me[f.k]} maxLength={f.k === "address" ? 300 : 100} autoComplete={f.auto} onChange={(e) => update(f.k, e.target.value)} />
            </label>
          ))}
        </div>
      </section>
      <PdfButtons doc={doc} />
      <div className="no-print flex flex-wrap gap-3">
        <CopyButton text={renderProposal(m)} label="Хуулах" />
        <button type="button" className="btn-ghost min-h-[36px] text-sm" onClick={() => window.print()}>
          Хэвлэх / PDF
        </button>
      </div>
      <LetterDocument m={m} />
      <NextSteps steps={PROPOSAL_GUIDE} />
      <PrintStyle css={PRINT_A4_CSS} />
    </div>
  );
}
