import { compose, contextOf, contractText, notesOf, refsIn } from "@/lib/bichuuleh/compose";
import type { ContractDef, DraftInput } from "@/lib/bichuuleh/types";
import { refsOf } from "@/lib/laws/cited";

/** Гараар бөглөх зураасыг нэг үг болгоно */
const plain = (s: string) => s.replace(/\u00a0|\t/g, " ").replace(/_{3,}/g, "x");
/** Бичвэр эвдэрсний шинж */
const BROKEN: [RegExp, string][] = [
  [/undefined|\bnull\b|NaN|\[object|\$\{/, "кодын үлдэгдэл"],
  [/ {2,}/, "давхар зай"],
  [/\.\.|,,| [.,;:!?]|[.,;:]\.|\(\s|\s\)|«\s|\s»/, "цэг таслал"],
  [/төгрөг ?(?:ийн|ийг|өөр|өөс) (?:төгрөг)|төгрөг (?:ийн|ийг|өөр|өөс)(?!\p{L})/u, "«төгрөг» дээрх залгавар"],
  [/(?<!\p{L})(\p{L}{3,}) \1(?!\p{L})/iu, "давхардсан үг"],
  [/төгрөг (?:төгрөг|\()|хувь хувь|сар сар(?!\p{L})|хоног хоног(?!\p{L})/u, "давхардсан нэгж"],
];
/** «сар сарын», «өдөр өдрөөр» зэрэг зөв давталт */
const PAIRS = /^(?:тал|өдөр|сар|өөр|тус|нэг|бүр|тэр|дүүрэн|гэр)$/iu;
/** Гэрээний заалтад «та» гэж ярихгүй, хуулийн зүйлийн дугаар бичихгүй */
const IN_CLAUSE: [RegExp, string][] = [
  [/(?<!\p{L})(?:та|таны|танд|таныг|танаас|тантай|би|миний|надад|намайг)(?!\p{L})/iu, "заалтад «та», «би»"],
  [/\d+\s*(?:дугаар|дүгээр) зүйл/u, "заалтад хуулийн зүйлийн дугаар"],
];

/** Нэг бөглөлтийн алдаанууд; хоосон бол зөв. Гэрээ зохиогч, тест хоёул хэрэглэнэ */
export function lint(def: ContractDef, input: DraftInput): string[] {
  const out: string[] = [];
  const m = compose(def, input);
  const notes = notesOf(def, input);
  const c = contextOf(def, input);
  const contract = (def.form ?? "contract") === "contract";
  const clauses = m.sections.flatMap((s) => s.clauses);
  const mine = clauses.filter((x) => !/^own|^story/.test(x.key));
  const said = [...notes.explanation, ...notes.cautions.map((x) => x.text), ...def.beforeSigning(c)];
  const all = [contractText(m), ...said].map(plain);
  for (const t of all.flatMap((x) => x.split("\n")))
    for (const [r, why] of BROKEN) {
      const hit = r.exec(t);
      if (hit && !(hit[1] && PAIRS.test(hit[1]))) out.push(`${why}: «${t.slice(Math.max(0, hit.index - 50), hit.index + 50)}»`);
    }
  if (contract) for (const x of mine) for (const [r, why] of IN_CLAUSE) if (r.test(x.text)) out.push(`${why} (${x.key}): «${x.text.slice(0, 160)}»`);
  for (const x of mine) if (contract ? !/[.»]$/.test(x.text) : !/[.:;!?»)\p{L}\p{N}_]$/u.test(x.text)) out.push(`төгсгөлийн цэг (${x.key}): «${x.text.slice(-60)}»`);
  for (const x of mine) if (!/^[\p{Lu}\p{N}«_(]/u.test(x.text)) out.push(`том үсгээр эхлээгүй (${x.key}): «${x.text.slice(0, 60)}»`);
  for (const t of said) if (!/[.!?]$/.test(t) || !/^[\p{Lu}\p{N}«]/u.test(t)) out.push(`тайлбарын эхлэл, төгсгөл: «${t.slice(0, 120)}»`);
  const twice = (list: string[], what: string) => {
    const seen = new Set<string>();
    for (const x of list) {
      if (seen.has(x)) out.push(`${what} давхардсан: «${x.slice(0, 120)}»`);
      seen.add(x);
    }
  };
  twice(mine.map((x) => x.key), "заалтын түлхүүр");
  twice(mine.filter((x) => x.text.length > 30).map((x) => x.text), "заалт");
  twice(said, "тайлбар");
  if (contract) twice(clauses.map((x) => x.no), "дугаар");
  twice(m.signatures.map((s) => s.role), "гарын үсэг зурах хүн");
  if (contract && m.sections.at(-1)?.heading !== "Бусад зүйл") out.push("сүүлийн бүлэг «Бусад зүйл» биш");
  if (!clauses.length) out.push("нэг ч заалт алга");
  if (contract && !notes.explanation.length) out.push("тайлбар алга");
  for (const x of all.join("\n").matchAll(/Хавсралт (\d+)/g)) if (Number(x[1]) > m.attachments.length) out.push(`байхгүй хавсралт: ${x[0]}`);
  for (const a of m.attachments) if (!all.join("\n").includes(`Хавсралт ${a.no}`)) out.push(`Хавсралт ${a.no}-ыг хаана ч дурдаагүй`);
  return [...new Set(out)];
}

/** Нэг бөглөлтийн cited.json-д эдгээр хэрэглэгчээр бүртгэгдээгүй эшлэлүүд; хоосон бол зөв */
export function uncited(def: ContractDef, input: DraftInput, uses: readonly string[] = [`draft:${def.type}`]): string[] {
  const known = new Set(uses.flatMap((u) => refsOf(u) ?? []));
  return refsIn(def, input).filter((r) => !known.has(r));
}
