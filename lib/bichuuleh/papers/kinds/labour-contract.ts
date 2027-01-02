import { NO, YES } from "@/lib/bichuuleh/contracts/common";
import { askChoice, askDate, askMoney, askSome, askYesNo, when, type Ctx } from "@/lib/bichuuleh/kit/assemble";
import { picked } from "@/lib/bichuuleh/multi";
import type { Get } from "@/lib/bichuuleh/papers/kinds/kind";
import { HARASSED, gone, heard, left, stays, wantsOf, works, type Topic } from "@/lib/bichuuleh/papers/kinds/labour-topic";
import { dayMn, fromDayMn, mntWords, untilDayMn } from "@/lib/bichuuleh/text";

/** Гэрээгүй ажилласан (HT-41, 48), нийгмийн даатгалын шимтгэл төлөөгүй (HT-43.2.7, L16760148379551-21, 24) */

// ───────────────────────── Хөдөлмөрийн гэрээ ─────────────────────────

const PAPER_WANT = "Гэрээ хийлгэх, ажилласнаа тогтоолгох";
const NO_PAPER = "Бичгээр гэрээ хийгээгүй";
const OTHER_DEAL = "Хөлсөөр ажиллах, ажил гүйцэтгэх гэрээ хийсэн";
const NO_COPY = "Гэрээ хийсэн ч надад хувийг нь өгөөгүй";
/** «Тэнд одоо ч ажиллаж байгаа юу?» гэж асуух эсэх: гэрээгүй ажилласан, дарамтад өртсөн хүнд хэрэгтэй, өөр хариултаас мэдэгдсэн бол асуухгүй */
const unsure = (get: Get): boolean => !gone(get) && !stays(get) && (wantsOf(get).includes(HARASSED) || [NO_PAPER, OTHER_DEAL].includes(get("jobPaper")));

export const PAPER: Topic = {
  want: PAPER_WANT,
  subject: (c) => (c.is("jobPaper", NO_COPY) ? "хөдөлмөрийн гэрээний хувийг авах" : "хөдөлмөр эрхлэлтийн харилцааг тогтоолгох"),
  questions: [
    askChoice("jobPaper", "Гэрээ ямар байна вэ?", "Гэрээний байдал", [NO_PAPER, OTHER_DEAL, NO_COPY], { showIf: [when("jobWants", PAPER_WANT)] }),
    askYesNo("jobBossed", "Ажил олгогчийн заавар, хяналтад ажилладаг уу?", "Ажил олгогчийн удирдлага", {
      showIf: [when("jobWants", PAPER_WANT), when("jobPaper", OTHER_DEAL)],
      help: "Хийх ажил, ажиллах газрыг нь ажил олгогч заадаг, ажлаа өөрөө биеэр хийж цалин авдаг бол «Тийм».",
      stop: { is: NO, message: "Ажлаа өөрөө зохион байгуулж, бэлэн үр дүнг нь өгдөг бол хөдөлмөрийн гэрээ биш. Хөлсөө аваагүй бол «Бараа, ажил, түрээсийн мөнгөө өгөхгүй байна» гэсэн төрлийг сонгоорой." },
    }),
    askYesNo("jobStill", "Тэнд одоо ч ажиллаж байгаа юу?", "Одоо ажиллаж байгаа", { showIf: [when("jobWants", PAPER_WANT, HARASSED)], skip: (get) => !unsure(get) }),
    askDate("jobSince", "Хэзээ ажиллаж эхэлсэн бэ?", "Ажиллаж эхэлсэн өдөр", { showIf: [when("jobWants", PAPER_WANT)], ask: (get) => (get("jobPaper") === NO_COPY ? { label: "Гэрээгээ хэзээ хийсэн бэ?", help: "Яг өдрөө санахгүй бол хоосон үлдээгээд гараар бичнэ." } : { label: "Хэзээ ажиллаж эхэлсэн бэ?", help: "Гэрээ хийгээгүй ч жинхэнэ ажиллаж эхэлсэн өдрөө бичнэ." }) }),
    askDate("jobUntil", "Хэзээ хүртэл ажилласан бэ?", "Ажилласан сүүлийн өдөр", { showIf: [when("jobWants", PAPER_WANT), when("jobPaper", NO_PAPER, OTHER_DEAL)], skip: (get) => !left(get) }),
  ],
  sample: { jobSince: "2026-03-02", jobUntil: "2026-11-30" },
  facts: (c, { me, you, both }) => [
    {
      key: "paper",
      text: c.is("jobPaper", NO_COPY)
        ? `${both} ${dayMn(c.get("jobSince"))} хөдөлмөрийн гэрээ байгуулсан боловч ${you.n} гэрээний хувийг ${me.d} өгөөгүй.`
        : [
            `${me.N} ${dayMn(c.get("jobSince"))} ажил үүргээ гүйцэтгэж эхэлсэн.`,
            c.is("jobPaper", OTHER_DEAL)
              ? `${you.N} ${me.com} хөдөлмөрийн гэрээ биш, хөлсөөр ажиллах, эсхүл ажил гүйцэтгэх гэрээ байгуулсан. Гэвч ${me.n} ${you.g} удирдлага, заавар, хяналтын доор, заасан ажлын байранд биечлэн ажиллаж, цалин хөлс авч ${works(c.get) ? "байна" : "байсан"}.`
              : `${you.N} хөдөлмөрийн гэрээг бичгээр ч, цахим хэлбэрээр ч байгуулаагүй.`,
            works(c.get) ? (c.is("jobPaper", OTHER_DEAL) ? "" : `${me.N} одоо ч ажиллаж байна.`) : left(c.get) ? `${me.N} ${untilDayMn(c.get("jobUntil"))} ажилласан.` : "",
          ].join(" ").trim(),
    },
  ],
  asks: (c, { me, you, court }) =>
    c.is("jobPaper", NO_COPY)
      ? [{ key: "copy", claim: `Хөдөлмөрийн гэрээний баталгаажуулсан хувийг ${me.d} өгөхийг ${you.d} даалгах.`, letter: `Хөдөлмөрийн гэрээний баталгаажуулсан хувийг ${me.d} өгөх.` }]
      : [
          { key: "bond", claim: `${me.Com} ${fromDayMn(c.get("jobSince"))} хөдөлмөр эрхлэлтийн харилцаа үүссэн болохыг тогтоох.`, letter: `${me.Com} ${fromDayMn(c.get("jobSince"))} хөдөлмөр эрхлэлтийн харилцаа үүссэнийг бичгээр хүлээн зөвшөөрөх.` },
          ...(works(c.get) ? [{ key: "contract", claim: `${me.Com} хөдөлмөрийн гэрээг бичгээр, эсхүл цахим хэлбэрээр байгуулж, нэг хувийг нь өгөхийг ${you.d} даалгах.`, letter: `${me.Com} хөдөлмөрийн гэрээг бичгээр, эсхүл цахим хэлбэрээр байгуулж, нэг хувийг нь өгөх.` }] : []),
          // Тодорхойлолтыг хүссэнээс хойш ажлын таван өдөрт өгдөг: шүүхээс өмнөх бичигт хүснэ
          ...(works(c.get) || court ? [] : [{ key: "proof", claim: `Ажлын тодорхойлолт гаргаж өгөхийг ${you.d} даалгах.`, letter: `${me.G} цалин хөлс, ажилласан хугацаа, эрхэлж байсан ажил үүргийн талаарх тодорхойлолтыг гаргаж өгөх.` }]),
        ],
  grounds: (c, { me, you, court }) =>
    c.is("jobPaper", NO_COPY)
      ? [{ key: "copy", text: `Иймд ${you.n} гэрээний хувийг ${me.d} өгөх үүрэгтэй.`, law: ["HT-43.2.2", "HT-48.1"] }]
      : [
          ...(c.is("jobPaper", OTHER_DEAL) ? [{ key: "deal", text: "Иймд байгуулсан гэрээг хөдөлмөрийн гэрээ гэж үзнэ.", law: ["HT-4.1.15", "HT-41.3"] }] : []),
          { key: "bond", text: `Иймд ${me.g} ажиллаж эхэлсэн өдрөөс хөдөлмөр эрхлэлтийн харилцаа үүссэн.`, law: ["HT-48.3"] },
          ...(court ? [{ key: "bond_court", text: `Иймд ${me.n} энэ харилцаа үүссэнийг шүүхээр тогтоолгохыг хүсэж байна.`, law: ["9.4.1"] }] : []),
          ...(works(c.get) ? [{ key: "contract", text: `Иймд ${you.n} ${me.com} гэрээ байгуулж, нэг хувийг нь өгөх үүрэгтэй.`, law: ["HT-48.1"] }] : []),
          ...(works(c.get) || court ? [] : [{ key: "proof", text: `${me.N} энэ тодорхойлолтыг ажлын таван өдөрт багтаан гаргаж өгөхийг хүсэж байна.`, law: ["HT-83.7"] }]),
        ],
  explain: (t) => [
    ...(t.is("jobPaper", NO_COPY) ? [] : ["Ажилласнаа нотлох баримтаа одооноос цуглуулаарай: цалин орсон дансны хуулга, ажлын зурвас, зураг, цагийн бүртгэл, хамт ажилласан хүний нэр."]),
    "Хөдөлмөрийн хяналтын улсын байцаагчид бас гомдол өгч болно. Байцаагч ажилтны гомдлоор байгууллагад шалгалт хийдэг.",
  ],
  relies: ["HT-41.2", "HT-48.2", "HT-162.3.4"],
};

// ───────────────────────── Нийгмийн даатгалын шимтгэл ─────────────────────────

const DUES_WANT = "Нийгмийн даатгалын шимтгэл төлүүлэх";
const NEVER_PAID = "Огт төлөөгүй";
const GAPS = "Зарим сард төлөөгүй";
const LESS = "Бодит цалингаас бага дүнгээр төлсөн";
const ON_LEAVE = "Жирэмсний амралт, хүүхэд асрах чөлөөний үед төлөөгүй";
const LAW = "L16760148379551";
/** Цалин аваагүй энэ үед ч ажил олгогч өөрийн хувиар шимтгэл төлнө: чөлөө → «… байх үед» гэж залгагдах үг, үндэслэл */
const OFF: Record<string, { text: string; law: string[] }> = {
  "Жирэмсний, амаржсаны амралт": { text: "жирэмсний болон амаржсаны амралттай", law: [`${LAW}-7.2.4`, `${LAW}-21.6`] },
  "Хүүхэд асрах чөлөө": { text: "хүүхдээ асрах чөлөөтэй", law: [`${LAW}-7.4.5`, `${LAW}-21.14`] },
};
const offs = (c: Ctx) => picked(c.get("jobInsOff")).map((x) => OFF[x]!);
const onLeave = (c: Ctx): string => offs(c).map((x) => x.text).join(", ");
const period = (c: Ctx): string => `${fromDayMn(c.get("jobInsFrom"))} ${untilDayMn(c.get("jobInsTo"))}х`;

export const INSURANCE: Topic = {
  want: DUES_WANT,
  subject: () => "нийгмийн даатгалын шимтгэлийг нөхөн төлүүлэх",
  questions: [
    askChoice("jobIns", "Шимтгэлийг яаж төлсөн бэ?", "Шимтгэл төлөлт", [NEVER_PAID, GAPS, LESS, ON_LEAVE], { showIf: [when("jobWants", DUES_WANT)], help: "Шимтгэл төлөлтийн мэдээллээ нийгмийн даатгалын байгууллагаас авч тулгаарай." }),
    askSome("jobInsOff", "Тэр үед ямар чөлөөтэй байсан бэ?", "Шимтгэл төлөөгүй үеийн чөлөө", Object.keys(OFF), { showIf: [when("jobWants", DUES_WANT), when("jobIns", ON_LEAVE)] }),
    askDate("jobInsFrom", "Шимтгэл хэзээнээс дутуу байна вэ?", "Шимтгэл дутуу хугацааны эхлэл", { showIf: [when("jobWants", DUES_WANT), when("jobIns", NEVER_PAID, LESS, ON_LEAVE)] }),
    askDate("jobInsTo", "Шимтгэл хэзээ хүртэл дутуу байна вэ?", "Шимтгэл дутуу хугацааны төгсгөл", { showIf: [when("jobWants", DUES_WANT), when("jobIns", NEVER_PAID, LESS, ON_LEAVE)], help: "Одоо ч төлөхгүй байгаа бол өнөөдрийн өдрийг сонгоно." }),
    askMoney("jobInsWage", "Тэр үед сарын цалин дунджаар хэдэн төгрөг байсан бэ?", "Шимтгэл бодох цалин", { example: "2 000 000", showIf: [when("jobWants", DUES_WANT), when("jobIns", NEVER_PAID, GAPS, LESS)], help: "Татвар, шимтгэл суутгахаас өмнөх бодит цалин." }),
    askYesNo("jobInsLoss", "Үүнээс болж авч чадаагүй тэтгэмж, тэтгэвэр бий юү?", "Шимтгэлээс болсон хохирол", { showIf: [when("jobWants", DUES_WANT)] }),
    askMoney("jobInsSum", "Энэ хохирол нийт хэдэн төгрөг вэ?", "Шимтгэлээс болсон хохирлын дүн", { example: "1 800 000", showIf: [when("jobWants", DUES_WANT), when("jobInsLoss", YES)], help: "Авч чадаагүй тэтгэмж, тэтгэвэр дээр эрхээ сэргээлгэхэд гарсан зардлаа нэмж болно." }),
  ],
  sample: { jobInsFrom: "2026-03-02", jobInsTo: "2026-11-30", jobInsWage: "2000000", jobInsSum: "1800000" },
  check: (a) => (a.jobIns !== GAPS && a.jobInsFrom && a.jobInsTo && a.jobInsFrom > a.jobInsTo ? { id: "jobInsTo", message: "Шимтгэл дутуу хугацааны төгсгөл нь эхлэлээсээ өмнө байна. Хоёр өдрөө шалгаж засаарай." } : null),
  fields: (a) => (a.jobIns === GAPS ? [{ key: "jobInsMonths", label: "Шимтгэл төлөөгүй сарууд", placeholder: "2026 оны 4, 5, 9 дүгээр сар" }] : []),
  facts: (c, { me, you }) => [
    {
      key: "dues",
      text: [
        c.is("jobIns", GAPS)
          ? `${you.N} дараах сард ${me.g} нийгмийн даатгалын шимтгэлийг төлөөгүй: ${c.field("jobInsMonths")}.`
          : c.is("jobIns", ON_LEAVE)
            ? `${you.N} ${period(c)} хугацаанд ${me.acc} ${onLeave(c)} байх үед ${me.g} нийгмийн даатгалын шимтгэлийг төлөөгүй.`
            : `${you.N} ${period(c)} хугацаанд ${me.g} нийгмийн даатгалын шимтгэлийг ${c.is("jobIns", LESS) ? "бодит цалин хөлснөөс бага дүнгээр тооцож төлсөн" : "төлөөгүй"}.`,
        ...(c.is("jobIns", ON_LEAVE) ? [] : [`Энэ хугацаанд ${me.g} сарын цалин хөлс дунджаар ${mntWords(c.num("jobInsWage"))} байсан.`]),
        ...(c.yes("jobInsLoss") ? [`Шимтгэл хуулийн дагуу төлөгдөөгүйгээс ${me.n} тэтгэмж, тэтгэврээ авч чадаагүй бөгөөд ${mntWords(c.num("jobInsSum"))}ийн хохирол учирсан.`] : []),
      ].join(" "),
    },
  ],
  asks: (c, { me, you }) => {
    const dues = `${me.G} ${period(c)} хугацааны${c.is("jobIns", ON_LEAVE) ? `, ${onLeave(c)} байх үеийн` : ""} нийгмийн даатгалын шимтгэлийг${c.is("jobIns", LESS) ? " бодит цалин хөлснөөс тооцож" : ""}`;
    return [
      c.is("jobIns", GAPS)
        ? { key: "dues", claim: `${me.G} дараах сарын нийгмийн даатгалын шимтгэлийг нөхөн төлөхийг ${you.d} даалгах: ${c.field("jobInsMonths")}.`, letter: `${me.G} дараах сарын нийгмийн даатгалын шимтгэлийг нөхөн төлж, төлснөө баталгаажуулах: ${c.field("jobInsMonths")}.` }
        : { key: "dues", claim: `${dues} нөхөн төлөхийг ${you.d} даалгах.`, letter: `${dues} нөхөн төлж, төлснөө баталгаажуулах.` },
      ...(c.yes("jobInsLoss") ? [{ key: "duesLoss", what: "нийгмийн даатгалын шимтгэлийг хуулийн дагуу төлөөгүйгээс учирсан хохирол", sum: c.num("jobInsSum") }] : []),
    ];
  },
  grounds: (c, { me, you }) => [
    { key: "duesDuty", text: `${you.N} шимтгэлийг хугацаанд нь бүрэн төлөх энэ үүргээ зөрчсөн.`, law: ["HT-43.2.7", ...(c.is("jobIns", ON_LEAVE) ? offs(c).flatMap((x) => x.law) : [`${LAW}-21.1`])] },
    { key: "dues", text: `Иймд ${you.n} төлөх ёстой байсан шимтгэлийг нөхөн төлөх үүрэгтэй.`, law: [`${LAW}-24.1.2`] },
    ...(c.is("jobIns", LESS) ? [{ key: "duesFix", text: `Иймд ${me.n} шимтгэлийн дутуу бичилтийг залруулахыг шаардаж байна.`, law: ["HT-42.1.6"] }] : []),
    ...(c.yes("jobInsLoss") ? [{ key: "duesLoss", text: `Иймд ${you.n} шимтгэлээс болж учирсан хохирлыг төлөх үүрэгтэй.`, law: [`${LAW}-32.2.6`, `${LAW}-33.1.6`] }] : []),
  ],
  explain: (t) => [
    ...(t.is("jobIns", ON_LEAVE) ? ["Чөлөөтэй байх үеийн шимтгэлийг хөдөлмөрийн хөлсний доод хэмжээнээс тооцож, ажил олгогч дангаараа төлнө."] : []),
    "Нийгмийн даатгалын байгууллагад хүсэлт өгч, шимтгэл төлөлтийг шалгуулж болно. Шалгалтын бичиг энэ маргаанд сайн баримт болно.",
    "Төлөөгүй шимтгэлийг нөхөн төлүүлэхэд хөөн хэлэлцэх хугацаа байхгүй. Тиймээс даатгалын байгууллагад он удсан ч хандаж болно.",
  ],
  warn: (t) => (heard(t) ? [] : [{ text: "Нийгмийн даатгалын Маргаан хянан шийдвэрлэх салбар зөвлөл энэ маргааныг бас шийддэг. Шийдвэрийг нь зөвшөөрөхгүй бол төв зөвлөлд, дараа нь шүүхэд хандана.", law: `${LAW}-42.9` }]),
  relies: [`${LAW}-31.1.1`, `${LAW}-32.2.1`, `${LAW}-32.2.2`, `${LAW}-33.1.3`, `${LAW}-33.1.4`, `${LAW}-38.2`],
};
