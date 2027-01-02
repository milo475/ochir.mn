import { paper, type Ctx } from "@/lib/bichuuleh/kit/assemble";
import { personLine, story, tell } from "@/lib/bichuuleh/kit/paper";
import { ME, capital, otherWord } from "@/lib/bichuuleh/kit/words";
import { KINDS } from "@/lib/bichuuleh/papers/kinds";
import { docsPart, from, givenFact, kindOf, kindPart, quoted, said, samplesOf, termFacts, termGrounds, type Form } from "@/lib/bichuuleh/papers/kinds/form";
import { isMoney, type Ask, type Kind, type Office } from "@/lib/bichuuleh/papers/kinds/kind";
import { mntWords } from "@/lib/bichuuleh/text";

/**
 * Маргааныг шийддэг, хянадаг төрийн байгууллагад гаргах гомдол: хэрэглэгчийн эрх, харилцаа холбоо, санхүүгийн үйлчилгээ, хувийн мэдээлэл …
 * Аль байгууллага, ямар эрхтэйг төрөл бүр өөрөө хэлнэ (Kind.office). Тусдаа төрөл биш: гомдлын багцад (lib/gomdol/v3/flow.ts)
 * шаардах бичиг, нэхэмжлэлтэй нэг хариултаас угсарна.
 */
export const OFFICE_KINDS: readonly Kind[] = KINDS.filter((k) => k.office);
const form: Form = { kinds: OFFICE_KINDS, who: () => ({ me: ME, you: otherWord("нөгөө тал"), both: "Талууд", letter: false, court: false }) };
const officeOf = (k: Kind, c: Ctx): Office | null => k.office?.(c, form.who(c)) ?? null;
const chosen = (c: Ctx): Office | null => {
  const k = kindOf(form, c.get);
  return k ? officeOf(k, c) : null;
};
const askText = (x: Ask): string | null => (isMoney(x) ? `${capital(x.what)} ${mntWords(x.sum)}ийг ${ME.d} төлөх.` : (x.letter ?? null));

/** Хаяглах байгууллагагүй хариултад дээд хэсгийн `to` нь хоосон: ийм гомдол гаргахгүй */
export const office = paper({
  type: "complaint",
  form: "letter",
  title: "ГОМДОЛ",
  roles: { a: "Гомдол гаргагч", b: "Нөгөө тал" },
  head: (c) => ({
    to: chosen(c)?.to ?? "",
    parties: [["Гомдол гаргагч", personLine(c, "a")], ["Хэнд холбогдох", personLine(c, "b", { rd: false, phone: !!c.details.b.phone.trim() })]],
  }),
  subject: (c) => kindOf(form, c.get)?.subject(c) ?? "",
  own: tell("Юу болсныг дарааллаар нь бичээрэй", "Хэзээ, хаана, хэн юу хийсэн, нөгөө тал юу гэж хариулсныг энгийн үгээр бичнэ. Дээрх хариултууд бичигт өөрөө орно, давтах хэрэггүй."),
  first: [kindPart(form, true, "Юуны тухай гомдол вэ?", "Гомдлын төрөл"), { relies: ["L294-9#1", "L294-10#1", "L294-12#3", "L294-16#1"] }],
  sections: [
    { key: "facts", heading: "Болсон явдал", parts: [from(form, (k, c, w) => [...k.facts(c, w).map((x) => ({ ...x, key: `fact_${x.key}` })), ...givenFact(c, w)]), story(), termFacts] },
    {
      key: "grounds",
      heading: "Хуулийн үндэслэл",
      parts: [
        from(form, (k, c, w) => [
          ...quoted(k.grounds(c, w)).map((x) => ({ ...x, key: x.key.startsWith("own") ? x.key : `law_${x.key}` })),
          ...quoted(officeOf(k, c)?.right ?? []).map((x) => ({ ...x, key: `right_${x.key}` })),
        ]),
        termGrounds,
      ],
    },
    { key: "wants", heading: "Нөгөө талд тавьж байгаа шаардлага", numbered: true, parts: [from(form, (k, c, w) => k.asks(c, w).flatMap((x) => (askText(x) ? [{ key: `want_${x.key}`, text: askText(x)! }] : [])))] },
    { key: "asks", heading: "Хүсэлт", numbered: true, parts: [from(form, (k, c) => (officeOf(k, c)?.asks ?? []).map((x) => ({ ...x, key: `ask_${x.key}` })))] },
    { key: "docs", heading: "Хавсаргасан баримт бичиг", numbered: true, parts: [docsPart(form, () => [])] },
    {
      key: "talk",
      heading: "",
      parts: [
        said(form, {
          explain: (k, t) => [...(officeOf(k, t)?.explain ?? []), "Гомдлыг хүлээн авснаас хойш 30 хоногийн дотор шийдвэрлэнэ. Шаардлагатай бол 30 хүртэл хоногоор сунгаж, танд мэдэгдэнэ."],
          warn: (k, t) => [...(officeOf(k, t)?.warn ?? []), { text: "Гомдолд овог, нэр, хаяг, гарын үсэг тань байх ёстой. Нэр, хаяггүй гомдлыг хянахгүй байж болно.", law: "L294-14#1" }],
          before: () => [
            "Гомдлоо хоёр хувь хэвлэж, хоёуланд нь гарын үсгээ зураарай.",
            "Нэгийг нь байгууллагын бичиг хэрэгт өгөөд, нөгөө дээр нь хүлээн авсан огноо, дугаарыг нь тэмдэглүүлээрэй. Цахимаар ч илгээж болно.",
            "Баримтынхаа эх хувийг өөртөө үлдээж, хуулбарыг нь хавсаргаарай.",
          ],
        }),
      ],
    },
  ],
  sample: samplesOf(form),
});
