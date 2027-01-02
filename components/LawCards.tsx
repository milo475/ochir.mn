import { lawHeading } from "@/lib/geree/mn";
import type { VerifiedLawRef } from "@/lib/geree/types";
import { hrefOfArticleId } from "@/lib/laws/open";

/** Тулгагдсан хуулийн заалтууд, албан текстээрээ */
export function LawCards({ law }: { law: VerifiedLawRef[] }) {
  return law.map((l) => (
    <div key={`${l.articleId}-${l.paragraphs[0]?.num}`} className="rounded-xl border border-line bg-bg p-4 text-[15px] leading-relaxed">
      <p className="font-bold text-ink">{lawHeading(l)}</p>
      {l.paragraphs.map((p, i) => (
        <p key={i} className="mt-1">
          {p.num && <b>{p.num}. </b>}
          {p.text}
        </p>
      ))}
      <p className="mt-1 flex flex-wrap gap-x-4 text-[14px]">
        <a href={hrefOfArticleId(l.articleId)} target="_blank" rel="noopener" className="link inline-block py-1">
          Зүйлийг бүтнээр нь унших
        </a>
        <a href={l.sourceUrl} target="_blank" rel="noopener noreferrer" className="link inline-block py-1">
          legalinfo.mn дээр харах
        </a>
      </p>
    </div>
  ));
}
