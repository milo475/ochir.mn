import { NONE, joinPicked } from "@/lib/bichuuleh/multi";
import { KINDS } from "@/lib/bichuuleh/papers/kinds";
import { BLANK, cleanAnswers, ownWordsError, visibleIn, withoutBlank } from "@/lib/bichuuleh/questions";
import { EMPTY_DETAILS, stopsOf, type Answers, type ContractDef, type Details, type DraftInput, type DraftQuestion } from "@/lib/bichuuleh/types";

/** Бүх хариултын хослолоор явах: тест болон scripts/laws-cited.ts хоёуланд ижил. Гомдлын багц (lib/gomdol/v3/flow.ts) ч үүгээр явна */
export type Walkable = Pick<ContractDef, "type" | "questions" | "sample" | "own" | "check" | "named">;

/** Маргааны төрлүүдтэй бичигт (нэхэмжлэл, шаардах бичиг) төрөл бүр тусдаа: тэр төрөлд хамаарах асуултаар л явна */
export interface Case {
  /** «claim/lent»; энгийн бичигт «sale» */
  name: string;
  /** Хуулийн хамгаалалтын хэрэглэгчид (lib/laws/cited.json) */
  uses: string[];
  start: Answers;
}
export function casesOf(def: ContractDef): Case[] {
  const kinds = KINDS.filter((k) => def.questions[0]?.id === "about" && def.questions[0].options?.includes(k.option));
  const use = `draft:${def.type}`;
  return kinds.length ? kinds.map((k) => ({ name: `${def.type}/${k.key}`, uses: [use, `kind:${k.key}`], start: { about: k.option } })) : [{ name: def.type, uses: [use], start: {} }];
}
/** Энэ эхлэлээс хүрч болох асуултууд */
export function reachable(def: Walkable, start: Answers): DraftQuestion[] {
  const seen = new Set(Object.keys(start));
  return def.questions.filter((q) => {
    const ok = (q.showIf ?? []).every((s) => (start[s.id] === undefined ? seen.has(s.id) : s.is.includes(start[s.id]!)));
    if (ok) seen.add(q.id);
    return ok;
  });
}

export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const one = <T>(r: () => number, list: readonly T[]): T => list[Math.floor(r() * list.length)]!;

function answer(q: DraftQuestion, def: Walkable, r: () => number): string {
  const options = (q.options ?? []).filter((o) => !stopsOf(q).some((s) => s.is === o));
  if (q.kind === "choice" || q.kind === "yesno") return one(r, options);
  if (q.kind === "multi") {
    const [real, how] = [options.filter((o) => o !== NONE), r()];
    return how < 0.15 ? NONE : joinPicked(options, how < 0.3 ? real : real.filter(() => r() < 0.5)) || NONE;
  }
  if (q.blankAllowed && r() < 0.35) return BLANK;
  const v = def.sample[q.id];
  if (v === undefined) throw new Error(`${def.type}: «${q.id}» асуултын жишээ хариу алга (sample)`);
  return v;
}

const WORDS = "Би түлхүүрээ гарын үсэг зурсан өдөр өгнө.\nТа ажлын цагаар утсаар холбогдоно.";
/** Өөрийн үгийн алхам заавал бол хангалттай урт жишээ */
const story = (def: Walkable, r: () => number): string => {
  const min = def.own?.min ?? 0;
  if (!min && r() < 0.5) return "";
  let s = def.type === "general" ? "Нэгдүгээр тал хоёрдугаар талд долоо хоног бүр шинэ мах хүргэж өгнө.\nХоёрдугаар тал махыг хөлдөөгчид хадгална." : WORDS;
  while (s.trim().length < min) s += `\n${WORDS}`;
  return s;
};

/** Санамсаргүй нэг бөглөлт; шалгалтад тэнцэхгүй бол null */
export function fill(def: Walkable, r: () => number, start: Answers = {}): DraftInput | null {
  const answers: Answers = { ...start };
  // Хариулсан асуулт дараа нь нуугдахгүй (зөвхөн өмнөх хариултаас хамаарна) тул нэг үзэлтэд харагдсан бүгдэд нь хариулна
  for (let i = 0; i < 50; i += 1) {
    const next = visibleIn(def.questions, answers).filter((q) => answers[q.id] === undefined);
    if (!next.length) break;
    for (const q of next) answers[q.id] = answer(q, def, r);
  }
  const name = def.named ? def.named.placeholder.replace(/^ж:\s*/i, "") : "";
  const situation = story(def, r);
  const clean = cleanAnswers(def.questions, answers);
  if ("message" in clean || def.check(withoutBlank(clean.answers)) || ownWordsError(situation, { min: def.own?.min ?? 0, max: def.own?.max ?? 2000 })) return null;
  return { v: 1, type: def.type, answers: clean.answers, ...(name ? { name } : {}), situation };
}

/** Энэ сонголтод хүрэх хариултууд: асуулт гарах нөхцөл бүрийг нь санамсаргүй сонгож биелүүлнэ. `more` — олон сонголттой асуултад дагалдуулах нь */
function lead(def: Walkable, id: string, option: string, r: () => number, more: number, start: Answers): Answers {
  const a: Answers = { ...start };
  const set = (qid: string, want: string) => {
    const q = def.questions.find((x) => x.id === qid)!;
    const stopped = (o: string) => stopsOf(q).some((s) => s.is === o);
    a[qid] = q.kind === "multi" && want !== NONE ? joinPicked(q.options!, [want, ...q.options!.filter((o) => !stopped(o) && r() < more)]) : want;
    for (const s of q.showIf ?? []) {
      if (a[s.id] !== undefined) continue;
      const from = def.questions.find((x) => x.id === s.id)!;
      const open = s.is.filter((o) => !stopsOf(from).some((x) => x.is === o));
      if (open.length) set(s.id, one(r, open));
    }
  };
  set(id, option);
  return a;
}
/** Сонголт бүрийг дор хаяж `per` удаа оролцуулсан бөглөлтүүд: ховор хослолд л гардаг заалт, эшлэлийг алдахгүй */
export function cover(def: Walkable, per: number, seed = 7, start: Answers = {}): DraftInput[] {
  const r = random(seed);
  const out: DraftInput[] = [];
  for (const q of reachable(def, start))
    for (const o of q.options ?? []) {
      if (start[q.id] !== undefined || stopsOf(q).some((s) => s.is === o)) continue;
      for (let i = 0, got = 0; i < per * 8 && got < per; i += 1) {
        // Ээлжлэн ганцаар нь, бусадтай хамт: зарим сонголт дангаараа л зөвшөөрөгддөг
        const x = fill(def, r, lead(def, q.id, o, r, i % 2 ? 0.35 : 0, start));
        if (!x || !(x.answers[q.id] === o || x.answers[q.id]?.split(" | ").includes(o))) continue;
        out.push(x);
        got += 1;
      }
    }
  return out;
}

/** n ширхэг зөв бөглөлт (үр нь тогтмол тул үргэлж ижил) */
export function samples(def: Walkable, n: number, seed = 7, start: Answers = {}): DraftInput[] {
  const r = random(seed);
  const out: DraftInput[] = [];
  for (let i = 0; i < n * 6 && out.length < n; i += 1) {
    const x = fill(def, r, start);
    if (x) out.push(x);
  }
  if (out.length < n) throw new Error(`${def.type}: ${n * 6} оролдлогоос ${out.length} нь л зөв бөглөгдлөө`);
  return out;
}

/** Бүх талбар бөглөгдсөн хувийн мэдээлэл */
export const fullDetails = (def: ContractDef, a: Answers): Details => ({
  ...EMPTY_DETAILS,
  date: "2027-01-05",
  a: { name: "Бат-Эрдэнэ овогтой Тэмүүлэн", rd: "УБ90010112", address: "Улаанбаатар хот, Сүхбаатар дүүрэг, 1 дүгээр хороо", phone: "99001122" },
  b: { name: "Дорж овогтой Сараа", rd: "УХ88020213", address: "Улаанбаатар хот, Баянгол дүүрэг, 2 дугаар хороо", phone: "88112233" },
  extra: Object.fromEntries(def.privateFields(a).map((f) => [f.key, f.multiline ? "Нэгдүгээр зүйл\nХоёрдугаар зүйл" : "Жишээ бичвэр"])),
});
