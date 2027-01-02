import { lawHeading } from "@/lib/geree/mn";
import type { TranscriptPage, VerifiedLawRef } from "@/lib/geree/types";
import { CopyButton } from "../CopyButton";

/** Гэрээ шалгасан тайлангийн нийтлэг хэсгүүд: шинэ, хуучин хэлбэрт адил */

/** Шалгаж чадахгүй зүйлс: тайлан бүрт */
export const ALWAYS_NOT_CHECKED = ["Нөгөө талын найдвартай байдал, өмнөх түүх", "Бичиг баримт (гэрчилгээ, тамга, гарын үсэг) жинхэнэ эсэх", "Гэрээнээс гадуур амаар тохирсон зүйлс"];

/** Хуулийн албан ёсны текст, сангаас (legalinfo.mn) */
export function LawBlock({ law }: { law: VerifiedLawRef }) {
  return (
    <div className="doc-law">
      <p className="font-bold">{lawHeading(law)}</p>
      {law.paragraphs.map((p, i) => (
        <p key={i}>
          {p.num && <b>{p.num}. </b>}
          {p.text}
        </p>
      ))}
      <a href={law.sourceUrl} target="_blank" rel="noopener noreferrer" className="doc-link no-print">
        legalinfo.mn дээр харах
      </a>
    </div>
  );
}

export function Suggested({ text, label = "Санал болгох найруулга:" }: { text: string; label?: string }) {
  return (
    <div className="doc-suggest">
      <p className="doc-label">{label}</p>
      <p className="doc-clause">{text}</p>
      <CopyButton text={text} className="no-print mt-2 font-sans" />
    </div>
  );
}

/** Зургаас уншсан гэрээний бүтэн текст: хүн өөрөө зурагтайгаа тулгана */
export function Transcript({ pages }: { pages: TranscriptPage[] | null }) {
  if (!pages?.length) return null;
  return (
    <details className="card no-print group p-5 sm:p-6">
      <summary className="cursor-pointer list-none text-lg font-bold text-ink">
        Бидний уншсан текст <span className="text-[13px] font-normal text-muted">({pages.length} хуудас) — зурагтайгаа тулгаж шалгаарай</span>
      </summary>
      <div className="mt-4 space-y-5">
        {pages.map((p) => (
          <div key={p.page}>
            <p className="text-[13px] font-semibold text-muted">х.{p.page}</p>
            <pre className="mt-1 whitespace-pre-wrap break-words font-serif text-[14px] leading-relaxed text-ink">{p.text}</pre>
          </div>
        ))}
      </div>
    </details>
  );
}
