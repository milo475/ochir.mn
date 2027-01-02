import type { ContractTerm } from "@/lib/bichuuleh/types";
import type { CheckReport } from "@/lib/geree/check/types";
import { UNREADABLE, type TranscriptPage } from "@/lib/geree/types";
import { segmentTranscript } from "@/lib/geree/verify";

/** Гэрээнийхээ аль заалтыг бичигтээ оруулахыг хүн өөрөө сонгоно; зөвхөн төхөөрөмжид нь хадгална */
export interface TermPicks {
  cite: string[];
  /** Тэдгээрээс хуулийн хязгаараас хэтэрсэн гэж хамт дурдах нь */
  limit: string[];
}
export const NO_TERMS: TermPicks = { cite: [], limit: [] };

export interface TermChoice {
  id: string;
  /** Юуны тухай заалт; танигдаагүй бол "" */
  label: string;
  no: string;
  page: number;
  quote: string;
  /** Хуулийн хязгаараас хэтэрсэн гэж дүрмээр гарсан бол */
  limit: { title: string; law: string[] } | null;
  /** Асуудалд нь ойр, эсвэл хуультай зөрсөн: эхэнд харуулна */
  near: boolean;
}

/** Дугаарыг нь тусад нь бичих тул заалтын эхний «4.2.»-ыг хасна */
const body = (no: string, text: string): string => {
  const t = text.replace(/\s+/gu, " ").trim();
  return no && t.startsWith(no) ? t.slice(no.length).replace(/^[.):]*\s*/u, "") : t;
};

/** Бичигт иш татаж болох заалтууд: гэрээний өөрийн үгээр, бүтэн уншигдсан нь */
export function termChoices(r: CheckReport, transcript: readonly TranscriptPage[]): TermChoice[] {
  const whole = segmentTranscript([...transcript]);
  const labels = new Map(r.read.map((t) => [t.topic, t.label]));
  const out = new Map<string, TermChoice>();
  for (const c of r.reading.clauses) {
    if (c.off || !c.quote || c.quote.includes(UNREADABLE)) continue;
    const quote = body(c.no, c.quote);
    const over = c.sure ? r.items.find((i) => i.level === "limit" && i.law.length > 0 && i.clauses.includes(c.id)) : undefined;
    const limit = over ? { title: over.title, law: over.law } : null;
    const label = labels.get(c.topic) ?? "";
    const near = !!limit || r.reading.worry.includes(c.topic);
    // Нэг заалт хэд хэдэн сэдэвт хамаарч болно: нэг л удаа харуулна
    const same = out.get(quote);
    out.set(quote, same ? { ...same, label: [same.label, label].filter((x, i, a) => x && a.indexOf(x) === i).join(", "), limit: same.limit ?? limit, near: same.near || near } : { id: c.id, label, no: c.no, page: c.page, quote, limit, near });
  }
  for (const [i, x] of r.rest.entries()) {
    // Тайланд урт заалтыг таслан харуулдаг: бичигт бүтнээр нь орно
    const cut = x.text.endsWith("…") ? x.text.slice(0, -1) : null;
    const full = cut === null ? x.text : whole.find((s) => s.page === x.page && s.text.startsWith(cut))?.text;
    const quote = full ? body(x.no, full) : "";
    if (quote && !quote.includes(UNREADABLE) && !out.has(quote)) out.set(quote, { id: `r${i + 1}`, label: "", no: x.no, page: x.page, quote, limit: null, near: false });
  }
  return [...out.values()];
}

/** Сонгосон заалтууд бичигт орох хэлбэрээр, гэрээний дарааллаар */
export function pickedTerms(r: CheckReport | undefined, transcript: readonly TranscriptPage[], p: TermPicks): ContractTerm[] {
  if (!r || !p.cite.length) return [];
  return termChoices(r, transcript)
    .filter((c) => p.cite.includes(c.id))
    .sort((a, b) => a.page - b.page || a.no.localeCompare(b.no, "mn", { numeric: true }))
    .map((c) => ({ id: c.id, no: c.no, quote: c.quote, ...(c.limit && p.limit.includes(c.id) ? { law: c.limit.law } : {}) }));
}
