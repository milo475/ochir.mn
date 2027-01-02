import { blankPages, clauseOf, pagesWith } from "@/lib/geree/check/locate";
import { contextOf } from "@/lib/geree/check/facts";
import { BEFORE, GENERAL } from "@/lib/geree/check/topics/general";
import type { Before, CheckCtx, CheckDef, CheckReport, Facts, Item, Lack, Pair, Reading, ReadField, ReadTopic, Rule, Side, Topic, WholeRule } from "@/lib/geree/check/types";
import type { ContractType, Segment, TranscriptPage } from "@/lib/geree/types";

/** Уншилтаас тайлан: зөвхөн тогтсон дүрэм, AI оролцохгүй. Хүн уншилтыг засах бүрт дахин бодогдоно */

/** Төрлийн сэдвүүд эхэлж, ерөнхийгөөс давхардаагүй нь дагана */
export function topicsOf(def: CheckDef): Topic[] {
  const own = new Set(def.topics.map((t) => t.id));
  const out = new Set(def.without ?? []);
  return [...def.topics, ...GENERAL.filter((t) => !own.has(t.id) && !out.has(t.id))];
}

/** Энэ багцын эшилдэг бүх хуулийн заалт */
export function checkRefs(def: CheckDef): string[] {
  const refs = [
    ...topicsOf(def).flatMap((t) => [...(t.law ?? []), ...(t.rules ?? []).flatMap((r) => r.law ?? []), ...(t.whole ?? []).flatMap((r) => r.law ?? []), ...(t.missing?.law ?? [])]),
    ...beforeOf(def).flatMap((b) => b.law ?? []),
  ];
  return [...new Set(refs)];
}
const beforeOf = (def: CheckDef): readonly Before[] => [...def.before, ...BEFORE];

export interface BuildInput {
  def: CheckDef;
  type: ContractType;
  guessed: boolean;
  like: string | null;
  reading: Reading;
  pages: readonly TranscriptPage[];
  segments: readonly Segment[];
  side: Side;
  askSide: boolean;
  org: boolean | null;
  worry: string;
  /** Үг нь өөрчлөгдсөн, хүчингүй болсон заалтууд: эдгээрт үндэслэсэн дүрэм энэ удаа ажиллахгүй */
  closed: ReadonlySet<string>;
  /** Гэрээний нэг заалтыг дангаар нь: бусад хэсгээс нь шалтгаалах дүрэм ажиллахгүй, «алга» гэж хэлэхгүй */
  single?: boolean;
}

const fieldsOf = (t: Topic, roles: Reading["roles"]): ReadField[] =>
  (t.fields ?? []).map((f) => ({
    id: f.id,
    label: f.label,
    kind: f.kind,
    ...("unit" in f && f.unit ? { unit: f.unit } : {}),
    options: f.kind === "choice" ? f.options.map((o) => ({ v: o.id, label: o.label })) : f.kind === "who" ? [{ v: "a", label: roles.a }, { v: "b", label: roles.b }, { v: "both", label: "Хоёр тал" }] : [],
  }));

const LEVEL = { limit: 0, care: 1 } as const;
const REST_MIN = 30;
const REST_TEXT = 220;

export function buildReport(i: BuildInput): Omit<CheckReport, "laws"> {
  const topics = topicsOf(i.def);
  const known = new Set(topics.map((t) => t.id));
  const listed = i.reading.clauses.filter((c) => known.has(c.topic));
  const clauses = listed.filter((c) => !c.off);
  const whole: CheckCtx = contextOf(i.def, clauses.filter((c) => c.sure), i.reading.roles, i.side, i.org);
  /** Дүрэм гэрээний өөр сэдвийг асуугаад олоогүй. Нэг заалт дангаараа бол байхгүй гэсэн үг биш */
  let blind = false;
  const ctx: CheckCtx = {
    ...whole,
    found: (t) => {
      const x = whole.found(t);
      blind ||= !x.length;
      return x;
    },
  };
  /** Нэг заалтаар шийдэж болохгүй бол null */
  const seen = <T>(run: () => T): T | null => {
    blind = false;
    const x = run();
    return i.single && blind ? null : x;
  };
  const open = (law?: readonly string[]) => !(law ?? []).some((r) => i.closed.has(r));
  const off = new Set<string>();

  const items: Item[] = [];
  const lacks: Lack[] = [];
  const pairs: Pair[] = [];
  const read: ReadTopic[] = [];
  for (const t of topics) {
    const all = clauses.filter((c) => c.topic === t.id);
    const facts = ctx.found(t.id);
    const here: Item[] = [];
    const add = (r: { id: string; level: Item["level"]; law?: readonly string[] }, x: Omit<Item, "id" | "topic" | "level" | "law">) => {
      const id = `${t.id}.${r.id}`;
      // Ижил дүрэм ижил үгээр хэд хэдэн заалтад таарвал нэг мөр
      const twin = here.find((o) => o.id === id && o.explain === x.explain && o.title === x.title);
      if (twin) twin.clauses.push(...x.clauses);
      else here.push({ id, topic: t.id, level: r.level, law: [...(r.law ?? [])], ...x });
    };
    const say = (v: string | ((f: Facts, c: CheckCtx) => string), f: Facts) => (typeof v === "string" ? v : v(f, ctx));
    const words = (r: Rule | WholeRule, f: Facts, adds: boolean) =>
      seen(() => ({ title: say(r.title, f), explain: say(r.explain, f), advice: say(r.advice, f), ...(r.text ? { text: say(r.text, f), ...(adds ? { adds } : {}) } : {}) }));
    for (const r of t.rules ?? []) {
      const hits = facts.filter((f) => seen(() => r.when(f, ctx)));
      if (!hits.length) continue;
      if (!open(r.law)) {
        off.add(t.label);
        continue;
      }
      for (const f of hits) {
        const x = words(r, f, false);
        if (x) add(r, { ...x, clauses: [f.id] });
      }
    }
    for (const r of i.single ? [] : (t.whole ?? [])) {
      const hits = facts.length ? r.when(facts, ctx) : [];
      if (!hits.length) continue;
      if (!open(r.law)) {
        off.add(t.label);
        continue;
      }
      const x = words(r, hits[0]!, true);
      if (x) add(r, { ...x, clauses: hits.map((h) => h.id) });
    }
    items.push(...here);

    const m = i.single ? undefined : t.missing;
    if (m && !all.length && !i.reading.here.includes(t.id) && (m.when?.(ctx) ?? true)) {
      if (open(m.law)) {
        const get = (v: string | ((c: CheckCtx) => string)) => (typeof v === "string" ? v : v(ctx));
        lacks.push({ topic: t.id, title: m.title, why: get(m.why), ...(m.text ? { text: get(m.text) } : {}), law: [...(m.law ?? [])], pages: pagesWith(m.words, i.pages), fields: fieldsOf(t, i.reading.roles) });
      } else off.add(t.label);
    }
    if (facts.length && !here.length && (t.note || t.law?.length) && open(t.law)) pairs.push({ topic: t.id, label: t.label, ...(t.note ? { note: t.note } : {}), law: [...(t.law ?? [])], clauses: facts.map((f) => f.id) });
    const mine = listed.filter((c) => c.topic === t.id);
    if (mine.length) read.push({ topic: t.id, label: t.label, clauses: mine.map((c) => c.id), fields: fieldsOf(t, i.reading.roles) });
  }
  // Array.sort тогтвортой: ижил түвшинд сэдвийн дараалал хэвээр
  items.sort((x, y) => LEVEL[x.level] - LEVEL[y.level]);

  const cited = new Set([...clauses.map((c) => c.segmentId)]);
  const quoted = i.reading.duties.map((d) => d.quote);
  const rest = i.segments
    .filter((s) => !cited.has(s.id) && !quoted.some((q) => s.text.includes(q)) && s.text.length >= REST_MIN && clauseOf(s.text))
    .map((s) => ({ no: clauseOf(s.text), page: s.page, text: s.text.length > REST_TEXT ? `${s.text.slice(0, REST_TEXT).replace(/\s+\S*$/, "")}…` : s.text }));

  return {
    version: 2,
    key: i.def.key,
    guessed: i.guessed,
    like: i.like,
    type: i.type,
    side: i.side,
    askSide: i.askSide,
    org: i.org,
    worry: i.worry,
    reading: { ...i.reading, clauses: listed },
    read,
    kept: topics.filter((t) => i.reading.here.includes(t.id)).map((t) => ({ topic: t.id, label: t.label })),
    items,
    lacks,
    pairs,
    before: beforeOf(i.def)
      .filter((b) => (!b.only || b.only === i.side) && open(b.law))
      .map((b) => ({ text: b.text, law: [...(b.law ?? [])] })),
    blanks: blankPages(i.pages),
    unread: i.pages.filter((p) => p.unreadable > 0).map((p) => ({ page: p.page, n: p.unreadable })),
    rest,
    off: [...off],
  };
}

/** Тайланд харагдах бүх заалт */
export const reportRefs = (r: Omit<CheckReport, "laws">): string[] => [...new Set([...r.items, ...r.lacks, ...r.pairs, ...r.before].flatMap((x) => x.law))];
