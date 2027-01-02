import Link from "next/link";
import type { VerifiedLawRef } from "@/lib/geree/types";
import { parseCite } from "@/lib/laws/cite";
import { hrefOfArticleId } from "@/lib/laws/open";

/** Нэг хуулийн заалт, legalinfo.mn дээрх албан бичвэрээрээ. `cite` — эшилсэн хэлбэр («IHSH-62.2»): толгой өгүүлбэр биш яг тэр заалтаар нэрлэнэ */
export function Law({ law, cite }: { law: VerifiedLawRef; cite?: string }) {
  return (
    <details className="mt-1 text-[14px]">
      <summary className="link cursor-pointer">
        {law.lawTitle}, {(cite ? parseCite(cite).paragraph : law.paragraphs[0]?.num) || law.articleNumber}
      </summary>
      <div className="mt-2 space-y-1 border-l-2 border-line pl-3">
        {law.paragraphs.map((p) => (
          <p key={p.num}>
            {p.num}. {p.text}
          </p>
        ))}
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href={hrefOfArticleId(law.articleId)} className="link">
            Зүйлийг бүтнээр нь унших
          </Link>
          <a href={law.sourceUrl} target="_blank" rel="noopener noreferrer" className="link">
            legalinfo.mn дээр үзэх
          </a>
        </p>
      </div>
    </details>
  );
}
