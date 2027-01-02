import { otherWord, roleWord, type Said } from "@/lib/bichuuleh/kit/words";
import { kindSides } from "@/lib/geree/check/kinds";
import { flip, type CheckCtx, type CheckDef, type Facts, type Field, type Found, type Side, type Topic } from "@/lib/geree/check/types";

/** Гэрээнд нэрлэсэн нэрийг тийн ялгалд оруулж чадахгүй бол (хүний нэр, товчлол) энэ төрлийн ердийн нэрийг авна */
function role(name: string, usual: string): Said {
  const n = name.trim().replace(/\s+/g, " ");
  if (n && n.length <= 40 && /^[\p{Script=Cyrillic} -]+$/u.test(n)) {
    try {
      return roleWord(n);
    } catch {
      /* ердийн нэрээр */
    }
  }
  return roleWord(usual);
}

export function factsOf(f: Found, me: Side): Facts {
  const at = (id: string) => f.values[id];
  const who = (id: string, s: Side) => {
    const x = at(id);
    return !!x?.sure && (x.v === s || x.v === "both");
  };
  return {
    id: f.id,
    quote: f.quote,
    is: (id, ...values) => !!at(id)?.sure && values.includes(at(id)!.v),
    num: (id) => {
      const x = at(id);
      return x?.sure && x.v !== "" ? Number(x.v) : null;
    },
    none: (id) => !!at(id)?.sure && at(id)!.v === "",
    mine: (id = "who") => who(id, me),
    theirs: (id = "who") => who(id, flip(me)),
  };
}

export function contextOf(def: CheckDef, clauses: readonly Found[], roles: { a: string; b: string }, me: Side, org: boolean | null): CheckCtx {
  const sides = kindSides(def.key);
  const [A, B] = [role(roles.a, sides[0]), role(roles.b, sides[1])];
  const facts = new Map<string, Facts[]>();
  for (const f of clauses) facts.set(f.topic, [...(facts.get(f.topic) ?? []), factsOf(f, me)]);
  const You = me === "a" ? B : A;
  return { me, A, B, Me: me === "a" ? A : B, You, you: otherWord(You.n), org, found: (t) => facts.get(t) ?? [] };
}

/** Хүний, эсвэл AI-ийн өгсөн утга талбартаа тохирох эсэх; тохирвол хадгалах хэлбэрээр нь */
export function cleanValue(field: Field, raw: string): string | null {
  const s = raw.trim();
  if (s === "") return "";
  if (field.kind === "who") return s === "a" || s === "b" || s === "both" ? s : null;
  if (field.kind === "choice") return field.options.some((o) => o.id === s) ? s : null;
  const n = Number(s.replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > (field.max ?? (field.kind === "percent" ? 1000 : 1e13))) return null;
  if (field.kind !== "percent" && !Number.isInteger(n)) return null;
  return String(n);
}

export const fieldOf = (t: Topic, id: string): Field | undefined => t.fields?.find((f) => f.id === id);
