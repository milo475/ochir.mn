import { sentences } from "@/lib/gomdol/verify";
import type { LegalPoint } from "@/lib/gomdol/types";
import { containsAtWordBoundary, normalizeForMatch } from "@/lib/geree/verify";

const MAX_FULL_QUOTE = 700;

/**
 * AI ишлэлийг өгүүлбэрийн дундаас таслах нь бий («талууд гэрээний гүйцэтгэлийг биет байдлаар нь»). Албан бичигт
 * тухайн хэсгийн албан текстээс (AI-ийн үг биш) ишлэлийг багтаасан бүтэн өгүүлбэрээр нь гаргана.
 */
export function fullQuote(l: Pick<LegalPoint, "quote" | "law">): string {
  const needle = normalizeForMatch(l.quote.replace(/…$/, ""));
  for (const p of l.law.paragraphs) {
    const ss = sentences(p.text.replace(/\s+/g, " ").trim());
    for (let n = 1; n <= ss.length; n += 1) {
      for (let i = 0; i + n <= ss.length; i += 1) {
        const run = ss.slice(i, i + n).join(" ");
        if (!containsAtWordBoundary(normalizeForMatch(run), needle)) continue;
        return run.length <= MAX_FULL_QUOTE ? run.replace(/[\s.;:,]+$/, "") : l.quote;
      }
    }
  }
  return l.quote;
}
