import { checkDefByKey } from "@/lib/geree/check";
import type { CheckKey } from "@/lib/geree/check/kinds";
import { compare, finish, type RawReading } from "@/lib/geree/check/read";
import { buildReport, topicsOf } from "@/lib/geree/check/report";
import type { CheckReport, DutyKind, Reading, Side } from "@/lib/geree/check/types";
import type { ContractType, Segment, TranscriptPage } from "@/lib/geree/types";
import { containsAtWordBoundary, normalizeForMatch, segmentTranscript } from "@/lib/geree/verify";

/**
 * Багц бүрийн жишээ гэрээ, түүнийг зөв уншсан хариу. Хоёр зүйлд хэрэглэнэ: дүрэм жинхэнэ гэрээн дээр зөв ажиллахыг тестээр
 * түгжих, мөн AI-д өгөх асуулт ойлгомжтой эсэхийг хажуугаас нь уншуулж тулгах (scripts/ask.ts).
 */
export interface CheckSample {
  key: CheckKey;
  type: ContractType;
  roles: { a: string; b: string };
  /** Хуудас бүрийн бичвэр. Заалтууд хооронд хоосон мөр */
  pages: readonly string[];
  /** Гэрээнд байгаа, сэдвүүдэд хамаатай БҮХ заалт. `values`-д бичигдээгүй талбар = гэрээнд хэлээгүй ("") */
  clauses: readonly { topic: string; quote: string; values?: Readonly<Record<string, string>> }[];
  duties?: readonly { who: Side; kind: DutyKind; quote: string }[];
  /** Гарах ёстой анхааруулгууд: «сэдэв.дүрэм», аль талаас харснаар */
  items: Readonly<Record<Side, readonly string[]>>;
  /** «Гэрээнд алга» гэж хэлэх сэдвүүд */
  lacks: Readonly<Record<Side, readonly string[]>>;
}

export const pagesOf = (s: CheckSample): TranscriptPage[] => s.pages.map((text, i) => ({ page: i + 1, text, unreadable: 0 }));

/** Ишлэл аль хэсэгт байгааг олж, AI-ийн өгөх хэлбэрт оруулна. Гэрээнд байхгүй ишлэл бол алдаа */
export function rawOf(s: CheckSample): RawReading {
  const segments = segmentTranscript(pagesOf(s));
  const at = (quote: string): Segment => {
    const seg = segments.find((x) => containsAtWordBoundary(normalizeForMatch(x.text), normalizeForMatch(quote)));
    if (!seg) throw new Error(`${s.key}: энэ ишлэл жишээ гэрээнд алга: «${quote}»`);
    return seg;
  };
  const topics = new Map(topicsOf(checkDefByKey(s.key)!).map((t) => [t.id, t]));
  return {
    roles: s.roles,
    clauses: s.clauses.map((c) => {
      const t = topics.get(c.topic);
      if (!t) throw new Error(`${s.key}: ийм сэдэв алга: ${c.topic}`);
      for (const k of Object.keys(c.values ?? {})) if (!t.fields?.some((f) => f.id === k)) throw new Error(`${s.key}: ${c.topic} сэдэвт «${k}» талбар алга`);
      return { topic: c.topic, segmentId: at(c.quote).id, quote: c.quote, values: (t.fields ?? []).map((f) => ({ field: f.id, value: c.values?.[f.id] ?? "" })) };
    }),
    duties: (s.duties ?? []).map((d) => ({ ...d, segmentId: at(d.quote).id })),
    worry: [],
  };
}

export function readingOf(s: CheckSample, first: RawReading = rawOf(s), second: RawReading = first): Reading {
  const def = checkDefByKey(s.key)!;
  const input = { def, topics: topicsOf(def), segments: segmentTranscript(pagesOf(s)) };
  return finish(input, compare(input, first, second), null);
}

export function reportOf(s: CheckSample, side: Side, reading: Reading = readingOf(s)): Omit<CheckReport, "laws"> {
  const pages = pagesOf(s);
  return buildReport({ def: checkDefByKey(s.key)!, type: s.type, guessed: false, like: null, reading, pages, segments: segmentTranscript(pages), side, askSide: false, org: null, worry: "", closed: new Set() });
}
