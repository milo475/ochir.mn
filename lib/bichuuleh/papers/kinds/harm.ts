import { YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askDate, askMoney, askSome, askYesNo, when } from "@/lib/bichuuleh/kit/assemble";
import { joined, type Ask, type Ground, type Kind, type Who } from "@/lib/bichuuleh/papers/kinds/kind";
import { dayMn, fromDayMn, mntWords } from "@/lib/bichuuleh/text";
import type { ClauseSource, DraftQuestion, Stop } from "@/lib/bichuuleh/types";

/** Эд зүйлээ буцааж авах, хохирол, гэмтэл, нэр төр */

// ───────────────────────── Эд зүйлээ буцааж авах ─────────────────────────

const HOUSE = "Байр, байшин, бусад үл хөдлөх хөрөнгө";
const MACHINE = "Машин, мотоцикл";
const ITEM = "Бусад эд зүйл, мал";
const HIRED = "Хөлсөлсөн хүн гэрээ нь дууссан ч өгөхгүй байна";
const LEASED = "Бизнест түрээслэгч гэрээ нь дууссан ч өгөхгүй байна";
const LENT = "Түр ашиглуулсан ч буцааж өгөхгүй байна";
const TAKEN = "Зөвшөөрөлгүй авсан, эзэлсэн";
const RUNNING = "Гэрээ нь дуусаагүй байна";
const OWNER = "Би өмчлөгч нь";
const HOLDER = "Өмчлөгч биш, эзэмшиж, ашиглаж байсан";

export const THING: Kind = {
  key: "thing",
  option: "Байр, машин, эд зүйлээ буцааж авмаар байна",
  group: "Байр, газар, хөрш",
  deal: true,
  hold: true,
  subject: (c) => (c.is("thingIs", HOUSE) ? "Үл хөдлөх хөрөнгийг чөлөөлүүлэх тухай" : "Эд хөрөнгийг буцаан гаргуулах тухай"),
  questions: [
    askChoice("thingIs", "Юугаа буцааж авах вэ?", "Буцааж авах зүйл", [HOUSE, MACHINE, ITEM]),
    askChoice("thingHow", "Нөгөө талд яагаад байгаа вэ?", "Нөгөө талд байгаа шалтгаан", [HIRED, LEASED, LENT, TAKEN, RUNNING], {
      help: "Амьдрах, хувийн хэрэгцээнд нь хөлслүүлсэн бол «Хөлсөлсөн хүн…», бизнес эрхлэхэд нь зориулж өгсөн бол «Бизнест түрээслэгч…» гэж сонгоорой.",
      stop: { is: RUNNING, message: "Гэрээ дуусаагүй байхад эд зүйлээ буцааж авахыг шаардах үндэслэлгүй. Эрт дуусгах бол эхлээд «Гэрээ цуцлах мэдэгдэл» хийж, хугацаа нь өнгөрсний дараа энэ бичгийг хийгээрэй." },
    }),
    askChoice("thingMine", "Тэр хөрөнгийн өмчлөгч нь хэн бэ?", "Өмчлөгч", [OWNER, HOLDER], { showIf: [when("thingHow", LENT, TAKEN)] }),
    askDate("thingSince", "Гэрээ хэзээ дууссан бэ?", "Гэрээ дууссан, авсан өдөр", {
      ask: (get) => (get("thingHow") === TAKEN ? { label: "Хэзээ авсан, эзэлсэн бэ?" } : get("thingHow") === LENT ? { label: "Хэзээ буцааж өгөх ёстой байсан бэ?" } : { label: "Гэрээ хэзээ дууссан бэ?" }),
    }),
    askYesNo("thingAsked", "Буцааж өгөхийг нь шаардсан уу?", "Шаардсан эсэх", { help: "Утсаар, зурвасаар хэлсэн бол «Тийм». Бичгээр шаардсан нь нотлоход амар." }),
    askMoney("thingPrice", "Одоо хэдэн төгрөгийн үнэтэй вэ?", "Хөрөнгийн үнэ", {
      example: "20 000 000",
      ask: (get) => (get("thingIs") === HOUSE ? { label: "Улсын бүртгэлд хэдэн төгрөгөөр бүртгэгдсэн бэ?", help: "Өмчлөх эрхийн гэрчилгээ, бүртгэлийн лавлагаанд бичсэн үнэ." } : { label: "Одоо хэдэн төгрөгийн үнэтэй вэ?", help: "Ижил зүйлийн зах зээлийн үнэ." }),
    }),
    askYesNo("thingLate", "Хоцроосон хугацааных нь хөлсийг бас авах уу?", "Хоцроосон хугацааны хөлс", { showIf: [when("thingHow", HIRED, LEASED)] }),
    askMoney("thingLateSum", "Хоцроосон хугацааны хөлс хэдэн төгрөг болсон бэ?", "Хоцроосон хөлсний дүн", { example: "1 500 000", showIf: [when("thingLate", YES)], help: "Гэрээ дууссанаас хойших бүтэн сарыг өмнөх сарын хөлсөөр, илүү гарсан хоногийг нэг хоногт ногдох хөлсөөр үржүүлж нэмнэ." }),
  ],
  sample: { thingSince: "2026-07-01", thingPrice: "20000000", thingLateSum: "1500000" },
  early: { thingAsked: { is: "Үгүй", message: "Шүүхэд хандахаас өмнө эд зүйлээ буцааж өгөхийг шаардсан байх ёстой. Эхлээд «Шаардах бичиг» өгөөд, өгөхгүй бол нэхэмжлэлээ гаргаарай." } },
  later: { thingAsked: { from: "Үгүй", to: "Тийм" } },
  fields: (a) => [
    a.thingIs === HOUSE
      ? { key: "thingWhat", label: "Хөрөнгийн хаяг, улсын бүртгэлийн дугаар", placeholder: "Баянгол дүүрэг, 3-р хороо, 15-р байр, 24 тоот, Ү-…" }
      : a.thingIs === MACHINE
        ? { key: "thingWhat", label: "Марк, загвар, улсын дугаар, арлын дугаар", placeholder: "Тоёота Приус 30, 1234 УБА, арлын дугаар …" }
        : { key: "thingWhat", label: "Буцааж авах эд зүйлс: нэр, тоо, онцлог шинж", placeholder: "Зөөврийн компьютер Dell Latitude, 1 ширхэг", multiline: true },
  ],
  asks: (c, { me, you }): Ask[] => [
    c.is("thingIs", HOUSE)
      ? { key: "thing", claim: `Дараах хөрөнгийг ${you.g} эзэмшлээс чөлөөлүүлж, ${me.d} буцаан өгүүлэх: ${joined(c, "thingWhat")}.`, letter: `Дараах хөрөнгийг чөлөөлж, ${me.d} буцааж өгөх: ${joined(c, "thingWhat")}.`, worth: c.num("thingPrice") }
      : { key: "thing", claim: `Дараах эд хөрөнгийг ${you.abl} гаргуулж, ${me.d} буцаан өгүүлэх: ${joined(c, "thingWhat")}.`, letter: `Дараах эд хөрөнгийг ${me.d} буцааж өгөх: ${joined(c, "thingWhat")}.`, worth: c.num("thingPrice") },
    ...(c.yes("thingLate") ? [{ key: "thingLate", what: "хоцроосон хугацааны хөлс", sum: c.num("thingLateSum") }] : []),
  ],
  facts: (c, { me, you, letter }) => [
    // Шаардах бичигт үйл баримт нь шаардлагаас өмнө бичигддэг: ямар хөрөнгө болохыг эхэлж нэрлэнэ
    ...(letter ? [{ key: "what", text: `${c.is("thingIs", HOUSE) ? "Үл хөдлөх хөрөнгө" : "Эд хөрөнгө"}: ${joined(c, "thingWhat")}.` }] : []),
    ...(c.is("thingHow", LENT, TAKEN) ? [{ key: "mine", text: c.is("thingMine", OWNER) ? `Шаардаж байгаа эд хөрөнгийн өмчлөгч нь ${me.n} мөн.` : `Шаардаж байгаа эд хөрөнгийг ${me.n} хууль ёсоор эзэмшиж байсан.` }] : []),
    {
      key: "how",
      text: c.is("thingHow", TAKEN)
        ? c.is("thingIs", HOUSE)
          ? `${you.N} эд хөрөнгийг ${fromDayMn(c.get("thingSince"))} эхлэн зөвшөөрөлгүйгээр эзэлж, ашиглаж байна.`
          : `${you.N} эд хөрөнгийг ${dayMn(c.get("thingSince"))} зөвшөөрөлгүйгээр авсан бөгөөд одоо ч эзэмшиж байна.`
        : c.is("thingHow", LENT)
          ? `${me.N} эд хөрөнгийг ${you.d} түр ашиглуулахаар өгсөн. ${you.N} түүнийг ${dayMn(c.get("thingSince"))} буцааж өгөх ёстой байсан.`
          : `${me.N} эд хөрөнгийг ${you.d} ${c.is("thingHow", LEASED) ? "түрээслүүлсэн" : "хөлслүүлсэн"}. Гэрээ ${dayMn(c.get("thingSince"))} дуусгавар болсон.`,
    },
    { key: "asked", text: c.yes("thingAsked") ? `${me.N} эд хөрөнгийг буцааж өгөхийг шаардсан боловч ${you.n} өгөөгүй байна.` : `${you.N} эд хөрөнгийг одоог хүртэл буцааж өгөөгүй байна.` },
  ],
  grounds: (c, { me, you, letter }): Ground[] =>
    c.is("thingHow", HIRED, LEASED)
      ? [
          { key: "over", text: `Гэрээ дуусгавар болсон тул ${you.n} эд хөрөнгийг буцааж өгөх үүрэгтэй.`, law: [c.is("thingHow", LEASED) ? "326.1" : "295.1"] },
          ...(c.yes("thingLate") ? [{ key: "late", text: `Иймд ${me.n} хоцроосон хугацааны хөлсийг шаардаж байна.`, law: [c.is("thingHow", LEASED) ? "326.2" : "295.4"] }] : []),
        ]
      : c.is("thingMine", OWNER)
        ? [
            { key: "owner", text: `${you.N} эд хөрөнгийг эзэмших эрхгүй тул ${me.n} өмчлөгчийн хувьд буцаан шаардаж байна.`, law: ["106.1"] },
            ...(letter ? [] : [{ key: "court", text: `Шаардлага гаргасны дараа ч ${you.n} зөрчлийг арилгаагүй байна.`, law: ["106.3"] }]),
          ]
        : [{ key: "holder", text: `${me.N} эд хөрөнгийг хууль ёсоор эзэмшиж байсан тул буцаан шаардах эрхтэй.`, law: ["90.1", "90.2"] }],
  docs: [
    { option: "Өмчлөх эрхийн гэрчилгээ, машины гэрчилгээ", text: "Өмчлөх эрхийн гэрчилгээ, тээврийн хэрэгслийн гэрчилгээний хуулбар" },
    { option: "Гэрээ", text: "Гэрээний хуулбар" },
    { option: "Хүлээлгэн өгсөн акт", text: "Хүлээлгэн өгсөн актын хуулбар" },
    { option: "Худалдаж авсан баримт", text: "Худалдаж авсан баримт" },
    { option: "Зураг, бичлэг", text: "Зураг, бичлэг" },
    { option: "Зурвас, чат", text: "Зурвас, чатын хэвлэмэл хуулбар" },
    { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт" },
  ],
  venue: (get) => (get("thingIs") === HOUSE ? "estate" : "defendant"),
  explain: (t) => [
    ...(t.is("thingHow", TAKEN) ? ["Эд зүйлийг тань хулгайлсан, хүчээр авсан бол цагдаад бас мэдэгдээрэй."] : []),
    ...(t.is("thingIs", HOUSE) ? ["Байранд байгаа хүнийг өөрөө хүчээр гаргаж, цоожийг нь сольж болохгүй. Шүүхийн шийдвэрийг шийдвэр гүйцэтгэгч биелүүлнэ."] : []),
  ],
  warn: (t) => [...(t.is("thingMine", HOLDER) && t.is("thingHow", LENT, TAKEN) ? [{ text: "Өмчлөгч биш бол эзэмшлээсээ алдсан эд зүйлээ гурван жилийн дотор шаардах ёстой.", law: "90.2" }] : [])],
  relies: ["106.3", "295.1", "326.1"],
};

// ───────────────────────── Хохирол, гэмтэлд нийтлэг ─────────────────────────

const PERSON = "Насанд хүрсэн хүн өөрөө";
const CHILD = "14 нас хүрээгүй хүүхэд";
const TEEN = "14–18 насны хүүхэд";
const WORKER = "Ажлаа хийж байсан ажилтан";
const FIRM = "Компани, байгууллага";
const NO_CASE = "Үгүй";
const FINED = "Зөрчлөөр шийтгэсэн";
const CONVICTED = "Эрүүгийн хэргээр шүүх шийдсэн";
const OPEN_CASE = "Эрүүгийн хэрэг нь шийдэгдээгүй байна";

const whoAsk = (id: string, from: string, ...is: string[]): DraftQuestion => askChoice(id, "Хэн учруулсан бэ?", "Учруулсан хүн", [PERSON, CHILD, TEEN, WORKER, FIRM], { showIf: [when(from, ...is)] });
const policeAsk = (id: string): DraftQuestion => askChoice(id, "Цагдаа, шүүх үүнийг шийдсэн үү?", "Цагдаа, шүүхийн шийдвэр", [NO_CASE, FINED, CONVICTED, OPEN_CASE], { help: "Эрүүгийн хэрэг үү, зөрчил үү гэдгийг цагдаагаас асууж болно. Зөрчил нь шийдэгдээгүй бол «Үгүй» гэж сонгоно. Эрүүгийн хэргийн шүүх хохирлыг тань бас шийдсэн бол түүнийг дахин нэхэмжлэх боломжгүй, зөвхөн шийдээгүй үлдсэн хохирлоо энд бичнэ." });
const openCase: Stop = { is: OPEN_CASE, message: "Эрүүгийн хэрэг шийдэгдээгүй байхад хохирлын нэхэмжлэлийг иргэний шүүх хэлэлцдэггүй. Хохирлоо тэр хэрэгт нь хамт шийдүүлэхээр мөрдөгч, прокурорт нэхэмжлэлээ гаргаарай." };

type C = { get(id: string): string };
/** Үйл баримтад: гэм хорыг учруулсан хүн. Хүүхэд, ажилтны учруулсныг нөгөө тал нь хариуцдаг тул өөрсдийг нь нэрлэнэ */
const doer = (c: C, id: string, { you }: Who): string =>
  [CHILD, TEEN].includes(c.get(id)) ? `${you.g} хууль ёсоор төлөөлдөг хүүхэд` : c.get(id) === WORKER ? `${you.g} ажилтан ажил үүргээ гүйцэтгэх явцдаа` : you.n;
/** Хэн хариуцах вэ */
const whoGround = (c: C, id: string, { you }: Who): Ground[] =>
  c.get(id) === CHILD
    ? [{ key: "parent", text: `${you.N} гэм хор учруулсан хүүхдийн хууль ёсны төлөөлөгч тул хохирлыг арилгах үүрэгтэй.`, law: ["503.1"] }]
    : c.get(id) === TEEN
      ? [{ key: "parent", text: `Гэм хор учруулсан хүүхдийн өөрийнх нь орлого, хөрөнгө хохирлыг нөхөхөд хүрэлцэхгүй бол дутсан хэсгийг ${you.n} нөхөх үүрэгтэй.`, law: ["503.5"] }]
      : c.get(id) === WORKER
        ? [{ key: "employer", text: `Гэм хорыг ${you.g} ажилтан ажил үүргээ гүйцэтгэх явцад учруулсан тул ${you.n} ажил олгогчийн хувьд хариуцна.`, law: ["498.1"] }]
        : [];
const policeFact = (c: C, id: string): ClauseSource[] => (c.get(id) === FINED ? [{ key: "police", text: "Энэ хохирлыг учруулсан үйлдэлд зөрчлийн хэргээр шийтгэл оногдуулсан." }] : c.get(id) === CONVICTED ? [{ key: "police", text: "Энэ хохирлыг учруулсан хэргийг эрүүгийн хэргийн шүүх хянан шийдвэрлэсэн." }] : []);
const policeGround = (c: C, id: string, w: Who): Ground[] => (c.get(id) === CONVICTED && !w.letter ? [{ key: "separate", text: "Энэ хохирлыг эрүүгийн хэрэгтэй хамт шийдвэрлээгүй байна.", law: ["IHSH-17.2"] }] : []);
const crimeFree = (id: string) => (c: C) => (c.get(id) === CONVICTED ? { why: "Гэмт хэргийн хохирлын нэхэмжлэл тул улсын тэмдэгтийн хураамж төлөхгүй.", law: "L515-41.1.7" } : null);
const whoTell = (c: C, id: string): string[] =>
  [CHILD, TEEN].includes(c.get(id))
    ? ["Бичигт хүүхдийн өөрийнх нь биш, эцэг, эх, асран хамгаалагчийнх нь нэр, хаягийг нөгөө тал болгож бичээрэй."]
    : c.get(id) === WORKER
      ? ["Бичигт ажилтны биш, түүнийг ажиллуулж байгаа компани, хүний нэр, хаягийг нөгөө тал болгож бичээрэй."]
      : [];
const DRIVER = "Бичигт тэр үед машиныг эзэмшиж байсан хүн, компанийн нэр, хаягийг нөгөө тал болгож бичнэ. Машины өмчлөгч нь жолоочийг өөрөө томилсон, эсвэл машинаа түүнд өөрөө өгсөн бол өмчлөгчийг нь бичээрэй.";
const BEAST_STOP = (id: string) => askYesNo(id, "Эзэн нь амьтнаа санаатай, эсвэл илт болгоомжгүй тавьсан уу?", "Эзний буруу", {
  help: "Жишээ нь, уяагүй нохойгоо гудамжинд тавьсан.",
  stop: { is: "Үгүй", message: "Гэрийн тэжээвэр амьтны учруулсан хохирлыг эзэн нь зөвхөн санаатай, эсвэл илт болгоомжгүй байсан үед хариуцдаг. Тийм биш бол шаардлага гаргах үндэслэлгүй." },
});
const HARM_DOCS = [
  { option: "Гэмтэл, хохирлын зураг, бичлэг", text: "Гэмтэл, хохирлыг харуулсан зураг, бичлэг" },
  { option: "Цагдаагийн тодорхойлолт, шийдвэр", text: "Цагдаагийн байгууллагын тодорхойлолт, шийдвэрийн хуулбар" },
  { option: "Шүүхийн шийдвэр", text: "Шүүхийн шийдвэрийн хуулбар" },
];

// ───────────────────────── Эд хөрөнгийн хохирол ─────────────────────────

const CRASH = "Машин мөргөсөн";
const FLOOD = "Ус алдсан, гал гарсан";
const BROKEN = "Эвдсэн, гэмтээсэн, устгасан";
const BEAST = "Нохой, мал, бусад амьтан";
const WIRE = "Цахилгаан, хий, барилгын эвдрэл";

export const DAMAGE: Kind = {
  key: "harm",
  option: "Эд зүйлд маань хохирол учруулсан",
  group: "Хохирол, хувийн эрх",
  hold: true,
  subject: () => "Эд хөрөнгөд учруулсан хохирлыг гаргуулах тухай",
  questions: [
    askChoice("harmHow", "Хохирол юунаас болсон бэ?", "Хохирлын шалтгаан", [CRASH, FLOOD, BROKEN, BEAST, WIRE]),
    BEAST_STOP("harmBeast"),
    askDate("harmOn", "Хэзээ болсон бэ?", "Хохирол учирсан өдөр"),
    whoAsk("harmWho", "harmHow", FLOOD, BROKEN),
    askMoney("harmSum", "Хохирлоо нөхүүлэхэд хэдэн төгрөг авах вэ?", "Хохирлын дүн", { example: "1 800 000", help: "Засварын зардал, эсвэл ижил зүйлийн үнэ. Даатгалаас, нөгөө талаас авсан мөнгөө хасаж бичнэ." }),
    askYesNo("harmLost", "Үүнээс болж алдсан орлогоо бас авах уу?", "Алдсан орлого", { help: "Жишээ нь, машинаа засуулж байх хооронд хийж чадаагүй ажлын орлого. Баримтаар нотлох хэрэгтэй." }),
    askMoney("harmLostSum", "Хэдэн төгрөгийн орлого алдсан бэ?", "Алдсан орлогын дүн", { example: "600 000", showIf: [when("harmLost", YES)] }),
    policeAsk("harmPolice"),
  ].map((q) => (q.id === "harmBeast" ? { ...q, showIf: [when("harmHow", BEAST)] } : q)),
  sample: { harmOn: "2026-10-12", harmSum: "1800000", harmLostSum: "600000" },
  early: { harmPolice: openCase },
  asks: (c) => [{ key: "harm", what: "эд хөрөнгөд учирсан хохирол", sum: c.num("harmSum") }, ...(c.yes("harmLost") ? [{ key: "harmLost", what: "алдсан орлого", sum: c.num("harmLostSum") }] : [])],
  facts: (c, w) => [
    {
      key: "harm",
      text: `${dayMn(c.get("harmOn"))} ${
        c.is("harmHow", CRASH) ? `${w.you.g} эзэмшлийн тээврийн хэрэгсэл ${w.me.g} эд хөрөнгийг мөргөж гэмтээсэн`
        : c.is("harmHow", BEAST) ? `${w.you.g} эзэмшлийн амьтан ${w.me.g} эд хөрөнгөд хохирол учруулсан`
        : c.is("harmHow", WIRE) ? `${w.you.g} хариуцаж байгаа барилга, шугам, байгууламжийн улмаас ${w.me.g} эд хөрөнгөд хохирол учирсан`
        : c.is("harmHow", FLOOD) ? `ус алдсан, эсхүл гал гарсны улмаас ${w.me.g} эд хөрөнгөд хохирол учирсан. Хохирлыг ${doer(c, "harmWho", w)} учруулсан`
        : `${doer(c, "harmWho", w)} ${w.me.g} эд хөрөнгийг эвдэж, гэмтээж, хохирол учруулсан`
      }.`,
    },
    ...(c.is("harmHow", BEAST) ? [{ key: "beast", text: `${w.you.N} амьтнаа санаатай, эсхүл илт болгоомжгүй тавьсан.` }] : []),
    { key: "sum", text: `Хохирлыг нөхөхөд ${mntWords(c.num("harmSum"))} шаардлагатай.${c.yes("harmLost") ? ` Үүнээс гадна ${w.me.n} ${mntWords(c.num("harmLostSum"))}ийн орлого алдсан.` : ""}` },
    ...policeFact(c, "harmPolice"),
  ],
  grounds: (c, w): Ground[] => [
    c.is("harmHow", CRASH)
      ? { key: "cause", text: `${w.you.N} тээврийн хэрэгслийн эзэмшигчийн хувьд хохирлыг нөхөн төлөх үүрэгтэй.`, law: ["499.1"] }
      : c.is("harmHow", BEAST)
        ? { key: "cause", text: `Хохирол нь ${w.you.g} санаатай, эсхүл илт болгоомжгүй үйлдлээс болсон тул ${w.you.n} хариуцна.`, law: ["501.2"] }
        : c.is("harmHow", WIRE)
          ? { key: "cause", text: `${w.you.N} аюултай зүйлийн өмчлөгч, эзэмшигч, эсхүл ийм үйл ажиллагаа явуулдаг этгээдийн хувьд хохирлыг хариуцна.`, law: ["502.1"] }
          : { key: "cause", text: "Энэ хохирол хууль бус үйлдлийн улмаас учирсан.", law: ["497.1"] },
    ...(c.is("harmHow", FLOOD, BROKEN) ? whoGround(c, "harmWho", w) : []),
    { key: "repair", text: `Иймд ${w.me.n} хохирлоо мөнгөөр нөхөн төлүүлэхийг шаардаж байна.`, law: ["510.1"] },
    ...(c.yes("harmLost") ? [{ key: "lost", text: `${w.me.N} энэ хохирлын улмаас олох ёстой байсан орлогоо олж чадаагүй.`, law: ["229.1"] }] : []),
    ...policeGround(c, "harmPolice", w),
  ],
  docs: [...HARM_DOCS, { option: "Засварын зардлын баримт, үнийн санал", text: "Засварын зардлын баримт, үнийн санал" }, { option: "Үнэлгээний дүгнэлт", text: "Хохирлын үнэлгээний дүгнэлт" }, { option: "Гэрчийн нэр, утас", text: "Гэрчүүдийн жагсаалт" }, { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт" }],
  venue: () => "defendant",
  quick: () => true,
  free: crimeFree("harmPolice"),
  explain: (t) => [...(t.is("harmHow", CRASH) ? [DRIVER] : []), ...(t.is("harmHow", FLOOD, BROKEN) ? whoTell(t, "harmWho") : [])],
  warn: () => [{ text: "Эд хөрөнгийн хохирлын шаардлагыг таван жилийн дотор гаргах ёстой. Хугацаа өнгөрсөн бол нөгөө тал төлөхөөс татгалзах эрхтэй болдог.", law: "75.2.4" }],
  relies: ["82.1", "499.4", "501.2", "IHSH-17.1", "IHSH-17.3", "IHSH-65.1.8"],
};

// ───────────────────────── Биед учирсан гэмтэл ─────────────────────────

const HIT = "Машин мөргөсөн, авто осол";
const BEATEN = "Зодсон, цохисон";
const BITTEN = "Нохой хазсан, мал, амьтнаас болсон";
const ELSE = "Бусад шалтгаан";
const ME_HURT = "Би өөрөө";
const KID_HURT = "16 нас хүрээгүй хүүхэд маань";
const TEEN_HURT = "16, 17 настай хүүхэд маань";
const CURE = "Эмчилгээний зардал";
const WAGE = "Авч чадаагүй цалин, орлого";
const MORAL = "Сэтгэл санааны хохирол";

export const INJURY: Kind = {
  key: "hurt",
  option: "Биед маань гэмтэл учруулсан",
  group: "Хохирол, хувийн эрх",
  hold: true,
  subject: () => "Эрүүл мэндэд учруулсан хохирлыг гаргуулах тухай",
  questions: [
    askChoice("hurtWhom", "Хэн гэмтсэн бэ?", "Гэмтсэн хүн", [ME_HURT, KID_HURT, TEEN_HURT]),
    askChoice("hurtHow", "Гэмтэл юунаас болсон бэ?", "Гэмтлийн шалтгаан", [HIT, BEATEN, BITTEN, ELSE], { help: "Ажил дээрээ осолдсон бол «Ажил олгогчтойгоо маргаж байна» гэсэн төрлийг сонгоорой." }),
    { ...BEAST_STOP("hurtBeast"), showIf: [when("hurtHow", BITTEN)] },
    askDate("hurtOn", "Хэзээ болсон бэ?", "Гэмтсэн өдөр"),
    whoAsk("hurtWho", "hurtHow", BEATEN, ELSE),
    askSome("hurtWants", "Юуны мөнгө авах вэ?", "Гаргуулах мөнгө", [CURE, WAGE, MORAL]),
    askMoney("hurtCure", "Эмчилгээ, эм, сувилгаанд хэдэн төгрөг зарцуулсан бэ?", "Эмчилгээний зардал", { example: "850 000", showIf: [when("hurtWants", CURE)], help: "Баримттай зардлаа нэмнэ. Даатгалаас, нөгөө талаас авсан мөнгөө хасна." }),
    askMoney("hurtWage", "Гэмтлээс болж хэдэн төгрөгийн цалин, орлого аваагүй вэ?", "Аваагүй цалин, орлого", { example: "1 200 000", showIf: [when("hurtWants", WAGE)] }),
    askMoney("hurtMoral", "Сэтгэл санааны хохиролд хэдэн төгрөг шаардах вэ?", "Сэтгэл санааны хохирол", { example: "3 000 000", showIf: [when("hurtWants", MORAL)], help: "Та дүнгээ бичнэ, эцсийн хэмжээг шүүх тогтооно." }),
    policeAsk("hurtPolice"),
  ],
  sample: { hurtOn: "2026-10-12", hurtCure: "850000", hurtWage: "1200000", hurtMoral: "3000000" },
  early: { hurtPolice: openCase },
  fields: (a) => (a.hurtWhom === KID_HURT || a.hurtWhom === TEEN_HURT ? [{ key: "hurtKid", label: "Гэмтсэн хүүхдийн овог, нэр, төрсөн огноо", placeholder: "Болдын Тэмүүлэн, 2016-05-12" }] : []),
  asks: (c) => [
    ...(c.has("hurtWants", CURE) ? [{ key: "hurtCure", what: "эмчилгээ, сувилгааны зардал", sum: c.num("hurtCure") }] : []),
    ...(c.has("hurtWants", WAGE) ? [{ key: "hurtWage", what: "дутуу авсан цалин хөлс, орлого", sum: c.num("hurtWage") }] : []),
    ...(c.has("hurtWants", MORAL) ? [{ key: "hurtMoral", what: "сэтгэцэд учирсан хор уршгийн нөхөн төлбөр", sum: c.num("hurtMoral") }] : []),
  ],
  facts: (c, w) => {
    const { me, you } = w;
    const kid = c.is("hurtWhom", KID_HURT, TEEN_HURT);
    const whose = kid ? "хохирогч хүүхдийн" : me.g;
    const lost = [
      ...(c.has("hurtWants", CURE) ? [`${me.N} ${kid ? "хүүхдийн эмчилгээ, сувилгаанд" : "эмчилгээ, сувилгаандаа"} ${mntWords(c.num("hurtCure"))} зарцуулсан.`] : []),
      ...(c.has("hurtWants", WAGE) ? [`${kid ? "Хүүхэд" : me.N} гэмтлээс болж ${mntWords(c.num("hurtWage"))}ийн цалин хөлс, орлого дутуу авсан.`] : []),
      ...(c.has("hurtWants", MORAL) ? [`Гэмтлээс болж ${kid ? "хүүхдийн" : me.g} сэтгэцэд хор уршиг учирсан гэж ${me.n} үзэж байна.`] : []),
    ];
    return [
      ...(kid ? [{ key: "kid", text: `Хохирогч нь ${me.g} насанд хүрээгүй хүүхэд ${c.field("hurtKid")} бөгөөд ${me.n} түүнийг хууль ёсоор төлөөлж байна.` }] : []),
      { key: "hurt", text: `${dayMn(c.get("hurtOn"))} ${
          c.is("hurtHow", HIT) ? `${you.g} эзэмшлийн тээврийн хэрэгслийн улмаас ${whose} биед гэмтэл учирсан`
          : c.is("hurtHow", BITTEN) ? `${you.g} эзэмшлийн амьтны улмаас ${whose} биед гэмтэл учирсан`
          : c.is("hurtHow", BEATEN) ? `${doer(c, "hurtWho", w)} ${kid ? "хохирогч хүүхдийг" : me.acc} зодож, цохин, биед нь гэмтэл учруулсан`
          : `${doer(c, "hurtWho", w)} хууль бус үйлдлээр ${whose} биед гэмтэл учруулсан`
        }.` },
      ...(c.is("hurtHow", BITTEN) ? [{ key: "beast", text: `${you.N} амьтнаа санаатай, эсхүл илт болгоомжгүй тавьсан.` }] : []),
      ...(lost.length ? [{ key: "lost", text: lost.join(" ") }] : []),
      ...policeFact(c, "hurtPolice"),
    ];
  },
  grounds: (c, w): Ground[] => [
    c.is("hurtHow", HIT)
      ? { key: "cause", text: `${w.you.N} тээврийн хэрэгслийн эзэмшигчийн хувьд хохирлыг нөхөн төлөх үүрэгтэй.`, law: ["499.1"] }
      : c.is("hurtHow", BITTEN)
        ? { key: "cause", text: `${w.you.N} амьтны өмчлөгч, эзэмшигчийн хувьд энэ гэм хорыг хариуцна.`, law: ["501.1", "501.2"] }
        : { key: "cause", text: "Энэ гэмтэл хууль бус үйлдлийн улмаас учирсан.", law: ["497.1"] },
    ...(c.is("hurtHow", BEATEN, ELSE) ? whoGround(c, "hurtWho", w) : []),
    ...(c.has("hurtWants", CURE) || c.has("hurtWants", WAGE) ? [{ key: "cost", text: `Иймд ${w.you.n} гэмтлээс үүссэн зардал, дутуу авсан орлогыг төлөх үүрэгтэй.`, law: c.is("hurtWhom", KID_HURT) ? ["505.1", ...(c.has("hurtWants", CURE) ? ["506.1"] : []), ...(c.has("hurtWants", WAGE) ? ["506.3"] : [])] : ["505.1"] }] : []),
    ...(c.has("hurtWants", MORAL) ? [{ key: "moral", text: `Иймд ${w.you.n} сэтгэцэд учирсан хор уршгийг мөнгөөр арилгах үүрэгтэй.`, law: ["230.2", "511.3"] }] : []),
    ...policeGround(c, "hurtPolice", w),
  ],
  docs: [...HARM_DOCS, { option: "Эмнэлгийн бичиг, оношлогоо", text: "Эмнэлгийн магадалгаа, оношлогооны бичгийн хуулбар" }, { option: "Эмчилгээ, эмийн төлбөрийн баримт", text: "Эмчилгээ, эмийн төлбөрийн баримт" }, { option: "Ажлын газрын тодорхойлолт, цалингийн баримт", text: "Ажлын газрын тодорхойлолт, цалингийн баримт" }, { option: "Гэрчийн нэр, утас", text: "Гэрчүүдийн жагсаалт" }, { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт" }],
  venue: () => "mine",
  quick: () => true,
  free: crimeFree("hurtPolice"),
  requests: (c) => (c.has("hurtWants", MORAL) ? [{ key: "expert", text: "Сэтгэцэд учирсан хор уршгийг тогтоолгохоор шинжээч томилж, дүгнэлт гаргуулж өгнө үү.", law: ["IHSH-38.6"] }] : []),
  explain: (t) => [
    ...(t.is("hurtHow", HIT) ? [DRIVER] : []),
    ...(t.is("hurtHow", BEATEN, ELSE) ? whoTell(t, "hurtWho") : []),
    ...(t.is("hurtHow", BEATEN) && !t.is("hurtPolice", CONVICTED, FINED) ? ["Зодуулсан бол цагдаад мэдэгдэж, эмнэлэгт үзүүлээрэй. Тэдний бичиг нотлох баримт болно."] : []),
    ...(t.has("hurtWants", MORAL) ? ["Сэтгэл санааны хохирлын хэмжээг шүүх тогтооно. Таны бичсэн дүнгээс бага гарч болно."] : []),
  ],
  relies: ["18.1", "499.4", "505.2", "75.1", "IHSH-15.1", "IHSH-17.1", "IHSH-17.3", "IHSH-65.1.8"],
};

// ───────────────────────── Нэр төр, хувийн нууц ─────────────────────────

const FALSE = "Худал мэдээ, гүтгэлэг";
const SECRET = "Хувийн нууц";
const DENY = "Няцаалт хийлгэх";
const ERASE = "Устгуулах";
const PAY = "Мөнгөн нөхөн төлбөр авах";
/** Шаардлагад бичигддэг хуулийн нэр томьёоны тайлбар (IH-511): зураг, эмнэлгийн нууц, бүтээлийн маргаанд ч хэрэглэнэ */
export const IMMATERIAL = "Бичигт байгаа «эдийн бус гэм хор» гэдэг нь эд хөрөнгөд биш, хүний нэр төр, сэтгэл санаа зэрэгт учирсан хохирол юм.";
const wants = (c: C) => (c.get("nameWhat") === FALSE ? "nameWants" : "nameWantsOff");

export const HONOUR: Kind = {
  key: "name",
  option: "Нэр төрд маань халдсан, худал мэдээ тараасан",
  group: "Хохирол, хувийн эрх",
  subject: (c) => (c.is("nameWhat", FALSE) ? "Нэр төр, алдар хүндийг сэргээлгэх тухай" : "Хувийн нууцад халдсаны гэм хорыг арилгуулах тухай"),
  questions: [
    askChoice("nameWhat", "Юу тараасан бэ?", "Тараасан зүйл", [FALSE, SECRET], { help: "Зураг, бичлэг, утас, хаяг, регистрийн дугаар зэрэг мэдээллийг тань тараасан бол «Зураг, хувийн мэдээллийг минь зөвшөөрөлгүй ашигласан» гэсэн төрлийг, эмнэлэг өвчний нууцыг тань задруулсан бол «Эмнэлгийн тусламжаас болж хохирсон» гэсэн төрлийг сонгоорой." }),
    askDate("nameOn", "Хэзээ тараасан бэ?", "Тараасан өдөр"),
    askSome("nameWants", "Юу хийлгэх вэ?", "Шаардлага", [DENY, PAY], { showIf: [when("nameWhat", FALSE)], help: "Няцаалт гэдэг нь худал мэдээгээ тараасан хэлбэрээрээ буцаан залруулах юм." }),
    askSome("nameWantsOff", "Юу хийлгэх вэ?", "Шаардлага", [ERASE, PAY], { showIf: [when("nameWhat", SECRET)] }),
    askMoney("nameSum", "Хэдэн төгрөгийн нөхөн төлбөр шаардах вэ?", "Нөхөн төлбөр", { example: "5 000 000", showIf: [when("nameWants", PAY)], help: "Та дүнгээ бичнэ, эцсийн хэмжээг шүүх тогтооно." }),
    askMoney("nameSumOff", "Хэдэн төгрөгийн нөхөн төлбөр шаардах вэ?", "Нөхөн төлбөр", { example: "5 000 000", showIf: [when("nameWantsOff", PAY)], help: "Та дүнгээ бичнэ, эцсийн хэмжээг шүүх тогтооно." }),
  ],
  sample: { nameOn: "2026-11-02", nameSum: "5000000", nameSumOff: "5000000" },
  fields: (a) => [
    a.nameWhat === FALSE
      ? { key: "nameWords", label: "Тараасан худал үг, мэдээг үгчлэн бичнэ үү", placeholder: "Миний тухай «…» гэж бичсэн", multiline: true }
      : { key: "nameWords", label: "Ямар нууц тараасан бэ?", placeholder: "Хувийн захидал, гэр бүлийн нууц", multiline: true },
    { key: "nameLink", label: "Хаана тараасан бэ? (хуудас, сувгийн нэр, холбоос)", placeholder: "Фэйсбүүк хуудас …, холбоос …" },
  ],
  asks: (c, { you }): Ask[] => [
    ...(c.has("nameWants", DENY) ? [{ key: "deny", claim: `Дараах мэдээг ${you.g} тараасан хэлбэр, хэрэгслээр нь няцаалгах: ${joined(c, "nameWords")}.`, letter: `Дараах мэдээг тараасан хэлбэр, хэрэгслээрээ няцаах: ${joined(c, "nameWords")}.` }] : []),
    ...(c.has("nameWantsOff", ERASE) ? [{ key: "erase", claim: `Тараасан мэдээллийг ${you.ins} устгуулж, цаашид тараахыг нь хориглох.`, letter: "Тараасан мэдээллээ устгаж, цаашид тараахгүй байх." }] : []),
    ...(c.has(wants(c), PAY) ? [{ key: "namePay", what: "эдийн бус гэм хорын нөхөн төлбөр", sum: c.num(c.is("nameWhat", FALSE) ? "nameSum" : "nameSumOff") }] : []),
  ],
  facts: (c, { me, you }) => [
    { key: "spread", text: `${you.N} ${me.g} ${c.is("nameWhat", FALSE) ? "нэр төр, алдар хүндийг гутаасан мэдээг" : "хувийн нууцад хамаарах мэдээллийг"} ${dayMn(c.get("nameOn"))} тараасан. Тараасан газар: ${c.field("nameLink")}.` },
    { key: "words", text: `Тараасан зүйл: ${joined(c, "nameWords")}.` },
    { key: "wrong", text: c.is("nameWhat", FALSE) ? "Энэ мэдээ бодит байдалд нийцэхгүй." : `${me.N} үүнийг тараахыг зөвшөөрөөгүй.` },
  ],
  grounds: (c, { me, you }): Ground[] => [
    ...(c.is("nameWhat", FALSE)
      ? [{ key: "false", text: `${you.N} мэдээгээ үнэн болохыг нотлох үүрэгтэй бөгөөд нотолж чадахгүй бол няцаах үүрэгтэй.`, law: ["21.2"] }]
      : [{ key: "private", text: `Иймд ${me.n} учирсан гэм хорыг арилгуулахаар шаардаж байна.`, law: ["21.4", "21.9"] }]),
    ...(c.has(wants(c), PAY) ? [{ key: "pay", text: `Иймд ${you.n} эдийн бус гэм хорыг мөнгөөр арилгах үүрэгтэй.`, law: c.is("nameWhat", FALSE) ? ["511.1", "511.2"] : ["511.6"] }] : []),
  ],
  docs: [
    { option: "Нийтлэл, зурвасын дэлгэцийн зураг", text: "Нийтлэл, зурвасын дэлгэцийн зургийн хэвлэмэл хуулбар" },
    { option: "Бичлэг, дүрсний файл", text: "Бичлэг, дүрсний файл" },
    { option: "Нотариатаар гэрчлүүлсэн цахим хуудас", text: "Нотариатаар гэрчлүүлсэн цахим хуудасны хуулбар" },
    { option: "Мэдээ худал болохыг харуулах баримт", text: "Мэдээ бодит байдалд нийцэхгүйг харуулах баримт" },
    { option: "Гэрчийн нэр, утас", text: "Гэрчүүдийн жагсаалт" },
    { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт" },
  ],
  venue: () => "defendant",
  explain: (t) => [
    ...(t.is("nameWhat", FALSE) ? ["Мэдээ үнэн гэдгийг тараасан хүн нь нотлох ёстой. Харин нөгөө тал үүнийг тараасан гэдгийг, мөн худал гэж үзэх шалтгаанаа та харуулна."] : []),
    "Тараасан хуудас, зурвасыг устгахаас нь өмнө дэлгэцийн зургийг огноо, холбоостой нь хадгалаарай.",
    ...(t.has(wants(t), PAY) ? [IMMATERIAL] : []),
  ],
  warn: () => [{ text: "Мөнгөн нөхөн төлбөрийн хэмжээг шүүх тараасан хэрэгсэл, тарсан хүрээ, танд учирсан үр дагаврыг харж тогтооно.", law: "511.2" }],
  relies: ["21.2", "74.2"],
};
