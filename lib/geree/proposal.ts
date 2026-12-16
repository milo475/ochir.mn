import type { CheckContext } from "@/lib/geree/context";
import { ordinalSuffix } from "@/lib/geree/mn";
import type { TranscriptPage, VerifiedReport } from "@/lib/geree/types";
import { containsAtWordBoundary, normalizeForMatch, segmentTranscript } from "@/lib/geree/verify";
import { PLACEHOLDER, dateDots, renderLetterModel, type LetterModel } from "@/lib/gomdol/letter";
import { clauseOf } from "@/lib/gomdol/v2/contract";
import { shortName, type Me } from "@/lib/gomdol/v2/docs";

/**
 * «Гэрээнд нэмэлт, өөрчлөлт оруулах санал» (хаалга 1, 2026-12-16) — гэрээ шалгасан тайлангаас КОД бүтээнэ
 * (нэмэлт AI дуудлагагүй): нягтлалтаар үлдсэн эрсдэлтэй заалт бүрийн санал болгосон текст (suggestedText) ба дутуу
 * зүйлийн санал. Ишлэл тайлангийнх (гэрээний уншилттай тулгагдсан), хүлээн авагч — хүний бичсэн нөгөө тал.
 */

const nb = (t: string) => t.replace(/(\d) (?=\d{3}(?!\d))/g, "$1 ");
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const trimEnd = (s: string) => s.trim().replace(/\s+/g, " ");

function where(transcript: TranscriptPage[] | null, segmentId: string, quote: string, page: number): string {
  const segs = transcript ? segmentTranscript(transcript) : [];
  const nq = normalizeForMatch(quote);
  const hit = (t: string) => containsAtWordBoundary(normalizeForMatch(t), nq);
  const seg = segs.find((x) => x.id === segmentId && hit(x.text)) ?? segs.find((x) => hit(x.text));
  const clause = seg ? clauseOf(seg.text, quote) : "";
  return clause ? `${clause} дахь заалтын` : `${page} ${ordinalSuffix(String(page))} хуудасны`;
}

export function proposalModel(report: VerifiedReport, transcript: TranscriptPage[] | null, context: CheckContext | null, me: Me, date: Date): LetterModel | null {
  const items: string[] = [];
  for (const f of report.findings) {
    const q = f.quotes[0];
    const text = f.suggestedText?.trim();
    if (!q || !text) continue;
    items.push(`Гэрээний ${where(transcript, q.segmentId, q.text, q.page)} «${clip(trimEnd(q.text), 300)}» гэснийг «${clip(trimEnd(text), 600)}» гэж өөрчлөх.`);
  }
  for (const m of report.missing) {
    const text = m.suggestedText?.trim();
    if (text) items.push(`Гэрээнд «${clip(trimEnd(text), 600)}» гэсэн заалт нэмэх.`);
  }
  if (!items.length) return null;
  const name = me.givenName.trim() ? shortName(me) : PLACEHOLDER.name;
  return {
    addressee: nb(`Хэнд: ${context?.party.trim() || "[Гэрээний нөгөө тал]"}`),
    sender: { role: "Санал гаргагч", name, address: me.address.trim() || PLACEHOLDER.address, phone: me.phone.trim() || PLACEHOLDER.phone, email: me.email.trim() },
    date: dateDots(date),
    title: "САНАЛ",
    subject: "Гэрээнд нэмэлт, өөрчлөлт оруулах тухай",
    paragraphs: ["Бидний байгуулахаар ярилцаж буй гэрээний төсөлтэй танилцлаа. Талуудын эрх, үүргийг тодорхой, тэнцвэртэй болгох үүднээс гэрээнд дараах нэмэлт, өөрчлөлт оруулахыг санал болгож байна."],
    demandsIntro: "Санал:",
    demands: items.map(nb),
    closing: ["Дээрх саналыг хүлээн авч, гэрээний төслийг шинэчлэн ирүүлнэ үү. Саналын талаар уулзаж ярилцахад бэлэн байна."],
    attachments: [],
    signature: { role: "Санал гаргасан", name },
  };
}

export const renderProposal = (m: LetterModel): string => renderLetterModel(m);
