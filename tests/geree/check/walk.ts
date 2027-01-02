import { contextOf, factsOf } from "@/lib/geree/check/facts";
import { kindSides } from "@/lib/geree/check/kinds";
import { topicsOf } from "@/lib/geree/check/report";
import type { CheckCtx, CheckDef, Field, Found, Side, Topic, Value } from "@/lib/geree/check/types";
import { LAW_WORDS } from "@/lib/geree/verify";

/** Нэг багц дүрмийг бүх боломжит уншилтаар ажиллуулж, үг бүрийг нь шалгана. Дүрэм зохиогч ч, тест ч хэрэглэнэ */

const NUMBERS: Record<string, string[]> = {
  percent: ["", "0", "0.1", "0.5", "0.6", "1", "3", "5", "10", "20", "50", "51", "100"],
  money: ["", "50000", "1200000", "90000000"],
  count: ["", "0", "1", "3", "5", "9", "10", "14", "15", "20", "30", "45", "60", "89", "90", "91", "180", "365"],
};
const choices = (f: Field): string[] => (f.kind === "who" ? ["", "a", "b", "both"] : f.kind === "choice" ? ["", ...f.options.map((o) => o.id)] : NUMBERS[f.kind]!.filter((v) => v === "" || Number(v) <= (("max" in f ? f.max : undefined) ?? Infinity)));

function* combos(fields: readonly Field[]): Generator<Record<string, Value>> {
  if (!fields.length) {
    yield {};
    return;
  }
  const [first, ...rest] = fields;
  for (const tail of combos(rest)) for (const v of choices(first!)) yield { [first!.id]: { v, sure: true }, ...tail };
}

const found = (topic: Topic, values: Record<string, Value>, id = "c1"): Found => ({ id, topic: topic.id, segmentId: "S1", page: 1, no: "1.1", quote: "Гэрээний заалт энд байна.", values, sure: true });

export interface Said {
  /** Сэдэв.дүрэм */
  id: string;
  where: "title" | "explain" | "advice" | "text" | "why" | "note" | "before";
  text: string;
  law: readonly string[];
}
export interface Walked {
  said: Said[];
  /** Ажилласан дүрмүүд, аль талд */
  fired: Map<string, Set<Side>>;
}

/** Бусад сэдвээс нэг заалт олдсон нөхцлүүд: «байр уу, оффис уу» гэх мэт */
function backgrounds(topics: readonly Topic[], self: Topic): Found[][] {
  const out: Found[][] = [[]];
  for (const t of topics) {
    if (t.id === self.id) continue;
    out.push([found(t, Object.fromEntries((t.fields ?? []).map((f) => [f.id, { v: "", sure: true }])), "x1")]);
    for (const f of t.fields ?? []) if (f.kind === "choice" || f.kind === "who") for (const v of choices(f).slice(1)) out.push([found(t, { ...Object.fromEntries((t.fields ?? []).map((g) => [g.id, { v: "", sure: true }])), [f.id]: { v, sure: true } }, "x1")]);
  }
  return out;
}

export function walk(def: CheckDef): Walked {
  const topics = topicsOf(def);
  const said = new Map<string, Said>();
  const fired = new Map<string, Set<Side>>();
  const add = (x: Said) => said.set(`${x.id}|${x.where}|${x.text}`, x);
  const [a, b] = kindSides(def.key);
  const roles = { a, b };
  // Ерөнхий сэдвийг «other» багцаар нэг удаа шалгана; энд зөвхөн энэ багцын өөрийнхийг
  const mine = new Set(def.key === "other" ? topics.map((t) => t.id) : def.topics.map((t) => t.id));
  for (const t of topics) {
    if (!mine.has(t.id)) continue;
    if (t.note) add({ id: t.id, where: "note", text: t.note, law: t.law ?? [] });
    const list = [...combos(t.fields ?? [])].map((v) => found(t, v));
    // Олон талбартай сэдэвт бүх хослол олон болно: ар тал бүрт жигд түүвэр
    const backs = backgrounds(topics, t);
    backs.forEach((back, b) => {
      const some = b === 0 || list.length <= 60 ? list : list.filter((_, k) => k % Math.ceil(list.length / 60) === b % Math.ceil(list.length / 60));
      for (const me of ["a", "b"] as const) {
        const m = t.missing;
        const empty = contextOf(def, back, roles, me, null);
        if (m && (m.when?.(empty) ?? true)) {
          mark(fired, `${t.id}.missing`, me);
          add({ id: `${t.id}.missing`, where: "title", text: m.title, law: m.law ?? [] });
          add({ id: `${t.id}.missing`, where: "why", text: typeof m.why === "string" ? m.why : m.why(empty), law: m.law ?? [] });
          if (m.text) add({ id: `${t.id}.missing`, where: "text", text: typeof m.text === "string" ? m.text : m.text(empty), law: m.law ?? [] });
        }
        for (const f of some) {
          const ctx = contextOf(def, [f, ...back], roles, me, null);
          const facts = factsOf(f, me);
          for (const r of t.rules ?? []) if (r.when(facts, ctx)) say(r, facts, ctx, `${t.id}.${r.id}`, me);
          for (const r of t.whole ?? []) {
            const hits = r.when([facts], ctx);
            if (hits.length) say(r, hits[0]!, ctx, `${t.id}.${r.id}`, me);
          }
        }
      }
    });
  }
  for (const b of def.before) add({ id: "before", where: "before", text: b.text, law: b.law ?? [] });
  return { said: [...said.values()], fired };

  function say(r: NonNullable<Topic["rules"]>[number] | NonNullable<Topic["whole"]>[number], f: ReturnType<typeof factsOf>, c: CheckCtx, id: string, me: Side) {
    mark(fired, id, me);
    for (const where of ["title", "explain", "advice", "text"] as const) {
      const v = r[where];
      if (v) add({ id, where, text: typeof v === "string" ? v : v(f, c), law: r.law ?? [] });
    }
  }
}
const mark = (m: Map<string, Set<Side>>, id: string, me: Side) => (m.get(id) ?? m.set(id, new Set()).get(id)!).add(me);

const BROKEN: [RegExp, string][] = [
  [/undefined|\bnull\b|NaN|\[object|\$\{/, "кодын үлдэгдэл"],
  [/ {2,}/, "давхар зай"],
  [/\.\.|,,| [.,;:!?]|[.,;:]\.|\(\s|\s\)|«\s|\s»/, "цэг таслал"],
  [/төгрөг (?:ийн|ийг|өөр|өөс)(?!\p{L})/u, "«төгрөг» дээрх залгавар"],
  [/(?<!\p{L})(\p{L}{3,}) \1(?!\p{L})/iu, "давхардсан үг"],
];
const PERSON = /(?<!\p{L})(?:та|таны|танд|таныг|танаас|тантай|танай|би|миний|надад|намайг)(?!\p{L})/iu;
const NUMBERED = /\d+\s*(?:дугаар|дүгээр)?\s*зүйл|\d{2,3}\.\d/u;
/** Дүгнэлт, айлган сүрдүүлэх, амлалт байхгүй */
const HARSH = /ёстой|заавал хийх хэрэгтэй|шүүхэд ялна|баталгаатай|гэмт хэрэг|луйвар|залилан|чинь(?!\p{L})/iu;

/** Үгийн алдаанууд; хоосон бол зөв */
export function lintCheck(def: CheckDef): string[] {
  const out: string[] = [];
  const topics = topicsOf(def);
  const { said, fired } = walk(def);
  for (const x of said) {
    const t = x.text.replace(/_{3,}/g, "x");
    const at = `${def.key}: ${x.id} ${x.where}`;
    for (const [r, why] of BROKEN) if (r.test(t)) out.push(`${at}: ${why}: «${t.slice(0, 160)}»`);
    if (!/^[\p{Lu}\p{N}«]/u.test(t)) out.push(`${at}: том үсгээр эхлээгүй: «${t.slice(0, 60)}»`);
    if (x.where === "title" ? /[.!?]$/.test(t) : !/[.!?»]$/.test(t)) out.push(`${at}: төгсгөлийн цэг: «${t.slice(-60)}»`);
    if (x.where === "title" && t.length > 95) out.push(`${at}: гарчиг урт (${t.length}): «${t}»`);
    if (NUMBERED.test(t)) out.push(`${at}: хуулийн зүйлийн дугаар: «${t.slice(0, 160)}»`);
    if (x.where === "text" && PERSON.test(t)) out.push(`${at}: заалтад «та»: «${t.slice(0, 160)}»`);
    if (x.where !== "text" && HARSH.test(t)) out.push(`${at}: хатуу, амласан үг: «${t.slice(0, 160)}»`);
    if (x.where !== "text" && LAW_WORDS.test(t) && !x.law.length) out.push(`${at}: хууль дурдсан ч эшлэлгүй: «${t.slice(0, 160)}»`);
  }
  for (const t of def.key === "other" ? topics : def.topics) {
    for (const r of [...(t.rules ?? []), ...(t.whole ?? [])]) {
      if (!fired.has(`${t.id}.${r.id}`)) out.push(`${def.key}: ${t.id}.${r.id} дүрэм ямар ч уншилтад ажиллахгүй`);
      if (r.level === "limit" && !r.law?.length) out.push(`${def.key}: ${t.id}.${r.id}: хуулийн хэмжээнээс гарсан гэсэн ч эшлэлгүй`);
    }
    const ids = [...(t.rules ?? []), ...(t.whole ?? [])].map((r) => r.id);
    if (new Set(ids).size !== ids.length) out.push(`${def.key}: ${t.id}: дүрмийн нэр давхардсан`);
    if (!/^[A-Z]/.test(t.find) || !/\.$/.test(t.find)) out.push(`${def.key}: ${t.id}: find нь том үсгээр эхэлж, цэгээр төгсөнө`);
    if (t.missing && !t.missing.words.length) out.push(`${def.key}: ${t.id}: missing.words хоосон`);
  }
  if (new Set(topics.map((t) => t.id)).size !== topics.length) out.push(`${def.key}: сэдвийн нэр давхардсан`);
  return [...new Set(out)];
}
