import { isRuleReport, type AnyReport, type Found } from "@/lib/geree/check/types";
import type { CheckContext } from "@/lib/geree/context";
import { clauseOf } from "@/lib/geree/check/locate";
import { ordinalSuffix } from "@/lib/geree/mn";
import type { TranscriptPage } from "@/lib/geree/types";
import { containsAtWordBoundary, normalizeForMatch, segmentTranscript } from "@/lib/geree/verify";
import { PLACEHOLDER, dateDots, renderLetterModel, type LetterModel } from "@/lib/gomdol/letter";
import { shortName, type Me } from "@/lib/gomdol/v2/docs";

/**
 * «Гэрээнд нэмэлт, өөрчлөлт оруулах санал» (хаалга 1, 2026-12-16): гэрээ шалгасан тайлангаас КОД бүтээнэ. Дүрэм бүрийн бэлэн
 * үг (солих заалт, нэмэх заалт) нэг мөр болно; аль алийг нь оруулахаа хүн өөрөө сонгоно. Ишлэл гэрээнээс, хүлээн авагч нь
 * хүний бичсэн нөгөө тал.
 */

export interface ProposalItem {
  id: string;
  /** Сонгох жагсаалтад: тайлан дахь гарчиг */
  title: string;
  /** Бичигт орох өгүүлбэр */
  line: string;
  /** Анхнаасаа орсон эсэх: нэг заалтыг хоёр өөрөөр солихгүй */
  on: boolean;
}

const nb = (t: string) => t.replace(/(\d) (?=\d{3}(?!\d))/g, "$1 ");
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const flat = (s: string) => s.trim().replace(/\s+/g, " ");
const QUOTE_MAX = 300;

/** «5.3 дахь заалтын», «10.4 дэх заалтын», «2 дугаар хуудасны» */
const place = (no: string, page: number) => (no ? `${no} ${ordinalSuffix(no) === "дүгээр" ? "дэх" : "дахь"} заалтын` : `${page} ${ordinalSuffix(String(page))} хуудасны`);

function where(transcript: TranscriptPage[] | null, segmentId: string, quote: string, page: number): string {
  const segs = transcript ? segmentTranscript(transcript) : [];
  const nq = normalizeForMatch(quote);
  const hit = (t: string) => containsAtWordBoundary(normalizeForMatch(t), nq);
  const seg = segs.find((x) => x.id === segmentId && hit(x.text)) ?? segs.find((x) => hit(x.text));
  return place(seg ? clauseOf(seg.text, quote) : "", page);
}

const swap = (at: string, quote: string, text: string) => `Гэрээний ${at} «${clip(flat(quote), QUOTE_MAX)}» гэснийг «${flat(text)}» гэж өөрчлөх.`;
const extra = (text: string) => `Гэрээнд «${flat(text)}» гэсэн заалт нэмэх.`;

/** Тайлангийн санал болгосон үг бүр: гэрээнээс юуг солих, юуг нэмэх */
export function proposalItems(report: AnyReport, transcript: TranscriptPage[] | null): ProposalItem[] {
  const out: ProposalItem[] = [];
  if (!isRuleReport(report)) {
    for (const f of report.findings) {
      const q = f.quotes[0];
      const text = f.suggestedText?.trim();
      if (q && text) out.push({ id: f.id, title: f.title, line: swap(where(transcript, q.segmentId, q.text, q.page), q.text, text), on: true });
    }
    for (const m of report.missing) if (m.suggestedText?.trim()) out.push({ id: m.id, title: m.title, line: extra(m.suggestedText), on: true });
    return out;
  }
  const by = new Map(report.reading.clauses.map((c) => [c.id, c]));
  const changed = new Set<string>();
  for (const [n, i] of report.items.entries()) {
    if (!i.text) continue;
    const id = `${i.id}.${n}`;
    if (i.adds) {
      out.push({ id, title: i.title, line: extra(i.text), on: true });
      continue;
    }
    const clauses = i.clauses.map((c) => by.get(c)).filter((c): c is Found => !!c);
    const [first, ...others] = clauses.filter((c) => c.quote);
    const topic = report.read.find((t) => t.topic === i.topic)?.label ?? i.title;
    const same = others.map((c) => c.no).filter(Boolean);
    const line = first
      ? `${swap(place(first.no, first.page), first.quote, i.text)}${same.length ? ` Үүнтэй адил агуулгатай ${same.join(", ")} гэсэн заалтуудыг мөн нийцүүлэх.` : ""}`
      : `Гэрээний дараах сэдвийн заалтыг (${topic}) «${flat(i.text)}» гэж өөрчлөх.`;
    out.push({ id, title: i.title, line, on: !i.clauses.some((c) => changed.has(c)) });
    for (const c of i.clauses) changed.add(c);
  }
  for (const l of report.lacks) if (l.text) out.push({ id: `lack.${l.topic}`, title: l.title, line: extra(l.text), on: true });
  return out;
}

/** Сонгосон мөрүүдээр албан бичиг. Нэг ч мөр сонгоогүй бол null */
export function proposalModel(items: readonly Pick<ProposalItem, "line">[], context: CheckContext | null, me: Me, date: Date): LetterModel | null {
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
    demands: items.map((i) => nb(i.line)),
    closing: ["Дээрх саналыг хүлээн авч, гэрээний төслийг шинэчлэн ирүүлнэ үү. Саналын талаар уулзаж ярилцахад бэлэн байна."],
    attachments: [],
    signature: { role: "Санал гаргасан", name },
  };
}

export const renderProposal = (m: LetterModel): string => renderLetterModel(m);
