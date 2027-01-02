import { END, LIABILITY, PENALTY, TERM } from "@/lib/geree/check/topics/general";
import { ARBITRATION, NOT, RAISED_FIELDS, SHOP_SUPERVISOR, SHOP_SUPERVISOR_LAW, SUM, ask, group, isA, onA, ownRate, pct, share, tooMuch } from "@/lib/geree/check/topics/shared-c-loan";
import type { CheckCtx, CheckDef, Facts, Topic } from "@/lib/geree/check/types";

/**
 * Ломбардын гэрээ. `a` — зээлдэгч, `b` — ломбард. Мөнгөн зээлийн үйл ажиллагааны хууль (L16532149634331), Иргэний хууль 286, 452.2,
 * Хөдлөх эд хөрөнгийн барьцааны хууль (L11220). Ломбардыг зөвхөн хуулийн этгээд эрхэлнэ (4.1). Хувь хүний нэг удаагийн зээлд
 * тэр хууль үйлчлэхгүй (3.3) тул зээлдүүлэгч нь хувь хүн гэж уншигдсан бол хориглосон дүрмүүд гарахгүй.
 */
/** Хэн болох нь эргэлзээтэй уншигдсан бол ломбардын хоригийг хэлэхгүй */
const shop = (c: CheckCtx) => c.found("shop").every((f) => f.is("kind", "firm"));
const num = (f: Facts, id: string) => f.num(id) ?? 0;
const ACT = "L16532149634331";
const CAP = "Ломбардын хүүд дээд хэмжээ тогтоодог бөгөөд түүнээс хэтэрсэн хүүг авах эрхгүй. Хэтрүүлж төлсөн бол илүү дүнг үндсэн зээлд тооцож, үлдсэнийг нь буцаана гэж хуульд заасан.";
const CAP_LAW = [`${ACT}-17.5`, `${ACT}-18.3`, `${ACT}-18.4`];
const LOOK = "Хүүгийн дээд хэмжээг Санхүүгийн зохицуулах хорооны цахим хуудсаас харж, ломбардын хүүтэй харьцуулаарай.";
const BY_DAY = "Зээлийн хүүг зөвхөн ашигласан хоногоор тооцно.";
/** Мэдэгдэл → 14 хоног → борлуулалт → үлдэгдэл: хуульд заасан дараалал */
const ORDERLY = (c: CheckCtx) =>
  `${c.A.N} зээлийг хугацаанд нь төлөөгүй бол ${c.B.n} барьцааны эрх хэрэгжүүлэх мэдэгдлийг бичгээр хүргүүлнэ. Мэдэгдлийг хүргүүлснээс хойш 14 хоногт төлөөгүй бол барьцааны зүйлийг худалдаж, зардал, өрийг хассан үлдэгдлийг ${c.A.d} буцаан өгнө.`;

const SHOP: Topic = {
  id: "shop",
  label: "Ломбард хэн бэ",
  find: "Who gives the loan and takes the thing: the name of the pawnshop in the heading or in the first clause. One entry.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Хэн зээлдүүлж байгаа",
      ask: "what the lender is, from its name in the contract",
      options: [
        { id: "firm", label: "Компани, ломбард", ask: "a company, or a pawnshop with a business name" },
        { id: "person", label: "Хувь хүн", ask: "only a private person with a personal name, and no pawnshop or company is named" },
      ],
    },
  ],
  note: "Ломбардыг ашгийн төлөө хуулийн этгээд бүртгүүлж эрхэлнэ гэж хуульд заасан. Бүртгэлгүй бол ийм үйл ажиллагаа эрхлэхийг хориглосон.",
  law: [`${ACT}-4.1`, `${ACT}-12.1`],
  also: "ломбард бүртгэл гэрчилгээ",
  rules: [
    {
      id: "person",
      level: "care",
      when: (f) => f.is("kind", "person"),
      title: "Зээлдүүлэгч нь ломбард биш, хувь хүн байна",
      explain:
        "Ломбардыг ашгийн төлөө хуулийн этгээд л эрхэлнэ гэж хуульд заасан. Хувь хүн нэг удаа, эсвэл ашиг олох зорилгогүйгээр зээлдүүлж байгаа бол ломбардын тусгай хууль үйлчлэхгүй, зээлдэгчийг хамгаалсан олон хориг ч хамаарахгүй.",
      advice: (_, c) => ask(c, "Ломбард гэж ярьсан бол бүртгэлийн гэрчилгээг нь үзүүлэхийг хүсээрэй. Танил хүнээс зээлж байгаа бол мөнгө зээлэх гэрээгээр шалгуулах нь тохирно.", "Нэг удаа зээлдүүлж байгаа бол мөнгө зээлэх гэрээ хийх нь тохирно. Тогтмол эрхлэх бол хуулийн этгээд байгуулж, бүртгүүлэх шаардлагатай."),
      law: [`${ACT}-3.3`, `${ACT}-4.1`, `${ACT}-12.1`],
    },
  ],
};

const WORTH: Topic = {
  id: "worth",
  label: "Барьцааны зүйл, үнэлгээ",
  find: "The thing that is pledged (phone, computer, jewellery, tools, a vehicle) with its description, and the value at which it is assessed (үнэлгээ). One entry for each thing.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу барьцаалж байгаа",
      ask: "what is pledged",
      options: [
        { id: "thing", label: "Эд зүйл, машин", ask: "a movable thing: an appliance, jewellery, tools, a vehicle" },
        { id: "home", label: "Байр, байшин, газар", ask: "a flat, a house, a garage, another building or land" },
      ],
    },
    { id: "value", kind: "money", label: "Үнэлгээ", ask: "the assessed value of the thing in төгрөг, not the sum of the loan; empty if the contract gives no value" },
  ],
  note: "Ломбард барьцааны зүйлийг зээлдэгчтэй тохиролцож, бодитоор үнэлнэ гэж хуульд заасан. Зах зээлийн үнээс хэт бага үнэлсэн бол засуулаарай.",
  law: [`${ACT}-16.1`],
  also: "барьцаа эд зүйл үнэлгээ үнэ",
  rules: [
    {
      id: "home",
      level: "limit",
      when: (f, c) => shop(c) && f.is("what", "home"),
      title: "Ломбард байр, газар барьцаалж болохгүй",
      explain: "Барьцаалан зээлдүүлэх журмаар зээл олгоход зөвхөн хөдлөх хөрөнгө барьцаална гэж хуульд заасан. Байр, байшин, газар үүнд орохгүй.",
      advice: (_, c) => ask(c, "Байр, газраа барьцаалахгүй гэдгээ хэлээрэй. Байр барьцаалж зээлэх бол банк, ББСБ-аас асуугаарай.", "Энэ заалтыг хасаж, зөвхөн хөдлөх эд зүйл барьцаалаарай."),
      text: "Зээлийн барьцаанд зөвхөн хөдлөх эд хөрөнгө авна.",
      law: ["286.2"],
    },
    {
      id: "value",
      level: "care",
      when: (f) => f.is("what", "thing") && f.none("value"),
      title: "Барьцааны зүйлийн үнэлгээ бичигдээгүй",
      explain: "Барьцааны гэрээнд барьцаалсан зүйл, түүний үнэлгээг бичнэ гэж хуульд заасан. Эд зүйл эвдэрч, алдагдвал хохирлыг тооцоход, зарсны дараа үлдэх мөнгийг шалгахад энэ тоо хэрэг болно.",
      advice: (_, c) => ask(c, "Зах зээлийн үнэтэй ойролцоо үнэлгээг тоогоор бичүүлээрэй. Барьцааны гэрээ тусдаа бол тэндээс нь хараарай.", "Зээлдэгчтэй тохиролцсон үнэлгээг тоогоор бичээрэй."),
      text: "Талууд барьцааны зүйлийг ____________________ төгрөгөөр үнэлэв.",
      law: [`${ACT}-15.4.6`, `${ACT}-16.1`],
    },
  ],
  missing: {
    title: "Ямар эд зүйл барьцаалсан нь тодорхой бичигдээгүй",
    why: "Барьцааны гэрээнд барьцаалсан зүйл, түүний үнэлгээг бичнэ гэж хуульд заасан. Загвар, дугаар, жин, байдлыг нь бичээгүй бол ямар зүйл өгснийг нотлох хэцүү.",
    text: "Барьцааны зүйлийн нэр ____________________, загвар ____________________, дугаар ____________________, байдал ____________________. Талууд түүнийг ____________________ төгрөгөөр үнэлэв.",
    law: [`${ACT}-15.4.6`],
    words: ["үнэлгээ", "үнэлэв", "загвар", "марк", "сериал", "серийн", "грамм"],
  },
};

const UNTIL: Topic = {
  ...TERM,
  label: "Зээлийн хугацаа",
  find: "How long the loan runs, or the day by which it must be paid back and the thing collected. One entry. What happens to the thing after that day is another topic.",
  note: "Төлөх өдөр өнгөрмөгц эд зүйл шууд ломбардынх болохгүй. Ломбард эхлээд мэдэгдэл хүргэж, 14 хоногийн хугацаа өгнө гэж хуульд заасан.",
  law: [`${ACT}-16.5`],
  also: "хугацаа хэзээ төлөх буцааж авах",
  missing: {
    title: "Зээлийг хэзээ буцааж төлөх нь бичигдээгүй",
    why: "Ломбардын зээлийн гэрээнд буцааж төлөх хуваарийг бичнэ гэж хуульд заасан. Өдөр нь тодорхойгүй бол хоцорсон эсэх дээр маргаан гарна.",
    text: (c) => `${c.A.N} зээл, хүүг 20___ оны ___ сарын ___-ны өдрийн дотор төлж, барьцааны зүйлээ буцаан авна.`,
    law: [`${ACT}-15.2.5`],
    words: ["хугацаа", "хуваарь", "сарын"],
  },
};

const INTEREST: Topic = {
  id: "interest",
  label: "Зээлийн хүү",
  find: "The ordinary interest of the loan: its rate and the period it is for. One entry. The extra interest for being late (нэмэгдүүлсэн хүү) is another topic.",
  fields: [
    { id: "rate", kind: "percent", label: "Хэдэн хувь", ask: "the rate in percent" },
    {
      id: "per",
      kind: "choice",
      label: "Ямар хугацаанд",
      ask: "the period for which this rate is charged",
      options: [
        { id: "day", label: "Хоногт", ask: "for each day" },
        { id: "days", label: "Хэд хэдэн хоногт", ask: "for each period of several days, for example every 7, 10 or 14 days" },
        { id: "month", label: "Сард", ask: "for each month or every 30 days" },
        { id: "year", label: "Жилд", ask: "for each year" },
        { id: "once", label: "Нийт хугацаанд нэг удаа", ask: "once for the whole loan, and the contract says it is the same however early the loan is paid back" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэдэн хоног тутамд", ask: "only for a period of several days: how many days it has" },
  ],
  note: "Хүүг зээлийг ашигласан хугацаагаар тооцно. Ломбардын зээлийн хүүгийн дээд хэмжээг тусгай зөвлөл тогтоодог.",
  law: [`${ACT}-18.2`, `${ACT}-17.4.2`],
  also: "хүү хувь хэд төлөх",
  rules: [
    {
      id: "once",
      level: "limit",
      when: (f, c) => shop(c) && f.is("per", "once"),
      title: "Хүүг ашигласан хугацаагаар биш, нэг удаа бүтнээр нь авахаар байна",
      explain: "Ломбардын зээлийн хүүг зээлийг ашигласан хугацаагаар нь тооцно гэж хуульд заасан. Зээлийг хэдхэн хоногийн дараа төлсөн бол тэр хэдхэн хоногийн хүү л гарна.",
      advice: (_, c) => ask(c, `Хүүг ашигласан хоногоор бодуулахаар засуулаарай. ${SHOP_SUPERVISOR}`, "Хүүг ашигласан хоногоор бодохоор засаарай."),
      text: BY_DAY,
      law: [`${ACT}-18.2`, ...SHOP_SUPERVISOR_LAW],
    },
    {
      id: "day",
      level: "care",
      when: (f, c) => isA(c) && shop(c) && f.is("per", "day") && num(f, "rate") > 0,
      title: (f) => `Хүүг хоногоор бодож байна: 30 хоногт ${pct(num(f, "rate") * 30)} хувь`,
      explain: (f) => `Хоногт ${pct(num(f, "rate"))} хувь гэдэг нь бага харагддаг ч 100 000 төгрөгийг 30 хоног хэрэглэвэл ${group(num(f, "rate") * 30_000)} төгрөгийн хүү гарна. ${CAP}`,
      advice: LOOK,
      law: CAP_LAW,
    },
    {
      id: "days",
      level: "care",
      when: (f, c) => isA(c) && shop(c) && f.is("per", "days") && num(f, "rate") > 0 && num(f, "days") > 0,
      title: (f) => `Хүү ${num(f, "days")} хоног тутамд ${pct(num(f, "rate"))} хувь: 30 хоногт ${pct((num(f, "rate") / num(f, "days")) * 30)} хувь`,
      explain: (f) => `100 000 төгрөгийг 30 хоног хэрэглэвэл ${group((num(f, "rate") / num(f, "days")) * 30_000)} орчим төгрөгийн хүү гарна. ${CAP}`,
      advice: LOOK,
      law: CAP_LAW,
    },
    {
      id: "month",
      level: "care",
      when: (f, c) => isA(c) && shop(c) && ((f.is("per", "month") && num(f, "rate") >= 3) || (f.is("per", "year") && num(f, "rate") >= 36)),
      title: (f) => (f.is("per", "year") ? `Жилийн хүү ${pct(num(f, "rate"))} хувь: сард ойролцоогоор ${pct(num(f, "rate") / 12)} хувь` : `Сарын хүү ${pct(num(f, "rate"))} хувь: жилд ${pct(num(f, "rate") * 12)} хувь`),
      explain: (f) => `100 000 төгрөгийг ${f.is("per", "year") ? "бүтэн жил" : "30 хоног"} хэрэглэвэл ${group(num(f, "rate") * 1_000)} төгрөгийн хүү гарна. ${CAP}`,
      advice: LOOK,
      law: CAP_LAW,
    },
    {
      id: "unit",
      level: "care",
      when: (f) => num(f, "rate") > 0 && f.none("per"),
      title: "Хүү хоногийнх уу, сарынх уу гэдэг нь бичигдээгүй",
      explain: (f) => `Гэрээнд зөвхөн ${pct(num(f, "rate"))} хувь гэж бичсэн. Хоногийнх бол сарынхаас 30 дахин их гарна. Хүүгийн хэмжээ, түүнийг бодох аргыг гэрээнд бичнэ гэж хуульд заасан.`,
      advice: "Хэдэн хувь, ямар хугацаанд гэдгийг хамт бичүүлээрэй.",
      text: `Зээлийн хүү 30 хоногт ____ хувь байна. ${BY_DAY}`,
      law: [`${ACT}-15.2.4`],
    },
  ],
  missing: {
    title: "Хүүгийн хэмжээ бичигдээгүй",
    why: (c) => `Хүүгийн хэмжээ, түүнийг бодох аргыг ломбардын гэрээнд бичнэ гэж хуульд заасан. Хүүг бичгээр тохироогүй бол ${ask(c, "ломбард", "та")} хүү авах эрхээ алдана.`,
    text: `Зээлийн хүү 30 хоногт ____ хувь байна. ${BY_DAY}`,
    law: [`${ACT}-15.2.4`, "282.3"],
    words: ["хүү"],
  },
};

const ADVANCE: Topic = {
  id: "advance",
  label: "Хүүг урьдчилж авах",
  find: "Interest that is taken in advance: held back from the loan when the money is handed over, or paid before the time it is for. A fee that is held back belongs to the fees." + NOT,
  also: "урьдчилж суутгах хүү",
  rules: [
    {
      id: "shop",
      level: "limit",
      when: (_, c) => shop(c),
      title: "Хүүг урьдчилж авахыг хуулиар хориглосон",
      explain: "Ломбард зээлийн хүүг урьдчилан авахыг хориглоно гэж хуульд заасан. Хүүг зээлийг ашигласан хугацаагаар тооцно.",
      advice: (_, c) => ask(c, `Зээлээ бүтнээр нь авч, хүүг эд зүйлээ буцааж авахдаа төлөхөөр засуулаарай. ${SHOP_SUPERVISOR}`, "Зээлийг бүтнээр нь өгч, хүүг ашигласны дараа авахаар засаарай."),
      text: (_, c) => `${c.B.N} зээлийг бүтнээр нь олгоно. Хүүг ашигласан хоногоор тооцож, ${c.A.n} зээлээ төлөхдөө хамт төлнө.`,
      law: [`${ACT}-18.7`, `${ACT}-18.2`, ...SHOP_SUPERVISOR_LAW],
    },
  ],
};

const FEES: Topic = {
  id: "fees",
  label: "Хадгалалтын хөлс, хураамж",
  find: "A fee or charge on top of the interest: for making the contract, registering or valuing the thing, for keeping the thing (хадгалалтын хөлс), for other services. One entry per fee. A penalty, the charge for extending the term and the charge for paying back early are other topics." + NOT,
  fields: [
    {
      id: "when",
      kind: "choice",
      label: "Юуны төлөө",
      ask: "what the fee is for",
      options: [
        { id: "start", label: "Гэрээ хийх, бүртгэх, үнэлэх", ask: "for making the contract, registering it, or valuing the thing before the loan is given" },
        { id: "keep", label: "Эд зүйлийг хадгалах", ask: "for keeping or guarding the thing" },
        { id: "other", label: "Бусад", ask: "for something else" },
      ],
    },
    { id: "rate", kind: "percent", label: "Хэдэн хувь", ask: "the fee as a percentage; empty if it is a fixed sum" },
    { id: "sum", kind: "money", label: "Тогтсон дүн", ask: "the fee as a fixed sum in төгрөг; empty if it is a percentage" },
  ],
  note: "Ломбард зээл, барьцааны гэрээ байгуулахад ямар ч шимтгэл, хураамж, нэмэлт төлбөр авахыг хориглосон.",
  law: [`${ACT}-15.10`],
  also: "шимтгэл хураамж хадгалалт хадгалах хөлс",
  rules: [
    {
      id: "start",
      level: "limit",
      when: (f, c) => shop(c) && f.is("when", "start"),
      title: "Ломбардын гэрээ хийхэд төлбөр авч болохгүй",
      explain: "Ломбард зээл, барьцаа, батлан даалтын гэрээ байгуулахад ямар ч шимтгэл, хураамж, нэмэлт төлбөр авахыг хуулиар хориглосон.",
      advice: (_, c) => ask(c, `Энэ төлбөрийг хасуулаарай. ${SHOP_SUPERVISOR}`, "Энэ заалтыг хасаарай."),
      text: (_, c) => `${c.B.N} зээлийн, барьцааны гэрээ байгуулахад шимтгэл, хураамж, нэмэлт төлбөр авахгүй.`,
      law: [`${ACT}-15.10`, ...SHOP_SUPERVISOR_LAW],
    },
    {
      id: "keep",
      level: "care",
      when: (f, c) => isA(c) && f.is("when", "keep"),
      title: "Хүүгээс гадна хадгалалтын хөлс төлөхөөр байна",
      explain: "Барьцааны гэрээнд өөрөөр заагаагүй бол эд зүйлийг авч үлдсэн тал түүнийг арчлан хамгаална гэж хуульд заасан. Тусдаа хөлс тохирвол зээл тань хүүнээс нь харагдахаас илүү үнэтэй болно.",
      advice: "Хасуулахыг хүсээрэй. Болохгүй бол хүү, хадгалалтын хөлсийг нэмж, эд зүйлээ буцааж авах өдөр нийт хэдийг төлөхөө бичүүлээрэй.",
      text: (_, c) => `${c.B.N} барьцааны зүйлийг өөрийн зардлаар хадгална. ${c.A.N} хадгалалтын хөлс төлөхгүй.`,
      law: ["L11220-27.2"],
    },
    {
      id: "other",
      level: "care",
      when: (f, c) => isA(c) && f.is("when", "other"),
      title: "Хүүгээс гадна нэмэлт төлбөр төлөхөөр байна",
      explain: "Ломбард гэрээ байгуулахад ямар ч нэмэлт төлбөр авахыг хориглосон. Бусад төлбөр ч зээлийг тань хүүнээс нь харагдахаас үнэтэй болгоно.",
      advice: "Юуны төлбөр, хэзээ авахыг асууж, гэрээ байгуулахтай холбоотой бол хасуулаарай.",
      law: [`${ACT}-15.10`],
    },
  ],
};

const RAISED: Topic = {
  id: "increased",
  label: "Нэмэгдүүлсэн хүү",
  find: "The increased interest for being late (нэмэгдүүлсэн хүү). One entry. A daily penalty called алданги or торгууль is another topic.",
  fields: RAISED_FIELDS,
  note: "Хоцорвол хэтэрсэн хугацааны хүү, гэрээнд заасан бол нэмэгдүүлсэн хүү төлнө. Ломбардын нэмэгдүүлсэн хүү үндсэн хүүгийн 20 хувиас хэтрэхгүй гэж хуульд заасан.",
  law: ["453.1", `${ACT}-18.5`],
  also: "хоцрох хоцорвол нэмэгдүүлсэн",
  rules: [
    {
      id: "high",
      level: "limit",
      when: (f, c) => shop(c) && (tooMuch(f) || ownRate(f, c.found("interest"))?.over === true),
      title: "Нэмэгдүүлсэн хүү хуулийн дээд хэмжээнээс өндөр",
      explain: (f, c) => {
        const own = ownRate(f, c.found("interest"));
        return `${own ? own.say : share(f)} Ломбардын зээлд үндсэн хүүгийн 20 хувиас хэтрэхгүй гэж хуульд заасан.${own ? "" : " Жишээ нь үндсэн хүү сард 3 хувь бол нэмэгдүүлсэн хүү хамгийн ихдээ сард 0,6 хувь болно."}`;
      },
      advice: (_, c) => ask(c, `20 хувь, эсвэл түүнээс бага болгуулаарай. ${SHOP_SUPERVISOR}`, "20 хувь, эсвэл түүнээс бага болгож засаарай."),
      text: (_, c) => `${c.A.N} зээлийг хугацаанд нь төлөөгүй бол хэтэрсэн хугацаанд үндсэн хүүгээс гадна үндсэн хүүгийн 20 хувиас хэтрэхгүй хэмжээний нэмэгдүүлсэн хүү төлнө.`,
      law: [`${ACT}-18.5`, `${ACT}-19.1.7`, ...SHOP_SUPERVISOR_LAW],
    },
    {
      id: "own",
      level: "care",
      when: (f, c) => {
        const own = ownRate(f, c.found("interest"));
        return isA(c) && shop(c) && own !== null && own.over === null;
      },
      title: "Нэмэгдүүлсэн хүү хуулийн хэмжээнд байгаа эсэхийг тооцоолоорой",
      explain: (f, c) => `Ломбардын нэмэгдүүлсэн хүү үндсэн хүүгийн 20 хувиас хэтрэхгүй гэж хуульд заасан. ${ownRate(f, c.found("interest"))!.say}`,
      advice: "Үндсэн хүүг таваар хуваахад гарсан тооноос их бол багасгуулаарай.",
      text: (_, c) => `${c.A.N} зээлийг хугацаанд нь төлөөгүй бол хэтэрсэн хугацаанд үндсэн хүүгээс гадна үндсэн хүүгийн 20 хувиас хэтрэхгүй хэмжээний нэмэгдүүлсэн хүү төлнө.`,
      law: [`${ACT}-18.5`],
    },
  ],
};

const LATE: Topic = {
  ...PENALTY,
  find: "A penalty or fine (алданги, торгууль, анз) that a party must pay for being late or for breaking the contract. Make one entry for each amount and each paying party. The increased interest (нэмэгдүүлсэн хүү) is another topic." + NOT,
  note: "Ломбардын зээлд алданги, торгууль хэрэглэхгүй гэж хуульд заасан. Хоцорвол хэтэрсэн хугацааны хүү, гэрээнд заасан бол нэмэгдүүлсэн хүү төлнө.",
  law: [`${ACT}-19.1.8`, "452.2", "453.1"],
  rules: [
    {
      id: "shop",
      level: "limit",
      when: (f, c) => shop(c) && onA(f),
      title: "Ломбардын зээлд алданги, торгууль авч болохгүй",
      explain: "Ломбард анз, өөрөөр хэлбэл алданги, торгууль хэрэглэхийг хуулиар хориглосон. Хоцорвол хэтэрсэн хугацааны хүү, гэрээнд заасан бол нэмэгдүүлсэн хүү л төлнө.",
      advice: (_, c) => ask(c, `Энэ заалтыг хасуулаарай. Аль хэдийн нэхсэн бол төлөхөөсөө өмнө тооцоог нь бичгээр аваарай. ${SHOP_SUPERVISOR}`, "Энэ заалтыг хасаж, хуульд зөвшөөрсөн нэмэгдүүлсэн хүүгээр солиорой."),
      text: (_, c) => `${c.A.N} зээлийг хугацаанд нь төлөөгүй бол хэтэрсэн хугацааны хүү, мөн үндсэн хүүгийн 20 хувиас хэтрэхгүй хэмжээний нэмэгдүүлсэн хүү төлнө. Алданги, торгууль тооцохгүй.`,
      law: [`${ACT}-19.1.8`, "452.2", "453.1", ...SHOP_SUPERVISOR_LAW],
    },
    ...PENALTY.rules!.map((r) => ({ ...r, when: (f: Facts, c: CheckCtx) => f.is("who", "b") && r.when(f, c) })),
  ],
  whole: [],
  missing: undefined,
};

const SELL: Topic = {
  id: "sell",
  label: "Хугацаа өнгөрвөл эд зүйл яах",
  find: "What the pawnshop may do with the thing if the loan is not paid on time: keep it as its own, sell it, after how many days, and what happens to the money that is left over. One entry. A debt that remains after the sale is another topic.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Төлөхгүй бол",
      ask: "what happens to the thing",
      options: [
        { id: "own", label: "Ломбардынх болно", ask: "it becomes the property of the pawnshop, or the borrower loses the right to it" },
        { id: "self", label: "Ломбард зарна", ask: "the pawnshop sells it" },
        { id: "court", label: "Шүүхээр шийдүүлнэ", ask: "it is sold or taken only through a court" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хүлээх хоног", ask: "how many days the borrower still has after a notice, or after the last day of the loan, before the thing is taken or sold; the days after the notice if both are written; 0 if at once" },
    {
      id: "rest",
      kind: "choice",
      label: "Илүү гарсан мөнгө",
      ask: "what happens to the money that is left after the debt is covered",
      options: [
        { id: "kept", label: "Буцаахгүй", ask: "the pawnshop keeps it, or the borrower may not claim it" },
        { id: "back", label: "Буцаана", ask: "it is given back to the borrower" },
      ],
    },
  ],
  note: "Ломбард эхлээд мэдэгдэл хүргэж, түүнээс хойш 14 хоногийн хугацаа өгнө гэж хуульд заасан. Эд зүйлийг зарахаас өмнө өрөө бүрэн төлж, буцааж авч болно. Тэгэхдээ ломбардын өрөө барьцаанаас гаргуулахтай холбоотой гаргасан зардал, хохирлыг нөхөж төлнө. Зарахаас өмнө шинжээчээр үнэлүүлэхийг хүсэж болох ч зардлыг нь барьцаалсан хүн хариуцна.",
  law: [`${ACT}-16.5`, "L11220-55.1", "L11220-55.2", `${ACT}-16.6`],
  also: "зарах хураах авах хугацаа хэтрэх эд зүйл",
  rules: [
    {
      id: "own",
      level: "limit",
      when: (f, c) => shop(c) && f.is("how", "own"),
      title: "Хугацаа өнгөрвөл эд зүйл шууд ломбардынх болохоор байна",
      explain: "Ломбард эхлээд мэдэгдэл хүргэж, түүнээс хойш 14 хоногийн хугацаа өгнө. Дараа нь эд зүйлийг зарж, өрөө аваад, үлдсэн мөнгийг барьцаалсан хүнд буцааж өгнө гэж хуульд заасан.",
      advice: (_, c) => ask(c, `Мэдэгдэл, 14 хоногийн хугацаа, үлдсэн мөнгийг буцаахыг гэрээндээ бичүүлээрэй. ${SHOP_SUPERVISOR}`, "Энэ заалтыг хуульд заасан дарааллаар солиорой."),
      text: (_, c) => ORDERLY(c),
      law: [`${ACT}-16.5`, `${ACT}-16.7`, ...SHOP_SUPERVISOR_LAW],
    },
    {
      id: "soon",
      level: "limit",
      when: (f, c) => shop(c) && f.is("how", "self") && f.num("days") !== null && f.num("days")! < 14,
      title: "Эд зүйлийг хуульд заасан 14 хоногоос өмнө зарахаар байна",
      explain: (f) => `${f.num("days") === 0 ? "Гэрээгээр хүлээх хугацаа өгөхгүй." : `Гэрээгээр ${f.num("days")} хоног л хүлээнэ.`} Ломбард эхлээд мэдэгдэл хүргэх бөгөөд өрөө төлөх эцсийн хугацаа нь мэдэгдлийг хүргүүлснээс хойш 14 хоног байна гэж хуульд заасан.`,
      advice: (_, c) => ask(c, `14 хоног болгуулаарай. ${SHOP_SUPERVISOR}`, "Мэдэгдлээс хойш 14 хоног болгож засаарай."),
      text: (_, c) => ORDERLY(c),
      law: [`${ACT}-16.5`, ...SHOP_SUPERVISOR_LAW],
    },
    {
      id: "when",
      level: "care",
      when: (f, c) => shop(c) && f.is("how", "self") && f.none("days"),
      title: "Хэд хоногийн дараа зарах нь бичигдээгүй",
      explain: "Ломбард эхлээд мэдэгдэл хүргэж, түүнээс хойш 14 хоногийн хугацаа өгнө гэж хуульд заасан. Гэрээнд бичээгүй ч энэ журам үйлчилнэ.",
      advice: (_, c) => ask(c, "Мэдэгдлийг ямар утас, хаягаар өгөхийг бичүүлж, дугаараа өөрчилбөл хэлээрэй.", "Мэдэгдэл хүргэх арга, 14 хоногийн хугацааг бичээрэй."),
      text: (_, c) => ORDERLY(c),
      law: [`${ACT}-16.5`],
    },
    {
      id: "kept",
      level: "limit",
      when: (f, c) => shop(c) && f.is("rest", "kept") && !f.is("how", "own"),
      title: "Эд зүйлийг зарсны дараа үлдсэн мөнгийг буцаахгүй гэжээ",
      explain: "Ломбард эд зүйлийг зарсан мөнгөнөөс өрөө аваад, үлдсэн хэсгийг барьцаалсан хүнд олгоно гэж хуульд заасан.",
      advice: (_, c) => ask(c, `Үлдсэн мөнгийг буцаахаар засуулаарай. ${SHOP_SUPERVISOR}`, "Үлдсэн мөнгийг буцаахаар засаарай."),
      text: (_, c) => `Барьцааны зүйлийг худалдсан үнээс зардал, өрийг хассан үлдэгдлийг ${c.A.d} 10 хоногийн дотор буцаан өгнө.`,
      law: [`${ACT}-16.7`, "L11220-54.1", ...SHOP_SUPERVISOR_LAW],
    },
  ],
  missing: {
    title: "Хугацаа өнгөрвөл эд зүйлийг яах нь бичигдээгүй",
    why: "Ломбард эхлээд мэдэгдэл хүргэж, түүнээс хойш 14 хоногийн хугацаа өгнө. Дараа нь зарж болох ч өрийг хассан үлдэгдлийг барьцаалсан хүнд олгоно гэж хуульд заасан.",
    text: ORDERLY,
    law: [`${ACT}-16.5`, `${ACT}-16.7`],
    words: ["худалда", "борлуул", "зарна", "зарах", "ломбардын өмч"],
  },
};

const SHORT: Topic = {
  id: "short",
  label: "Зарсан үнэ өрөнд хүрэхгүй бол",
  find: "The borrower must still pay the rest of the debt if the sale of the thing brings in less than the debt (зарсан үнэ хүрэлцэхгүй бол зөрүүг төлөх). One entry." + NOT,
  also: "дутуу үлдэгдэл өр зөрүү нэмж төлөх",
  rules: [
    {
      id: "pays",
      level: "care",
      when: (_, c) => isA(c),
      title: "Эд зүйлээ алдсаны дараа ч үлдсэн өрийг төлөхөөр байна",
      explain: "Эд зүйлийг зарсан үнэ зээл, хүүд хүрэхгүй бол зөрүүг нь танаас нэхнэ гэсэн үг. Хямд зарах тусам энэ зөрүү өснө. Ломбард эд зүйлийг аль болох зардал багатай, шударгаар зарах аргыг сонгох үүрэгтэй гэж хуульд заасан.",
      advice: "Эд зүйлийг зарснаар өр бүрэн хаагдахаар өөрчлүүлээрэй. Болохгүй бол хэдээр, хэзээ зарсныг нь баримтаар үзүүлэхийг бичүүлээрэй.",
      text: (_, c) => `Барьцааны зүйлийг худалдсан үнэ өрөнд хүрэлцээгүй бол ${c.B.N} зөрүүг ${c.A.abl} нэхэмжлэхгүй.`,
      law: ["L11220-53.1"],
    },
  ],
};

const USE: Topic = {
  id: "use",
  label: "Ломбард эд зүйлийг ашиглах",
  find: "The pawnshop may itself use the thing while it keeps it, lend it, rent it out or pledge it to somebody else. One entry." + NOT,
  also: "ашиглах хэрэглэх өмсөх түрээслэх унах",
  rules: [
    {
      id: "uses",
      level: "care",
      when: (_, c) => isA(c),
      title: "Ломбард эд зүйлийг тань ашиглаж болохоор байна",
      explain: "Ашигласан зүйл элэгдэж, эвдэрч, үнэ нь буурч болзошгүй. Барьцааны зүйлийг эзэмшилдээ авсан тал бүрэн бүтэн байдлыг нь хангана гэж хуульд заасан.",
      advice: "Энэ заалтыг хасуулаарай. Машин бол гүйлтийг нь, утас, компьютер бол байдлыг нь гэрээнд тэмдэглүүлээрэй.",
      text: (_, c) => `${c.B.N} барьцааны зүйлийг зөвхөн хадгалах бөгөөд ашиглахгүй, бусдад шилжүүлэхгүй.`,
      law: ["157.1.5"],
    },
  ],
};

const EXTEND: Topic = {
  id: "extend",
  label: "Хугацаа сунгах",
  find: "Whether and how the term of the loan may be extended if the borrower asks for it (хугацаа сунгах), and what must be paid for it. One entry. An extension that happens by itself is another topic.",
  fields: [
    {
      id: "pay",
      kind: "choice",
      label: "Сунгахад юу төлөх",
      ask: "what the borrower must pay for the extension",
      options: [
        { id: "interest", label: "Хуримтлагдсан хүү", ask: "only the interest up to that day" },
        { id: "fee", label: "Нэмэлт төлбөр", ask: "a fee or a higher interest on top of the ordinary interest" },
      ],
    },
  ],
  also: "сунгах хугацаа нэмэх",
  rules: [
    {
      id: "fee",
      level: "care",
      when: (f, c) => isA(c) && f.is("pay", "fee"),
      title: "Хугацаа сунгахад нэмэлт төлбөр авахаар байна",
      explain: "Сунгах бүрд хүүгээс гадна мөнгө төлнө, харин үндсэн зээл багасахгүй. Ломбард гэрээ байгуулахад ямар ч нэмэлт төлбөр авахыг хуулиар хориглосон тул сунгахад юуны төлбөр авч байгааг асуугаарай.",
      advice: "Зөвхөн тэр өдөр хүртэлх хүүг төлж сунгахаар засуулаарай.",
      text: (_, c) => `${c.A.N} тухайн өдөр хүртэлх хүүг төлсөн бол зээлийн хугацааг ____ хоногоор сунгана. Сунгахад нэмэлт төлбөр авахгүй.`,
      law: [`${ACT}-15.10`],
    },
    {
      id: "interest",
      level: "care",
      when: (f, c) => isA(c) && f.is("pay", "interest"),
      title: "Сунгахад зөвхөн хүү төлөгдөж, зээл хэвээр үлдэнэ",
      explain: "Хугацаандаа амжихгүй үед сунгаж болох нь хэрэгтэй. Харин олон удаа сунгавал төлсөн хүү нь авсан мөнгөнөөс ч их болж болзошгүй.",
      advice: "Сунгах бүрд үндсэн зээлээсээ бага ч гэсэн төлж, үлдэгдлээ бичгээр аваарай.",
      text: (_, c) => `Зээлийн хугацааг сунгахдаа ${c.A.n} үндсэн зээлээс хэсэгчлэн төлж болно. Хүүг үлдэгдэл зээлээс тооцно.`,
    },
  ],
  missing: {
    title: "Хугацаа сунгаж болох эсэх нь бичигдээгүй",
    why: "Мөнгө олохоор болтол хугацаа өнгөрвөл эд зүйлээ алдах эрсдэлтэй. Сунгаж болох эсэх, юу төлөхийг урьдчилж мэдсэн нь дээр.",
    text: (c) => `${c.A.N} тухайн өдөр хүртэлх хүүг төлсөн бол зээлийн хугацааг ____ хоногоор сунгана. Сунгахад нэмэлт төлбөр авахгүй.`,
    words: ["сунга"],
    when: isA,
  },
};

const EARLY: Topic = {
  id: "early",
  label: "Эд зүйлээ эрт буцааж авах",
  find: "Whether and how the borrower may pay back the loan and collect the thing before the last day, and for how much time the interest is then counted (also a minimum interest, for example for a full month). One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж бичсэн",
      ask: "what the contract says about paying back early",
      options: [
        { id: "full", label: "Болно, гэхдээ бүтэн хугацааны хүү авна", ask: "the interest of the whole term, of a full month or of another minimum time must still be paid" },
        { id: "fee", label: "Болно, гэхдээ нэмж төлнө", ask: "it costs a fee on top of the interest" },
        { id: "banned", label: "Болохгүй", ask: "it is not allowed, or only if the pawnshop agrees" },
        { id: "free", label: "Чөлөөтэй", ask: "it is allowed and the interest is counted only for the time used" },
      ],
    },
  ],
  note: "Хугацаанаас өмнө төлөх нөхцөлийг ломбардын гэрээнд бичнэ гэж хуульд заасан. Хүүг зөвхөн ашигласан хугацаагаар тооцно.",
  law: [`${ACT}-15.2.8`, `${ACT}-18.2`],
  also: "эрт төлөх хугацаанаас өмнө авах",
  rules: [
    {
      id: "full",
      level: "limit",
      when: (f, c) => shop(c) && f.is("how", "full"),
      title: "Эрт авсан ч бүтэн хугацааны хүү авахаар байна",
      explain: "Ломбардын зээлийн хүүг зээлийг ашигласан хугацаагаар нь тооцно гэж хуульд заасан. Жишээ нь 10 хоногийн дараа төлсөн бол 30 хоногийн хүү биш, 10 хоногийн хүү гарна.",
      advice: (_, c) => ask(c, `Хүүг эд зүйлээ авсан өдөр хүртэл л бодохоор засуулаарай. ${SHOP_SUPERVISOR}`, "Хүүг зээл төлөгдсөн өдөр хүртэл бодохоор засаарай."),
      text: (_, c) => `${c.A.N} зээлийг хугацаанаас нь өмнө төлж, барьцааны зүйлээ буцаан авч болно. Хүүг бүрэн төлсөн өдөр хүртэлх хоногоор тооцно.`,
      law: [`${ACT}-18.2`, ...SHOP_SUPERVISOR_LAW],
    },
    {
      id: "fee",
      level: "care",
      when: (f, c) => isA(c) && f.is("how", "fee"),
      title: "Эд зүйлээ эрт авбал нэмж мөнгө төлөхөөр байна",
      explain: "Эрт төлөөд хэмнэсэн хүү тань энэ төлбөрт явж болзошгүй. Ломбардын зээлийн хүүг ашигласан хугацаагаар л тооцно гэж хуульд заасан.",
      advice: "Энэ төлбөрийг хасуулахыг хүсээрэй.",
      text: (_, c) => `${c.A.N} зээлийг хугацаанаас нь өмнө нэмэлт төлбөргүйгээр төлж, барьцааны зүйлээ буцаан авч болно.`,
      law: [`${ACT}-18.2`],
    },
    {
      id: "banned",
      level: "care",
      when: (f, c) => isA(c) && f.is("how", "banned"),
      title: "Хугацаанаас өмнө эд зүйлээ авч болохгүй гэжээ",
      explain: "Мөнгөтэй болсон ч сүүлийн өдөр хүртэл хүү төлж, эд зүйлээ хэрэглэж чадахгүй. Хугацаанаас өмнө төлөх нөхцөлийг гэрээнд бичнэ гэж хуульд заасан ч ямар байхыг нь талууд тохирно.",
      advice: "Хэдийд ч төлж, эд зүйлээ авч болохоор засуулаарай.",
      text: (_, c) => `${c.A.N} зээлийг хугацаанаас нь өмнө төлж, барьцааны зүйлээ буцаан авч болно. Хүүг бүрэн төлсөн өдөр хүртэлх хоногоор тооцно.`,
      law: [`${ACT}-15.2.8`],
    },
  ],
  missing: {
    title: "Эд зүйлээ эрт авч болох эсэх нь бичигдээгүй",
    why: "Хугацаанаас өмнө төлөх нөхцөлийг ломбардын гэрээнд бичнэ гэж хуульд заасан. Хүүг зөвхөн ашигласан хугацаагаар тооцно.",
    text: (c) => `${c.A.N} зээлийг хугацаанаас нь өмнө төлж, барьцааны зүйлээ буцаан авч болно. Хүүг бүрэн төлсөн өдөр хүртэлх хоногоор тооцно.`,
    law: [`${ACT}-15.2.8`, `${ACT}-18.2`],
    words: ["хугацаанаас өмнө", "хугацаанаас нь өмнө", "эрт төл"],
  },
};

const KEEP: Topic = {
  id: "keep",
  label: "Эд зүйл эвдэрч, алдагдвал",
  find: "How the pawnshop must keep the thing, and who pays if the thing is damaged, stolen or lost while the pawnshop has it. One entry.",
  fields: [
    {
      id: "pays",
      kind: "choice",
      label: "Ломбард юу хариуцах",
      ask: "what the pawnshop pays if the thing is damaged or lost",
      options: [
        { id: "free", label: "Юу ч хариуцахгүй", ask: "nothing, or no exception is made for damage that the pawnshop itself causes" },
        { id: "cap", label: "Хязгаартай дүн", ask: "only a limited sum, for example the sum of the loan" },
        { id: "full", label: "Бүрэн хариуцна", ask: "the whole damage" },
        { id: "some", label: "Өөрөөс нь шалтгаалбал л", ask: "only damage it causes itself, and not a disaster or another event outside its control" },
      ],
    },
  ],
  note: "Барьцааны зүйлийг эзэмшилдээ авсан тал бүрэн бүтэн байдлыг нь хангана. Ломбард санаатай, эсвэл болгоомжгүй үйлдлээр учруулсан хохирлыг бүрэн барагдуулна гэж хуульд заасан.",
  law: ["157.1.5", "157.5.3", `${ACT}-22.1`],
  also: "эвдрэх гэмтэх алдах гээх хадгалах хохирол",
  rules: [
    {
      id: "free",
      level: "limit",
      when: (f, c) => shop(c) && f.is("pays", "free"),
      title: "Ломбард эд зүйл эвдэрч, алдагдвал хариуцахгүй гэжээ",
      explain: "Ломбард санаатай, эсвэл болгоомжгүй үйлдлээр зээлдэгчид хохирол учруулсан бол бүрэн барагдуулна гэж хуульд заасан. Санаатай зөрчсөний хариуцлагаас урьдчилж чөлөөлөхөөр тохиролцож ч болохгүй.",
      advice: (_, c) => ask(c, "Энэ заалтыг солиулаарай. Өгөхдөө эд зүйлийнхээ зургийг авч, байдлыг нь гэрээнд бичүүлээрэй.", "Энэ заалтыг хуульд нийцүүлж солиорой."),
      text: (_, c) => `${c.B.N} барьцааны зүйлийг бүрэн бүтэн хадгална. Өөрийн буруугаас алдсан, гэмтээсэн бол хохирлыг бүрэн барагдуулна. Хохирлыг гэрээнд бичсэн үнэлгээнээс багагүйгээр тооцно.`,
      law: [`${ACT}-22.1`, "219.4"],
    },
    {
      id: "cap",
      level: "care",
      when: (f, c) => shop(c) && f.is("pays", "cap"),
      title: "Ломбардын төлөх хохирлыг хязгаарлажээ",
      explain: (_, c) =>
        `Ломбард санаатай, эсвэл болгоомжгүй үйлдлээр учруулсан хохирлыг бүрэн барагдуулна гэж хуульд заасан. ${ask(c, "Эд зүйл тань авсан зээлээс үнэтэй бол зөрүүг нь алдаж болзошгүй.", "Ийм үед хязгаартаа найдаж болохгүй.")}`,
      advice: (_, c) => ask(c, "Хязгаарыг хасуулах, эсвэл эд зүйлийн бодит үнэлгээгээр тооцохоор засуулаарай.", "Хязгаарыг хасах, эсвэл эд зүйлийн бодит үнэлгээгээр тооцохоор засаарай."),
      text: (_, c) => `${c.B.N} барьцааны зүйлийг өөрийн буруугаас алдсан, гэмтээсэн бол хохирлыг бүрэн барагдуулна. Хохирлыг гэрээнд бичсэн үнэлгээнээс багагүйгээр тооцно.`,
      law: [`${ACT}-22.1`],
    },
  ],
  missing: {
    title: "Эд зүйл эвдэрч, алдагдвал хэн хариуцах нь бичигдээгүй",
    why: "Ломбард санаатай, эсвэл болгоомжгүй үйлдлээр учруулсан хохирлыг бүрэн барагдуулна гэж хуульд заасан. Гэрээнд бичвэл хохирлыг тооцоход амар.",
    text: (c) => `${c.B.N} барьцааны зүйлийг бүрэн бүтэн хадгална. Өөрийн буруугаас алдсан, гэмтээсэн бол хохирлыг бүрэн барагдуулна. Хохирлыг гэрээнд бичсэн үнэлгээнээс багагүйгээр тооцно.`,
    law: [`${ACT}-22.1`],
    words: ["гэмт", "эвд", "алдагд", "үрэгд", "бүрэн бүтэн"],
    when: isA,
  },
};

const BACK: Topic = {
  id: "back",
  label: "Эд зүйлийг буцааж өгөх",
  find: "How the thing is handed back after the loan is paid: when, to whom, which paper must be shown, and what happens if the contract or the receipt is lost. One entry.",
  fields: [
    {
      id: "lost",
      kind: "choice",
      label: "Хэнд, ямар баримтаар өгөх",
      ask: "what is needed to get the thing back",
      options: [
        { id: "none", label: "Гэрээгүй бол өгөхгүй", ask: "without the paper contract or receipt the thing is not given back at all" },
        { id: "anyone", label: "Гэрээ авчирсан хүнд", ask: "it is given to anyone who brings the contract or receipt" },
        { id: "own", label: "Зээлдэгчид өөрт нь", ask: "it is given to the borrower in person, or also when the identity of the borrower is checked" },
      ],
    },
  ],
  note: "Зээлээ бүрэн төлмөгц барьцаа дуусаж, ломбард эд зүйлийг барьцаалсан хүн, эсвэл эзэнд нь буцааж өгөх үүрэгтэй.",
  law: ["160.1.1", "160.3"],
  also: "буцааж авах баримт гээх хаях",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f) => f.is("lost", "none"),
      title: "Гэрээгээ гээвэл эд зүйлийг өгөхгүй гэжээ",
      explain: "Зээлийг бүрэн төлсөн бол барьцаа дуусаж, эд зүйлийг барьцаалсан хүн, эсвэл эзэнд нь буцааж өгөх үүрэгтэй гэж хуульд заасан. Цаас гээгдсэн нь энэ үүргийг үгүй болгохгүй.",
      advice: (_, c) => ask(c, "Гэрээгээ утсаараа зургийг нь авч хадгалаарай. Гээсэн үед иргэний үнэмлэхээр авч болохоор засуулаарай.", "Гэрээ гээгдсэн үед иргэний үнэмлэхээр шалгаж өгөхөөр засаарай."),
      text: (_, c) => `Гэрээ гээгдсэн бол ${c.B.n} ${c.A.G} иргэний үнэмлэх, өөрт байгаа гэрээний хувиар шалгаж, барьцааны зүйлийг буцаан өгнө.`,
      law: ["160.1.1", "160.3"],
    },
    {
      id: "anyone",
      level: "care",
      when: (f) => f.is("lost", "anyone"),
      title: "Эд зүйлийг гэрээ авчирсан хэнд ч өгөхөөр байна",
      explain: (_, c) => ask(c, "Гэрээгээ гээвэл өөр хүн эд зүйлийг тань аваад явж болзошгүй.", "Эд зүйлийг эзэнд нь биш хүнд өгвөл эзэн нь танаас нэхэж болзошгүй."),
      advice: (_, c) => ask(c, "Гэрээгээ гээвэл ломбардад тэр даруй хэлж, хэлснээ бичгээр үлдээгээрэй. Зөвхөн өөрт тань өгөхөөр засуулж болно.", "Иргэний үнэмлэхийг шалгаж, зөвхөн зээлдэгч, эсвэл итгэмжлэлтэй хүнд өгөөрэй."),
      text: (_, c) => `${c.B.N} барьцааны зүйлийг зөвхөн ${c.A.d}, эсхүл түүний бичгээр итгэмжилсэн хүнд иргэний үнэмлэхийг нь шалгаж буцаан өгнө.`,
      law: ["160.3"],
    },
  ],
  missing: {
    title: "Эд зүйлийг хэзээ буцааж өгөх нь бичигдээгүй",
    why: "Зээлийг бүрэн төлмөгц барьцаа дуусаж, эд зүйлийг буцааж өгөх үүрэгтэй гэж хуульд заасан. Гэрээнд бичвэл хүлээлгэхгүй.",
    text: (c) => `${c.A.N} зээл, хүүг бүрэн төлсөн өдөр ${c.B.n} барьцааны зүйлийг тухайн үеийн байдлаар нь бүрэн бүтэн буцаан өгнө.`,
    law: ["160.1.1", "160.3"],
    words: ["буцаан өг", "буцаан олг", "буцааж өг", "буцаан ав", "буцааж ав", "чөлөөл"],
    when: isA,
  },
};

const TITLE: Topic = {
  id: "title",
  label: "Өмчлөлийг шилжүүлэх",
  find: "The ownership or the registration of the thing is transferred to the pawnshop or to another person already when the loan is given, or a sale contract or a power of attorney to sell is signed as security." + NOT,
  also: "нэр шилжүүлэх худалдах итгэмжлэл",
  rules: [
    {
      id: "now",
      level: "care",
      when: () => true,
      title: "Эд зүйлийн өмчлөлийг урьдчилж шилжүүлэхээр байна",
      explain: (_, c) =>
        `Барьцаанд өгсөн эд зүйл барьцаалсан хүний өмч хэвээр үлддэг. ${ask(c, "Нэрийг нь шилжүүлчихвэл зээлээ төлсөн ч буцааж авахад хүндрэл гарч болзошгүй.", "Шилжүүлж авсан нь дараа нь маргаан болж болзошгүй.")} Өөр хэлцлийг халхавчлах зорилгоор хийсэн хэлцэл хүчин төгөлдөр бус гэж хуульд заасан.`,
      advice: (_, c) => ask(c, "Худалдах гэрээ, зарах итгэмжлэлд гарын үсэг зурахгүй байгаарай. Зөвхөн барьцааны гэрээ хийнэ гэж хэлээрэй.", "Худалдах гэрээ биш, барьцааны гэрээ хийгээрэй."),
      text: (_, c) => `Барьцааны зүйл ${c.A.G} өмч хэвээр үлдэнэ. ${c.B.N} түүнийг зөвхөн барьцаалагчийн хувьд хадгална.`,
      law: ["56.1.3"],
    },
  ],
};

const OWNER: Topic = {
  id: "owner",
  label: "Эд зүйл хэнийх болох",
  find: "A statement that the thing belongs to the borrower, is not stolen, lost or pledged elsewhere, or that the borrower answers for it if that is wrong. One entry.",
  note: "Ломбард алдагдсан гэж цагдаагийн мэдээллийн санд бүртгэгдсэн эд зүйлийг барьцаанд авахыг хориглосон. Өөр хүний эд зүйл бол эзнээс нь эхлээд бичгээр зөвшөөрөл аваарай.",
  law: [`${ACT}-16.2`, `${ACT}-16.3`],
  also: "эзэн өмч хулгай алдагдсан",
};

export const PAWN: CheckDef = {
  key: "pawn",
  what: "A loan from a pawnshop (ломбард) that keeps or takes a thing of the borrower as security.",
  topics: [
    SHOP,
    WORTH,
    SUM,
    UNTIL,
    INTEREST,
    ADVANCE,
    FEES,
    RAISED,
    LATE,
    SELL,
    SHORT,
    EXTEND,
    EARLY,
    KEEP,
    USE,
    BACK,
    TITLE,
    OWNER,
    {
      ...END,
      find: "Who may end the contract (цуцлах) or demand the money back before the last day of the loan, and for what reason. One entry for each party and each reason. What happens to the thing after the last day is another topic.",
      missing: undefined,
    },
    {
      ...LIABILITY,
      find: "A clause that frees a party from paying for damage or for breaking the contract, limits how much it pays, or puts every risk on the other party. Damage to the pledged thing or its loss is another topic.",
    },
    ARBITRATION,
  ],
  without: ["locked", "refund"],
  before: [
    { text: "Ломбардын бүртгэлийн гэрчилгээ, хүү, нэмэгдүүлсэн хүүгийн хэмжээг ажлын байран дээрээс нь хараарай. Эдгээрийг ил байрлуулах үүрэгтэй.", law: [`${ACT}-21.2`, `${ACT}-12.1`], only: "a" },
    { text: "Сүүлийн өдөр нийт хэдэн төгрөг төлж эд зүйлээ авахыг асууж, гэрээн дээр бичүүлээрэй. Тэр өдрөө утсандаа сануулга болгож тавиарай.", only: "a" },
    { text: "Утас, компьютер барьцаалах бол зураг, мэдээллээ хуулж аваад устгаж, бүх данснаасаа гараарай. Нууц үгээ хэлэхгүй байгаарай.", only: "a" },
    { text: "Эд зүйлийнхээ зураг, дугаарыг авч, гэрээнийхээ нэг хувийг хадгалаарай. Маргаан гарвал эдгээр нь нотлох баримт болно.", only: "a" },
    { text: "Санхүүгийн зохицуулах хорооны дэргэдэх зөвлөлийн баталсан загвар гэрээг ашиглаж, нөхцөл бүрийг зээлдэгчид тайлбарлаж өгөөрэй.", law: [`${ACT}-15.1`, `${ACT}-15.3`, `${ACT}-17.4.1`], only: "b" },
    { text: "Зээлдэгч 18 нас хүрсэн, согтуу биш эсэхийг шалгаж, эд зүйлийг цагдаагийн мэдээллийн сангаас хараарай.", law: [`${ACT}-19.1.12`, `${ACT}-16.3`], only: "b" },
  ],
};
