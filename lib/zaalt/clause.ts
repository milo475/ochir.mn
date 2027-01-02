import { spentOf, type GereeAi } from "@/lib/geree/ai";
import { checkDefByKey, OTHER } from "@/lib/geree/check";
import type { CheckKey } from "@/lib/geree/check/kinds";
import { makeReport } from "@/lib/geree/check/make";
import { compare, finish, type RawSettle, type ReadInput } from "@/lib/geree/check/read";
import { topicsOf } from "@/lib/geree/check/report";
import type { Found, Item, Pair, ReadTopic, Side } from "@/lib/geree/check/types";
import type { ContractType, Segment, Usage, VerifiedLawRef } from "@/lib/geree/types";
import { addUsage } from "@/lib/geree/usage";
import type { Library } from "@/lib/laws/library";

/**
 * Гэрээний НЭГ заалтыг шалгах: бүтэн шалгалттай ижил дүрэм, ижил хоёр уншилт. AI дүгнэлт өгөхгүй. Бусад заалтыг хараагүй тул
 * тэднээс шалтгаалах дүрэм ажиллахгүй. Юу ч хадгалахгүй.
 */

export const CLAUSE_MIN = 20;
export const CLAUSE_MAX = 1200;

export interface ClauseAnswer {
  key: CheckKey;
  /** Талуудын нэр, заалтад байгаагаар нь */
  roles: Record<Side, string>;
  /** Аль талаас нь харснаар. Хүн хариун дээрээ талаа сонгоно */
  sides: Record<Side, { items: Item[]; pairs: Pair[] }>;
  /** Заалтаас юу уншсан бэ */
  read: ReadTopic[];
  clauses: Found[];
  laws: Record<string, VerifiedLawRef>;
}

/** Регистрийн дугаар AI руу явахгүй */
export const maskIds = (s: string) => s.replace(/(?<!\p{L})[А-ЯӨҮЁ]{2}\s?\d{8}(?!\d)/giu, "[регистр]");

export type ClauseAi = Pick<GereeAi, "read" | "settle">;

export async function readClause(d: { ai: ClauseAi; library: Library; now: () => Date }, key: CheckKey, text: string): Promise<{ answer: ClauseAnswer; usage: Usage }> {
  const def = checkDefByKey(key) ?? OTHER;
  const pages = [{ page: 1, text: maskIds(text), unreadable: 0 }];
  const segments: Segment[] = [{ id: "S1", page: 1, text: pages[0]!.text }];
  const input: ReadInput = { def, topics: topicsOf(def), segments };
  const [one, two] = await Promise.all([d.ai.read(input), d.ai.read({ ...input, second: true })]);
  let usage = addUsage(one.usage, two.usage);
  const draft = compare(input, one.reading, two.reading);
  let settled: RawSettle | null = null;
  if (draft.questions.length) {
    try {
      const r = await d.ai.settle({ ...input, questions: draft.questions });
      usage = addUsage(usage, r.usage);
      settled = r.answers;
    } catch (e) {
      // Зөрсөн утга нь «эргэлзээтэй» хэвээр үлдэж, дүрэмд орохгүй
      usage = addUsage(usage, spentOf(e));
    }
  }
  const reading = finish(input, draft, settled);
  const type: ContractType = "other";
  const of = (side: Side) => makeReport(d.library, d.now(), { def, type, guessed: false, like: null, reading, pages, segments, side, askSide: true, org: null, worry: "", single: true });
  const [a, b] = await Promise.all([of("a"), of("b")]);
  if (!a || !b) throw new Error("LawLibraryIncomplete");
  return {
    answer: { key: def.key, roles: reading.roles, sides: { a: { items: a.items, pairs: a.pairs }, b: { items: b.items, pairs: b.pairs } }, read: a.read, clauses: a.reading.clauses, laws: { ...a.laws, ...b.laws } },
    usage,
  };
}
