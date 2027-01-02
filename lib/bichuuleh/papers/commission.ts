import { askChoice, askDate, paper, when, type Ctx, type Part } from "@/lib/bichuuleh/kit/assemble";
import { isDistrict, personLine, place, placeG, placeOf, story, tell } from "@/lib/bichuuleh/kit/paper";
import { ME, capital } from "@/lib/bichuuleh/kit/words";
import { docsPart, from, givenFact, kindPart, quoted, said, samplesOf, termFacts, termGrounds, type Form } from "@/lib/bichuuleh/papers/kinds/form";
import { isMoney, type Ask } from "@/lib/bichuuleh/papers/kinds/kind";
import { LABOUR } from "@/lib/bichuuleh/papers/kinds/labour";
import { dayMn, mntWords } from "@/lib/bichuuleh/text";

/**
 * Ажлын маргаанаар шүүхээс өмнө өгдөг гомдол: байгууллагын хөдөлмөрийн эрхийн маргаан таслах комисст, комиссгүй бол сум, дүүргийн гурван талт хороонд
 * (HT-154.2–154.7). Тусдаа төрөл биш: гомдлын багцад (lib/gomdol/v3/flow.ts) шаардах бичиг, нэхэмжлэлтэй нэг хариултаас угсарна.
 */
const HAS = "Тийм, комисстой";
const WENT = "Комиссоор орсон ч тохироогүй";
const NO_BODY = "Үгүй, комиссгүй";
const UNSURE = "Мэдэхгүй";
const form: Form = { kinds: [LABOUR], who: (c) => ({ me: ME, you: c.B, both: "Талууд", letter: false, court: false }) };
/** Комисс биш, гурван талт хороонд өгөх эсэх */
const committee = (c: Pick<Ctx, "is">) => c.is("jobBody", WENT, NO_BODY);

export const bodyPart: Part = {
  questions: [
    askChoice("jobBody", "Ажил дээр тань хөдөлмөрийн маргаан таслах комисс бий юү?", "Маргаан таслах комисс", [HAS, WENT, NO_BODY, UNSURE], {
      help: "20-оос дээш ажилтантай газар ийм комисстой байх ёстой. Хүний нөөцөөсөө асууж болно.",
    }),
    askDate("jobMinutes", "Комиссын тэмдэглэлийг хэзээ авсан бэ?", "Комиссын тэмдэглэл авсан өдөр", { showIf: [when("jobBody", WENT)] }),
  ],
  fields: (a) => ([WENT, NO_BODY].includes(a.jobBody ?? "") && a.at && !isDistrict(a.at) ? [{ key: "jobSoum", label: "Ажил олгогч аль суманд байдаг вэ?", placeholder: "Зуунмод" }] : []),
  relies: ["HT-154.1", "HT-155.1", "HT-156.1", "HT-156.2"],
};

const askText = (x: Ask): string | null => (isMoney(x) ? `${capital(x.what)} ${mntWords(x.sum)}ийг ${ME.d} олгох.` : (x.letter ?? null));

export const commission = paper({
  type: "petition",
  form: "letter",
  title: "ГОМДОЛ",
  roles: { a: "Гомдол гаргагч", b: "Ажил олгогч" },
  head: (c) => {
    const [at] = placeOf(c, "at");
    return {
      to: committee(c)
        ? `${isDistrict(at) ? placeG(at) : `${placeG(at)} ${c.field("jobSoum")} сумын`} хөдөлмөрийн эрхийн маргаан зохицуулах гурван талт хороонд`
        : "Ажил олгогчийн хөдөлмөрийн эрхийн маргаан таслах комисст",
      parties: [["Гомдол гаргагч", personLine(c, "a")], ["Ажил олгогч", personLine(c, "b", { rd: false, phone: !!c.details.b.phone.trim() })]],
    };
  },
  subject: (c) => LABOUR.subject(c),
  own: tell("Юу болсныг дарааллаар нь бичээрэй", "Хэзээ, хаана, хэн юу хийсэн, ажил олгогч юу гэж хариулсныг энгийн үгээр бичнэ. Дээрх хариултууд бичигт өөрөө орно, давтах хэрэггүй."),
  first: [kindPart(form, true, "Юуны тухай гомдол вэ?", "Гомдлын төрөл"), bodyPart, place("at", LABOUR.at!.label, "Ажил олгогчийн байршил", { help: LABOUR.at!.help })],
  sections: [
    {
      key: "facts",
      heading: "Болсон явдал",
      parts: [
        from(form, (k, c, w) => [
          ...k.facts(c, w).map((x) => ({ ...x, key: `fact_${x.key}` })),
          ...(c.is("jobBody", WENT) ? [{ key: "fact_minutes", text: `Маргааныг ажил олгогчийн хөдөлмөрийн эрхийн маргаан таслах комиссоор хэлэлцүүлсэн боловч талууд тохиролцоогүй. Би комиссын тэмдэглэлийг ${dayMn(c.get("jobMinutes"))} хүлээн авсан.` }] : []),
          ...givenFact(c, w),
        ]),
        story(),
        termFacts,
      ],
    },
    {
      key: "grounds",
      heading: "Хуулийн үндэслэл",
      parts: [
        from(form, (k, c, w) => [
          ...quoted(k.grounds(c, w)).map((x) => ({ ...x, key: `law_${x.key}` })),
          ...quoted([c.is("jobBody", WENT) ? { key: "law_right", text: "Иймд би гомдлоо гурван талт хороонд гаргаж байна.", law: ["HT-154.6"] } : { key: "law_right", text: "Иймд би энэ гомдлыг гаргаж байна.", law: ["HT-154.2"] }]),
        ]),
        termGrounds,
      ],
    },
    {
      key: "asks",
      heading: "Ажил олгогчоор биелүүлүүлэх шаардлага",
      numbered: true,
      parts: [from(form, (k, c, w) => k.asks(c, w).flatMap((x) => (askText(x) ? [{ key: x.key, text: askText(x)! }] : [])))],
    },
    {
      key: "requests",
      heading: "Хүсэлт",
      parts: [{ clauses: (c) => [{ key: "ask_hear", text: "Гомдлыг хүлээн авснаас хойш ажлын 10 өдрийн дотор намайг оролцуулан хэлэлцэж, хурлын товыг надад мэдэгдэнэ үү.", law: [c.is("jobBody", WENT) ? "HT-154.7" : "HT-154.3"] }] }],
    },
    { key: "docs", heading: "Хавсаргасан баримт бичиг", numbered: true, parts: [docsPart(form, (c) => (c.is("jobBody", WENT) ? ["Комиссын хуралдааны тэмдэглэлийн хуулбар"] : []))] },
    {
      key: "talk",
      heading: "",
      parts: [
        said(form, {
          explain: (_, t) => [
            t.is("jobBody", UNSURE)
              ? "Комисс байхгүй гэвэл хариултаа «Үгүй, комиссгүй» болгож засаарай. Тэгвэл гомдол сум, дүүргийн гурван талт хороонд хаяглагдана."
              : committee(t)
                ? "Гомдлыг ажил олгогчийн байгаа сум, дүүргийн гурван талт хороонд өгнө."
                : "Гомдлыг ажил олгогчийнхоо маргаан таслах комисст өгнө.",
            "Гомдлыг хүлээж авснаас хойш ажлын 10 өдрийн дотор хоёр талыг оролцуулж хэлэлцдэг. Тохиролцвол хоёулаа тэмдэглэлд гарын үсэг зурж, маргаан дуусна.",
            committee(t)
              ? "Тохиролцохгүй, эсвэл шийдвэрийг нь зөвшөөрөхгүй бол бичгийг нь аваад ажлын 10 өдрийн дотор шүүхэд нэхэмжлэл гаргана."
              : "Тохиролцохгүй бол комиссын тэмдэглэлийг аваад ажлын 10 өдрийн дотор сум, дүүргийн гурван талт хороонд хандана.",
          ],
          warn: (_, t) => [
            ...(t.is("jobBody", WENT) ? [{ text: "Комиссын тэмдэглэлийг авснаас хойш ажлын 10 өдрийн дотор гурван талт хороонд хандах ёстой.", law: "HT-154.6" }] : []),
            { text: "Гурван талт хорооны шийдвэр гарсны дараа ажлын 10 өдрийн дотор шүүхэд хандаагүй бол хоёр тал шийдвэрийг заавал биелүүлнэ.", law: "HT-154.9" },
          ],
          before: () => [
            "Гомдлоо хоёр хувь хэвлэж, хоёуланд нь гарын үсгээ зураарай.",
            "Нэгийг нь өгөөд, нөгөө дээр нь «Хүлээн авсан» гэж огноотой гарын үсэг зуруулаарай.",
            "Хуралд өөрөө, эсвэл төлөөлөгчөөрөө оролцоорой. Очиж чадахгүй бол тохирч болох нөхцөлөө хурлын өмнө бичгээр өгөөрэй.",
          ],
        }),
      ],
    },
  ],
  sample: { ...samplesOf(form), jobMinutes: "2026-12-20" },
});
