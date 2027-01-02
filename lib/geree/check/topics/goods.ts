import { mnt, percent } from "@/lib/bichuuleh/text";
import { CHANGE, END, LOCKED, PENALTY, PRICE, REFUND, STANDARD, TERM } from "@/lib/geree/check/topics/general";
import { BAD_GOODS, COSTLY, FOREIGN, FREED, LEAVE_RATE, SHOP } from "@/lib/geree/check/topics/shared-c-goods";
import type { CheckCtx, CheckDef, Topic } from "@/lib/geree/check/types";

/**
 * Бараа, эд зүйл, мал худалдах гэрээ. `a` — худалдан авагч, `b` — худалдагч. Иргэний хууль 243–261 (худалдах), 262–264 (зээлээр
 * худалдах: барааг төлж дуусахаас өмнө өгдөг), 269 (урьдчилан захиалах), 111–112 (өмчлөх эрх). Дэлгүүрээс авсан хүнд Хэрэглэгчийн эрхийг
 * хамгаалах хууль, малд L313, L13026 нэмж үйлчилнэ. Гологдолгүй барааг буцаах ерөнхий эрх хуульд байхгүй тул хаана ч тэгж хэлэхгүй.
 */
const buyer = (c: CheckCtx) => c.me === "a";
const herd = (c: CheckCtx) => c.found("object").some((f) => f.is("what", "herd"));
/** Барааг төлж дуусахаас өмнө өгдөг: Иргэний хуулийн 262 */
const onCredit = (c: CheckCtx) => c.found("price").some((f) => f.is("pay", "later")) || c.found("credit").length > 0;
/** Худалдагчийн буруугаар бүтэхгүй бол мөнгийг буцаана гэж тусад нь бичсэн */
const sellerPays = (c: CheckCtx) => c.found("refund").some((f) => f.is("case", "seller") && f.is("back", "part", "full"));
const paidAhead = (c: CheckCtx) => c.found("price").some((f) => f.is("pay", "ahead", "part"));

const OBJECT: Topic = {
  id: "object",
  label: "Худалдаж байгаа зүйл",
  find: "What is sold: the goods, things or animals with their name, brand, model, number, quantity, colour or condition. One entry for each clause that names them. Papers of animals belong to the topic herd.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу худалдаж байгаа",
      ask: "what is sold",
      options: [
        { id: "herd", label: "Мал (адуу, тэмээ, үхэр, хонь, ямаа)", ask: "livestock: horses, camels, cattle, sheep or goats" },
        { id: "goods", label: "Бараа, эд зүйл, бусад амьтан", ask: "any other goods or things: furniture, electronics, clothes, tools, equipment, materials, food, pets" },
      ],
    },
  ],
  note: "Гэрээнд чанарын талаар бичээгүй бол худалдагч дундаас доошгүй чанартай, гэрээнд заасан зориулалтаар нь ашиглаж болох барааг өгнө гэж хуульд заасан.",
  law: ["214.1", "251.2"],
  also: "бараа загвар тоо хэмжээ чанар",
  missing: {
    title: "Юу худалдаж байгаа нь тодорхой бичигдээгүй",
    why: "Нэр, загвар, тоо, шинэ эсвэл хэрэглэсэн эсэх нь дутуу бол өөр бараа өгсөн, дутуу өгсөн гэсэн маргаан гарахад хоёр талд хоёуланд нь нотлох хэцүү.",
    text: "Худалдах зүйл: ____________________ (нэр, үйлдвэрлэгч, загвар, дугаар), тоо ширхэг ____, өнгө, хэмжээ ____________________, шинэ эсхүл хэрэглэсэн эсэх ____________________, одоо байгаа гэмтэл ____________________.",
    words: ["загвар", "марк", "серийн", "ширхэг", "толгой"],
  },
};

const PAY: Topic = {
  ...PRICE,
  label: "Үнэ, хэзээ төлөх",
  find: "The price of the goods and when it is paid compared with the handover of the goods. One entry, or two if the price and the time of payment are in different clauses. Instalments, interest, paying early and the day on which the rest is paid after the handover belong to credit (enter such a clause there too). A price in a foreign currency belongs to currency: enter it here only if the clause also gives a sum in төгрөг or says when the price is paid.",
  fields: [
    { id: "sum", kind: "money", label: "Нийт үнэ", ask: "the whole price in төгрөг" },
    {
      id: "pay",
      kind: "choice",
      label: "Хэзээ төлөх",
      ask: "when it is paid",
      options: [
        { id: "ahead", label: "Барааг авахаас өмнө бүтнээр нь", ask: "the whole price is paid before the goods are handed over, for example 100 percent in advance" },
        { id: "part", label: "Хэсгийг нь урьдчилж, үлдсэнийг авахдаа", ask: "a part is paid ahead (урьдчилгаа) and the rest when the goods are handed over" },
        { id: "hand", label: "Барааг авахдаа бүтнээр нь", ask: "the whole price is paid when the goods are handed over" },
        { id: "later", label: "Барааг авсны дараа, хувааж", ask: "the goods are handed over before the price is fully paid; the rest is paid later or by instalments" },
      ],
    },
  ],
  note: "Хэн түрүүлэхийг тохироогүй бол үнийг төлөх хүртэл худалдагч барааг өөртөө үлдээж, барааг авах хүртэл худалдан авагч төлөхөөс татгалзаж болно гэж хуульд заасан.",
  law: ["209.1", "258.2"],
  also: "үнэ төлбөр мөнгө урьдчилгаа бэлэн",
  rules: [
    {
      id: "ahead",
      level: "care",
      when: (f, c) => buyer(c) && f.is("pay", "ahead"),
      title: "Барааг авахаасаа өмнө үнийг бүтнээр нь төлөхөөр байна",
      explain:
        "Бараа хоцрох, өөр бараа ирэх, огт ирэхгүй байх үед мөнгө тань нөгөө талд очсон байна. Түрүүлж төлөхөөр тохироогүй бол нөгөө тал үүргээ гүйцэтгэхээс өмнө төлөхөөс татгалзаж болно гэж хуульд заасан. Энэ заалтаар та түрүүлж төлөх үүрэг хүлээж байна.",
      advice: "Хэсгийг нь урьдчилж, үлдсэнийг барааг шалгаж авахдаа төлөхөөр санал болгоорой. Зөвшөөрөхгүй бол мөнгөө гэрээнд нэр нь бичигдсэн худалдагчийн өөрийнх нь дансанд шилжүүлж, баримтаа хадгалаарай.",
      text: (_, c) => `${c.A.N} үнийн ____ хувийг гэрээ байгуулах өдөр урьдчилж, үлдсэнийг барааг хүлээн авах өдөр төлнө.`,
      law: ["209.1"],
    },
  ],
  missing: {
    title: "Үнэ, төлөх хугацаа тодорхой бичигдээгүй",
    why: "Хэдэн төгрөгийг, хэзээ, аль дансанд төлөх нь бичигдээгүй бол маргаан гарч болзошгүй.",
    text: (c) => `Барааны нийт үнэ ____________________ төгрөг. ${c.A.N} үүнийг 20___ оны ___ сарын ___-ны өдөр ${c.B.G} ____________________ банкны ____________________ дансанд шилжүүлнэ.`,
    words: ["төгрөг", "₮", "үнэ"],
  },
};

const ADVANCE: Topic = {
  id: "refund",
  label: "Урьдчилгаа, дэнчинг буцаах",
  find: "What happens to the money the buyer paid ahead (урьдчилгаа, дэнчин, захиалгын төлбөр) if the sale does not go through: whether, how much and when it is given back. One entry for each case. Money lost because the goods were not collected in time belongs to uncollected; money kept when the seller takes delivered goods back belongs to late; returning goods belongs to returns.",
  fields: [
    {
      id: "case",
      kind: "choice",
      label: "Ямар үед",
      ask: "in which case",
      options: [
        { id: "buyer", label: "Худалдан авагч болих, төлөхгүй бол", ask: "the buyer gives up the purchase or does not pay the rest" },
        { id: "seller", label: "Худалдагч барааг өгөхгүй, хоцроох бол", ask: "the seller does not deliver, delivers late or breaks the contract in another way" },
        { id: "any", label: "Ямар ч үед", ask: "in every case, or no case is named" },
      ],
    },
    {
      id: "back",
      kind: "choice",
      label: "Буцаах эсэх",
      ask: "what is given back",
      options: [
        { id: "never", label: "Буцаахгүй", ask: "nothing is given back" },
        { id: "voucher", label: "Мөнгөөр биш, бараа, эрхийн бичгээр", ask: "not money: only other goods, store credit or a voucher" },
        { id: "part", label: "Хэсгийг нь буцаана", ask: "a part of the money, or the sum less some costs" },
        { id: "full", label: "Бүтнээр нь буцаана", ask: "all the money" },
      ],
    },
    REFUND.fields![2]!,
  ],
  note: "Гэрээнээс татгалзвал талууд авсан зүйлээ харилцан буцаана. Дэнчин авсан тал буруутай бол дэнчинг буцааж өгнө, дэнчин өгсөн тал буруутай бол дэнчин нөгөө талд үлдэж, хохирлыг төлөхөд тооцогдоно гэж хуульд заасан.",
  law: ["205.1", "233.3", "233.4"],
  also: "урьдчилгаа дэнчин буцаах буцааж авах мөнгөө захиалга",
  rules: [
    {
      id: "never",
      level: "care",
      when: (f, c) => buyer(c) && f.is("back", "never") && !f.is("case", "buyer") && !sellerPays(c),
      title: "Урьдчилж төлсөн мөнгийг буцаахгүй гэжээ",
      explain: "Худалдагч барааг өгөөгүй үед ч мөнгө тань буцахгүй мэт бичигджээ. Хуулиар бол гэрээнээс татгалзсан үед талууд авсан зүйлээ харилцан буцаана. Дэнчин авсан тал өөрөө буруутай бол дэнчинг буцааж өгнө.",
      advice: "Худалдагч барааг өгөөгүй, хоцроосон, өөр бараа өгсөн үед бүтнээр нь буцаахыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} барааг хугацаанд нь өгөөгүй, эсхүл гэрээнд нийцээгүй бараа өгснөөс болж гэрээ цуцлагдвал авсан урьдчилгааг 10 хоногийн дотор ${c.A.d} бүтнээр нь буцаан төлнө.`,
      law: ["205.1", "233.4"],
    },
    {
      id: "lose",
      level: "care",
      when: (f, c) => buyer(c) && f.is("back", "never") && (f.is("case", "buyer") || (f.is("case", "any") && sellerPays(c))),
      title: "Та болих, үлдсэнийг нь төлөхгүй бол урьдчилгаагаа алдахаар байна",
      explain: `Дэнчин өгсөн тал үүргээ биелүүлээгүйдээ буруутай бол дэнчин нөгөө талд үлдэж, хохирлыг нь төлөхөд тооцогдоно гэж хуульд заасан. Урьдчилгаа их байх тусам алдах мөнгө тань ч их болно. Тэр мөнгө нөгөө талд учирсан бодит хохирлоос хэт их байж ч болзошгүй. ${STANDARD}`,
      advice: "Урьдчилгааны дүнг бага байлгах, эсвэл зөвхөн баримттай зардлыг хасаад үлдсэнийг буцаахаар тохироорой.",
      text: (_, c) => `${c.A.N} худалдан авахаас татгалзвал ${c.B.n} баримтаар нотолсон зардлаа хасаж, урьдчилгааны үлдэгдлийг 10 хоногийн дотор буцаан төлнө.`,
      law: ["233.3", "202.2.10"],
    },
    {
      id: "voucher",
      level: "care",
      when: (f, c) => buyer(c) && f.is("back", "voucher"),
      title: "Урьдчилгааг мөнгөөр биш, бараа, эрхийн бичгээр буцаахаар байна",
      explain: "Танд хэрэггүй бараа авах, эсвэл мөнгөө тэр дэлгүүрт үлдээхэд хүрч болзошгүй. Гэрээнээс татгалзвал талууд авсан зүйлээ харилцан буцаана гэж хуульд заасан, та мөнгө өгсөн.",
      advice: "Мөнгөөр буцаахаар, хэдэн хоногт буцаахыг нь тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} авсан урьдчилгааг гэрээ цуцлагдсанаас хойш 10 хоногийн дотор ${c.A.d} мөнгөөр буцаан төлнө.`,
      law: ["205.1"],
    },
    {
      id: "noTerm",
      level: "care",
      when: (f, c) => buyer(c) && f.is("back", "part", "full") && f.none("days"),
      title: "Урьдчилгааг хэзээ буцаах нь бичигдээгүй",
      explain: "Хугацаа бичээгүй бол та шаардсанаас хойш 10 хоногийн дотор буцаахаар хуульд заасан. Гэрээндээ бичүүлчихвэл нэхэхэд амар.",
      advice: "Буцаах хоногийг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} буцаах мөнгийг гэрээ цуцлагдсанаас хойш 10 хоногийн дотор ${c.A.d} шилжүүлнэ.`,
      law: ["208.3"],
    },
    {
      id: "slow",
      level: "care",
      when: (f, c) => buyer(c) && !f.is("back", "never") && (f.num("days") ?? 0) > 30,
      title: (f) => `Урьдчилгаагаа буцааж авахад ${f.num("days")} хоног хүлээхээр байна`,
      explain: "Хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор гүйцэтгэнэ гэж хуульд заасан. Энэ гэрээгээр мөнгө тань түүнээс хамаагүй удаан хугацаанд нөгөө талд үлдэнэ.",
      advice: "Буцаах хугацааг 10–14 хоног болгуулаарай.",
      text: (_, c) => `${c.B.N} буцаах мөнгийг гэрээ цуцлагдсанаас хойш 10 хоногийн дотор ${c.A.d} шилжүүлнэ.`,
      law: ["208.3"],
    },
  ],
  missing: {
    title: "Гэрээ бүтэхгүй бол урьдчилгааг яах нь бичигдээгүй",
    why: "Худалдагч барааг хугацаанд нь өгөөгүй, та нэмэлт хугацаа өгсөн ч өгөөгүй бол гэрээнээс татгалзаж болно. Тэгвэл талууд авсан зүйлээ харилцан буцаана гэж хуульд заасан. Хэдэн хоногт буцаахыг бичүүлчихвэл маргаан багасна.",
    text: (c) => `${c.B.N} барааг хугацаанд нь өгөөгүй, эсхүл гэрээнд нийцээгүй бараа өгснөөс болж гэрээ цуцлагдвал авсан урьдчилгааг 10 хоногийн дотор ${c.A.d} бүтнээр нь буцаан төлнө.`,
    law: ["225.1", "205.1"],
    words: ["буцаан", "буцааж", "буцаах"],
    when: (c) => buyer(c) && paidAhead(c),
  },
};

const CREDIT: Topic = {
  id: "credit",
  label: "Хувааж төлөх нөхцөл, хүү",
  find: "Terms of paying later or by instalments when the goods are handed over before the price is fully paid: the size and dates of the instalments, interest or an extra charge, the day or number of days after the handover by which the rest is paid, the price if paid at once in cash, paying early. One entry for each clause. What happens when the buyer pays late belongs to late.",
  fields: [
    { id: "cash", kind: "money", label: "Бэлнээр төлбөл үнэ нь", ask: "the price in төгрөг if everything is paid at once in cash; only if the clause states it as such" },
    {
      id: "extra",
      kind: "choice",
      label: "Хүү, нэмэлт төлбөр",
      ask: "whether paying in parts costs more",
      options: [
        { id: "some", label: "Нэмэгдэнэ", ask: "interest (хүү) or another charge is added for paying in parts" },
        { id: "none", label: "Нэмэгдэхгүй", ask: "the clause says that there is no interest and no extra charge" },
      ],
    },
    { id: "rate", kind: "percent", label: "Хүүгийн хувь", ask: "the interest or extra charge in percent" },
    {
      id: "early",
      kind: "choice",
      label: "Эрт төлбөл",
      ask: "what the clause says about paying before the agreed time",
      options: [
        { id: "free", label: "Болно, хүү нь хасагдана", ask: "it is allowed without extra cost, or the interest is lowered" },
        { id: "cost", label: "Болохгүй, эсвэл хүү нь хасагдахгүй", ask: "it is forbidden, costs a fee, or the whole interest must still be paid" },
      ],
    },
  ],
  note: "Барааг түрүүлж аваад дараа төлөх гэрээг бичгээр хийж, бэлнээр төлөх үнэ, хэсэг бүрийн хэмжээ, хугацаа, хүүг заавал бичнэ. Гэрээний хувийг худалдан авагчид өгнө гэж хуульд заасан.",
  law: ["263.1", "263.2.1", "263.2.2", "263.2.3", "263.3"],
  also: "лизинг хувааж хэсэгчлэн зээлээр сар бүр хүү эрт төлөх",
  rules: [
    {
      id: "interest",
      level: "care",
      when: (f, c) => buyer(c) && f.is("extra", "some"),
      title: "Хувааж төлснөөр хүү, нэмэлт төлбөр нэмэгдэхээр байна",
      explain: (f) => {
        const r = f.num("rate");
        return r
          ? `Гэрээнд ${percent(String(r))} хувь гэж бичсэн. Үүнийг үлдэгдлээс сар бүр боддог бол 1 000 000 төгрөгийн үлдэгдэлд сард ${mnt(Math.round(r * 10_000))} нэмэгдэнэ. Бэлнээр төлөх үнэ, хүүгийн хэмжээг хоёуланг нь гэрээнд заавал бичнэ гэж хуульд заасан тул хоёр дүнгээ харьцуулж болно.`
          : "Энэ заалтад хүүгийн хувь бичигдээгүй байна. Бэлнээр төлөх үнэ, хүүгийн хэмжээг хоёуланг нь гэрээнд заавал бичнэ гэж хуульд заасан. Хүүгийн хэмжээг гэрээний хаана ч бичээгүй бол худалдан авагч хүү төлөхгүй, зөвхөн барааны үнийг төлнө.";
      },
      advice: "Нийт хэдэн төгрөг төлөхөө, үүнээс хэд нь хүү болохыг төгрөгөөр бичүүлээд, бэлнээр авах үнэтэй нь харьцуулаарай.",
      text: "Хэсэгчлэн төлөх нийт дүн ____________________ төгрөг бөгөөд үүнээс ____________________ төгрөг нь хүү байна. Үүнээс өөр нэмэлт төлбөр авахгүй.",
      law: ["263.2.1", "263.2.3", "263.4"],
    },
    {
      id: "early",
      level: "care",
      when: (f, c) => buyer(c) && f.is("early", "cost"),
      title: "Хугацаанаасаа өмнө төлсөн ч танд ашиггүй байхаар бичжээ",
      explain: "Нөгөө тал татгалзаагүй бол төлбөрөө хугацаанаас нь өмнө төлж болно гэж хуульд заасан. Харин энэ заалтаар та эрт төлж дуусгасан ч хүү, төлбөр нь багасахгүй, эсвэл эрт төлж болохгүй байна.",
      advice: "Эрт төлбөл үлдсэн хугацааны хүүг хасахаар засуулаарай.",
      text: (_, c) => `${c.A.N} үлдсэн төлбөрөө хугацаанаас нь өмнө төлж болно. Энэ тохиолдолд үлдсэн хугацааны хүү тооцохгүй, нэмэлт төлбөр авахгүй.`,
      law: ["208.5"],
    },
  ],
  whole: [
    {
      id: "cash",
      level: "care",
      // Хүү, бэлэн үнийн аль нь ч дурдагдаагүй үед л: хүүг тусад нь бичсэн бол гэрээний үнэ өөрөө бэлэн үнэ байж болно
      when: (all) => (all.every((f) => f.none("cash") && f.none("extra") && f.none("rate")) ? all : []),
      title: "Бэлнээр төлбөл үнэ өөр эсэх, хүү орсон эсэх нь бичигдээгүй",
      explain: (_, c) =>
        `Барааг түрүүлж аваад дараа төлөх гэрээнд бэлнээр төлөх үнэ, хэсэг бүрийн хэмжээ, хугацаа, хүүг заавал бичнэ гэж хуульд заасан. Дутуу бичсэн бол худалдан авагч хүү төлөхгүй, зөвхөн барааны үнийг төлнө. ${
          buyer(c) ? "Хувааж төлөх үнэд хүү нь шингэсэн байж болзошгүй." : "Тиймээс хүү авахаар бодож байгаа бол дараа нь нэхэхэд маргаан гарч болзошгүй."
        }`,
      advice: (_, c) => (buyer(c) ? "Бэлнээр нэг дор төлбөл хэд болохыг асууж, хоёр дүнгээ харьцуулаарай. Дараа нь гэрээнд бичүүлээрэй." : "Бэлнээр төлөх үнэ, хэсэг бүрийн дүн, өдөр, хүүг гэрээндээ бүрэн бичээрэй. Хүү авахгүй бол тэгж бичээрэй."),
      text: "Барааг бэлнээр нэг дор төлбөл үнэ нь ____________________ төгрөг. Хэсэгчлэн төлөх нийт дүн ____________________ төгрөг бөгөөд үүнээс ____________________ төгрөг нь хүү байна.",
      law: ["263.2.1", "263.2.2", "263.2.3", "263.4"],
    },
  ],
  missing: {
    title: "Үлдсэн төлбөрийг хэзээ, хэдээр төлөх нь бичигдээгүй",
    why: "Барааг түрүүлж аваад дараа төлөх бол бэлнээр төлөх үнэ, хэсэг бүрийн хэмжээ, хугацаа, хүүг гэрээнд заавал бичнэ гэж хуульд заасан. Хуваарь тодорхой биш бол хоцорсон эсэхийг ч тогтоох хэцүү.",
    text: (c) => `Барааг бэлнээр төлбөл үнэ нь ____________________ төгрөг. ${c.A.N} үлдсэн төлбөрийг дараах хуваариар төлнө: 20___ оны ___ сарын ___-ны дотор ____________________ төгрөг, 20___ оны ___ сарын ___-ны дотор ____________________ төгрөг.`,
    law: ["263.2.1", "263.2.2", "263.2.3"],
    words: ["хэсэгчл", "хувааж", "сар бүр", "хуваарь", "үлдэгдэл", "үлдсэн", "хүлээн авснаас"],
    when: (c) => c.found("price").some((f) => f.is("pay", "later")),
  },
};

const LATE: Topic = {
  id: "late",
  label: "Төлбөр хоцорвол худалдагчийн хийж болох зүйл",
  find: "What the seller may do when the buyer pays late, other than a penalty: demand the whole remaining price at once, take the delivered goods back, lock or switch off the device. One entry for each measure. A penalty, fine or late fee belongs to penalty.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу хийх",
      ask: "the measure",
      options: [
        { id: "all", label: "Үлдсэнийг бүгдийг нэг дор нэхэх", ask: "all remaining instalments become payable at once" },
        { id: "take", label: "Барааг буцааж авах", ask: "the seller takes the goods back or ends the sale" },
        { id: "lock", label: "Төхөөрөмжийг түгжих, салгах", ask: "the device is locked, blocked or switched off" },
      ],
    },
    {
      id: "grace",
      kind: "choice",
      label: "Сануулах, хугацаа өгөх",
      ask: "whether the buyer first gets a warning or more time",
      options: [
        { id: "now", label: "Нэг удаа хоцроход шууд", ask: "at once after any delay, after one missed payment, or without warning" },
        { id: "warned", label: "Сануулж, хугацаа өгсний дараа", ask: "only after a written warning and extra time, or after several missed payments" },
      ],
    },
    {
      id: "money",
      kind: "choice",
      label: "Төлчихсөн мөнгө",
      ask: "what happens to the money already paid if the goods are taken back",
      options: [
        { id: "kept", label: "Буцаахгүй", ask: "the seller keeps all of it" },
        { id: "part", label: "Зардал, хохирлыг хасаад буцаана", ask: "it is given back less costs or damage" },
        { id: "back", label: "Бүтнээр нь буцаана", ask: "it is given back in full" },
      ],
    },
  ],
  note: "Барааг түрүүлж авсан хүн төлбөрөө төлөхгүй бол худалдагч гэрээнээс татгалзаж болно. Тэгвэл талууд авсан бүх зүйлээ харилцан буцаана, худалдагч учирсан хохирол, зардлаа нэхэж болно гэж хуульд заасан.",
  law: ["264.1", "264.2"],
  also: "хоцрох хоцорвол буцааж авах түгжих хураах",
  rules: [
    {
      id: "all",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "all") && !f.is("grace", "warned"),
      title: "Төлбөр хоцорвол үлдсэнийг бүгдийг нь нэг дор нэхэхээр байна",
      explain: "Жишээ нь нэг сарын төлбөр хэд хоног хоцроход л үлдсэн бүх сарыг шууд нэхэж болзошгүй. Хугацаа нь тохирсон төлбөрийг ерөнхийдөө хугацаанаас нь өмнө нэхэх эрхгүй гэж хуульд заасан, харин энэ заалтаар та түүнийг зөвшөөрч байна.",
      advice: "Хоёр ба түүнээс олон удаагийн төлбөр хоцорсон, сануулсны дараа ч төлөөгүй үед л ингэж болохоор засуулаарай.",
      text: (_, c) => `${c.A.N} хоёр ба түүнээс олон удаагийн төлбөрөө төлөөгүй, бичгээр мэдэгдсэнээс хойш 10 хоногийн дотор ч төлөөгүй бол ${c.B.n} үлдсэн төлбөрийг нэг дор шаардаж болно.`,
      law: ["208.4"],
    },
    {
      id: "keep",
      level: "care",
      when: (f) => f.is("what", "take") && f.is("money", "kept"),
      title: (_, c) => (buyer(c) ? "Барааг буцааж аваад, төлсөн мөнгийг тань буцаахгүй гэжээ" : "Барааг буцааж аваад, төлсөн мөнгийг нь буцаахгүй гэжээ"),
      explain: (_, c) =>
        `${buyer(c) ? "Үнийн ихэнхийг төлчихөөд хоцорсон ч бараагаа, мөнгөө хоёуланг нь алдахаар байна." : "Ийм заалтаас болж маргаан гарч болзошгүй."} Худалдан авагч төлбөрөө төлөхгүй бол худалдагч гэрээнээс татгалзаж болох ч талууд авсан бүх зүйлээ харилцан буцаана, худалдагч учирсан хохирол, зардлаа тусад нь нэхнэ гэж хуульд заасан.`,
      advice: "Баримттай хохирол, зардлыг хасаад, үлдсэн мөнгийг буцаахаар засаарай.",
      text: (_, c) => `${c.B.N} гэрээнээс татгалзаж барааг буцаан авбал баримтаар нотолсон хохирол, зардлаа хасаж, ${c.A.G} төлсөн мөнгөний үлдэгдлийг 10 хоногийн дотор буцаан төлнө.`,
      law: ["264.1", "264.2", "112.2"],
    },
    {
      id: "noMoney",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "take") && f.none("money"),
      title: "Барааг буцааж авбал төлчихсөн мөнгийг яах нь бичигдээгүй",
      explain: "Худалдагч гэрээнээс татгалзвал талууд авсан бүх зүйлээ харилцан буцаана гэж хуульд заасан. Гэрээнд бичээгүй бол төлсөн мөнгөө буцааж авах дээр маргаан гарах эрсдэлтэй.",
      advice: "Төлсөн мөнгөнөөс юуг хасаж, хэдэн хоногт буцаахыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} гэрээнээс татгалзаж барааг буцаан авбал баримтаар нотолсон хохирол, зардлаа хасаж, ${c.A.G} төлсөн мөнгөний үлдэгдлийг 10 хоногийн дотор буцаан төлнө.`,
      law: ["264.1", "264.2"],
    },
    {
      id: "now",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "take") && f.is("grace", "now") && !f.is("money", "kept"),
      title: "Нэг удаа хоцроход л барааг буцааж авахаар байна",
      explain: "Үүргийг ялимгүй зөрчсөнөөс болж гэрээнээс татгалзаж болохгүй, ерөнхийдөө эхлээд нэмэлт хугацаа өгнө, эсвэл сануулна гэж хуульд заасан.",
      advice: "Эхлээд бичгээр сануулж, төлөх хугацаа өгөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} төлбөрөө хоцроовол ${c.B.n} бичгээр мэдэгдэж, 10 хоногийн нэмэлт хугацаа өгнө. Энэ хугацаанд ч төлөөгүй бол ${c.B.n} гэрээнээс татгалзаж болно.`,
      law: ["225.1", "225.2", "225.4.1"],
    },
    {
      id: "lock",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "lock"),
      title: "Төлбөр хоцорвол төхөөрөмжийг түгжихээр байна",
      explain: "Утас, төхөөрөмж түгжигдвэл доторх зураг, мэдээлэл, банкны аппаа ч ашиглаж чадахгүй үлдэж болзошгүй.",
      advice: "Түгжихээс хэд хоногийн өмнө мэдэгдэх, төлсний дараа хэдэн цагийн дотор нээхийг бичүүлээрэй. Чухал мэдээллээ өөр газар хуулж хадгалаарай.",
      text: (_, c) => `${c.B.N} төхөөрөмжийг түгжихээс 3 хоногийн өмнө мэдэгдэнэ. Хоцорсон төлбөр төлөгдсөнөөс хойш 24 цагийн дотор ${c.B.n} төхөөрөмжийг буцаан нээнэ.`,
    },
  ],
};

const OWNER: Topic = {
  id: "owner",
  label: "Бараа хэзээ худалдан авагчийнх болох",
  find: "When ownership of the goods passes to the buyer (өмчлөх эрх шилжих), and what the buyer may not do with them before the price is fully paid: sell, give away, pledge, take abroad. One entry.",
  fields: [
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ шилжих",
      ask: "when ownership passes",
      options: [
        { id: "paid", label: "Үнийг бүрэн төлсний дараа", ask: "only when the whole price is paid" },
        { id: "hand", label: "Барааг авмагц", ask: "when the goods are handed over or the contract is signed" },
      ],
    },
  ],
  note: "Өөрөөр тохироогүй бол барааг өгснөөр өмчлөх эрх нь худалдан авагчид шилжинэ. Үнийг бүрэн төлснөөр шилжинэ гэж тохирсон бол төлж дуустал бараа худалдагчийнх хэвээр байна гэж хуульд заасан.",
  law: ["111.1", "112.1"],
  also: "өмчлөх эрх эзэн зарах барьцаалах",
  missing: {
    title: "Мөнгөө бүрэн авах хүртэл бараа хэнийх болох нь бичигдээгүй",
    why: "Өөрөөр тохироогүй бол барааг өгснөөр өмчлөх эрх нь худалдан авагчид шилждэг. Тэр төлж дуусаагүй байхдаа барааг зарж, барьцаалчихвал буцааж авахад хэцүү болно. Үнийг бүрэн төлснөөр шилжинэ гэж тохирч болно гэж хуульд заасан.",
    text: (c) => `Барааг өмчлөх эрх үнийг бүрэн төлснөөр ${c.A.d} шилжинэ. Үүнээс өмнө ${c.A.n} барааг бусдад худалдахгүй, бэлэглэхгүй, барьцаалахгүй.`,
    law: ["111.1", "112.1"],
    words: ["өмчлөх эрх", "өмчлөлд"],
    when: (c) => !buyer(c) && onCredit(c),
  },
};

const HANDOVER: Topic = {
  ...TERM,
  label: "Барааг өгөх хугацаа",
  find: "When the goods must be handed over or delivered: a date, a number of days, or only an unclear promise. One entry for each rule; if one clause names a time and also lets the seller put it off, make one entry with \"moves\". Dates of payment belong to price or credit.",
  fields: [
    {
      id: "day",
      kind: "choice",
      label: "Хэр тодорхой вэ",
      ask: "how clear the time is",
      options: [
        { id: "exact", label: "Өдөр, хоног нь тодорхой", ask: "a calendar date, a fixed number of days, a range with a last day such as 30-45 days that the clause does not call approximate, the day of signing or paying, or the goods are already handed over" },
        { id: "vague", label: "Ойролцоогоор, нөхцөлөөс хамаарна", ask: "called approximate (ойролцоогоор, орчим), also when a number of days stands next to it, or tied to an event without a date, for example when the goods arrive or the factory is ready" },
        { id: "moves", label: "Худалдагч өөрөө хойшлуулж болно", ask: "the seller may put the time off without the buyer's consent" },
      ],
    },
  ],
  note: "Худалдагч барааг хугацаанд нь өгөөгүй бол худалдан авагч нэмэлт хугацаа өгч, тэр хугацаанд ч өгөөгүй бол гэрээнээс татгалзаж, учирсан хохирлоо нэхэж болно гэж хуульд заасан.",
  law: ["225.1", "227.1"],
  also: "хугацаа хүргэлт хэзээ ирэх хоцрох",
  rules: [
    {
      id: "vague",
      level: "care",
      when: (f, c) => buyer(c) && f.is("day", "vague"),
      title: "Барааг хэзээ өгөх нь тодорхойгүй бичигджээ",
      explain: `Өдөр нь тодорхой биш бол худалдагч хоцорсон эсэхийг тогтоох, алданги нэхэхэд хэцүү. Хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор гүйцэтгэнэ гэж хуульд заасан. ${STANDARD}`,
      advice: "Хамгийн сүүлчийн өдрийг нь огноогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} барааг 20___ оны ___ сарын ___-ны өдрийн дотор ${c.A.d} хүлээлгэн өгнө.`,
      law: ["208.3", "202.2.2"],
    },
    {
      id: "moves",
      level: "care",
      when: (f, c) => buyer(c) && f.is("day", "moves"),
      title: "Худалдагч барааг өгөх хугацааг дангаараа хойшлуулж болохоор байна",
      explain: `Хэдэн ч удаа хойшлуулсан хоцорсонд тооцогдохгүй мэт ойлгогдож болзошгүй. ${STANDARD}`,
      advice: "Хойшлуулах бол танаас бичгээр зөвшөөрөл авахаар, эсвэл хамгийн ихдээ хэдэн хоногоор хойшлохыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} барааг 20___ оны ___ сарын ___-ны өдрийн дотор хүлээлгэн өгнө. Энэ хугацааг зөвхөн талууд бичгээр тохиролцож сунгана.`,
      law: ["202.2.2"],
    },
  ],
  missing: {
    title: "Барааг хэзээ өгөх нь бичигдээгүй",
    why: (c) =>
      buyer(c)
        ? "Өдөр нь бичигдээгүй бол худалдагч хоцорсон эсэхийг тогтоох хэцүү. Хугацаа тохироогүй бол та шаардсанаас хойш 10 хоногийн дотор өгөхөөр хуульд заасан."
        : "Өдөр нь бичигдээгүй бол худалдан авагч хэдийд ч шаардаж болно. Шаардсанаас хойш 10 хоногийн дотор өгөхөөр хуульд заасан.",
    text: (c) => `${c.B.N} барааг 20___ оны ___ сарын ___-ны өдрийн дотор ____________________ хаягт ${c.A.d} хүлээлгэн өгнө.`,
    law: ["208.2", "208.3"],
    words: ["хүлээлгэн", "хүргэ", "нийлүүл", "хоног"],
  },
};

const DELIVERY: Topic = {
  id: "delivery",
  label: "Хүргэлт, нэмэлт зардал",
  find: "Who pays for bringing the goods to the buyer and for other costs on top of the price: transport, loading, customs duty (гааль), packing, assembly or installation. One entry for each paying party. The cost of repairing defects belongs to repair.",
  fields: [
    { id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that pays these costs; both if they are shared" },
    { id: "by", kind: "who", label: "Хэн зохион байгуулах", ask: "the party that arranges or carries out the transport itself" },
    { id: "sum", kind: "money", label: "Дүн, дээд хэмжээ", ask: "the amount, or the highest amount, of these costs in төгрөг" },
  ],
  note: "Өөрөөр тохироогүй бол савлах, жигнэх зэрэг зардлыг худалдагч, барааг өөр газар хүргэх, зөөх, тээвэрлэх зардлыг худалдан авагч хариуцна гэж хуульд заасан.",
  law: ["245.1"],
  also: "хүргэлт тээвэр унаа гааль зардал",
  rules: [
    {
      id: "open",
      level: "care",
      when: (f, c) => buyer(c) && f.is("who", "a", "both") && !f.is("by", "a") && f.none("sum"),
      title: (f) => (f.is("who", "both") ? "Нэмэлт зардлаас та ч төлөхөөр байна, дүн нь бичигдээгүй" : "Нэмэлт зардлыг та төлөхөөр байна, дүн нь бичигдээгүй"),
      explain: "Хүргэлт, тээвэр, гааль зэрэг зардал үнэ дээр нэмэгдэнэ. Дүн нь тодорхойгүй бол барааг авах өдөр бодож байснаас тань их мөнгө нэхэж болзошгүй. Өөрөөр тохироогүй бол өөр газар хүргэх, тээвэрлэх зардлыг худалдан авагч хариуцдаг гэж хуульд заасан.",
      advice: "Дүнг, эсвэл хамгийн их хэмжээг төгрөгөөр бичүүлээрэй.",
      text: (_, c) => `Хүргэлт, тээвэр, бусад нэмэлт зардлын нийт дүн ____________________ төгрөгөөс хэтрэхгүй. Үүнээс илүү гарсан зардлыг ${c.B.n} хариуцна.`,
      law: ["245.1"],
    },
  ],
};

const RISK: Topic = {
  id: "risk",
  label: "Эвдрэх, алга болох эрсдэл",
  find: "Who bears the loss if the goods or animals are damaged, lost or destroyed by accident, for example during transport. One entry for each party and time. Defects that were in the goods from the start belong to warranty.",
  fields: [
    { id: "who", kind: "who", label: "Хэн хариуцах", ask: "the party that bears the loss" },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ гарсан",
      ask: "for which time",
      options: [
        { id: "before", label: "Худалдан авагчид өгөхөөс өмнө, замд", ask: "before the buyer, or a carrier hired by the buyer, has received the goods; also during transport to the buyer" },
        { id: "after", label: "Худалдан авагчид өгсний дараа", ask: "after the buyer has received the goods" },
      ],
    },
  ],
  note: "Өөрөөр тохироогүй бол барааг өгөх хүртэл санамсаргүй эвдрэх, алга болох эрсдэлийг худалдагч, түүнээс хойш худалдан авагч хариуцна. Худалдан авагчийн хүсэлтээр гэрээнд зааснаас өөр газар явуулсан бол тээвэрлэгчид өгсөн үеэс худалдан авагч хариуцна гэж хуульд заасан.",
  law: ["247.1", "247.2"],
  also: "замд эвдрэх алга болох тээвэр эрсдэл",
  rules: [
    {
      id: "early",
      level: "care",
      when: (f, c) => buyer(c) && f.is("who", "a") && f.is("when", "before"),
      title: "Гарт тань ирэхээс өмнөх эвдрэл, алдагдлыг танд үүрүүлжээ",
      explain: "Замд эвдэрсэн, алга болсон барааны үнийг ч та төлөхөөр ойлгогдоно. Өөрөөр тохироогүй бол барааг өгөх хүртэл ийм эрсдэлийг худалдагч хариуцна гэж хуульд заасан. Зөвхөн таны хүсэлтээр, гэрээнд зааснаас өөр газар явуулсан бол тээвэрлэгчид өгснөөс хойш эрсдэл танд шилжинэ.",
      advice: "Гарт тань ирэх хүртэлх эрсдэлийг худалдагч хариуцахаар засуулаарай. Болохгүй бол барааг авахдаа хүргэгчийн дэргэд нээж шалгаад, эвдрэлийг бичүүлж гарын үсэг зуруулаарай.",
      text: (_, c) => `Бараа санамсаргүйгээр устах, гэмтэх, алдагдах эрсдэлийг ${c.A.d} хүлээлгэн өгөх хүртэл ${c.B.n}, түүнээс хойш ${c.A.n} хариуцна.`,
      law: ["247.1"],
    },
    {
      id: "long",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("who", "b") && f.is("when", "after"),
      title: "Барааг өгснөөс хойших эвдрэл, алдагдлыг ч та хариуцахаар байна",
      explain: "Өөрөөр тохироогүй бол барааг өгснөөр ийм эрсдэл худалдан авагчид шилждэг гэж хуульд заасан. Энэ заалтаар нөгөө талын гарт байхад нь эвдэрсэн барааг ч та хариуцна.",
      advice: "Барааг өгөх хүртэлх эрсдэлийг л хариуцахаар засуулаарай.",
      text: (_, c) => `Бараа санамсаргүйгээр устах, гэмтэх, алдагдах эрсдэлийг ${c.A.d} хүлээлгэн өгөх хүртэл ${c.B.n}, түүнээс хойш ${c.A.n} хариуцна.`,
      law: ["247.1"],
    },
  ],
};

const WARRANTY: Topic = {
  id: "warranty",
  label: "Баталгаат хугацаа, доголдол",
  find: "The warranty period (баталгаат хугацаа), or a clause that there is no warranty, that the goods are sold as they are (байгаа байдлаар нь), or that the seller does not answer for defects or illness of the animals. One entry. How a defect is put right belongs to repair, returning goods belongs to returns. A clause that only excludes damage caused by the buyer needs no entry.",
  fields: [
    {
      id: "cover",
      kind: "choice",
      label: "Баталгаа",
      ask: "what the clause gives",
      options: [
        { id: "set", label: "Баталгаат хугацаатай", ask: "a warranty is given for a stated time" },
        { id: "none", label: "Баталгаагүй, хариуцахгүй", ask: "no warranty at all, sold as it is, or the seller does not answer for defects" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Баталгаат хугацаа", ask: "the length of the warranty in days (count a month as 30: 6 months are 180, 12 months are 360; a year is 365)" },
  ],
  note: "Баталгаат хугацаанд, хугацаа заагаагүй бол бараа худалдан авагчийнх болсноос хойш зургаан сарын дотор илэрсэн доголдлыг засуулах, солиулах, засах зардлаа төлүүлэх, эсвэл гэрээг цуцлахыг шаардаж болно. Хариуцлагаас чөлөөлөхөөр тохирч болох ч худалдагч доголдлыг зориуд нуусан бол тэр нь хүчингүй гэж хуульд заасан.",
  law: ["254.1", "254.6", "257.1"],
  also: "баталгаа гарантия эвдрэл доголдол чанар хуучин",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => buyer(c) && f.is("cover", "none"),
      title: "Доголдол гарвал худалдагч хариуцахгүй гэжээ",
      explain: `Ингэж тохирч болно гэж хуульд заасан ч худалдагч доголдлыг зориуд нуусан бол тэр нь хүчингүй. ${SHOP}`,
      advice: (_, c) => (herd(c) ? "Малаа авахаасаа өмнө нэг бүрчлэн үзэж, болж өгвөл малын эмчид үзүүлээд, одоо байгаа өвчин, гэмтэл бүрийг гэрээнд бичүүлээрэй." : "Авахаасаа өмнө сайн шалгаж, ажиллуулж үзээд, одоо байгаа доголдол бүрийг гэрээнд бичүүлээрэй."),
      text: (_, c) => `${c.B.N} мэдэж байгаа доголдлоо энэ гэрээнд бүрэн бичсэн: ____________________. Үүнээс өөр, мэдсээр байж хэлээгүй доголдол илэрвэл ${c.B.n} хариуцна.`,
      law: ["257.1", "HEHT-11.2"],
    },
    {
      id: "short",
      level: "care",
      when: (f, c) => buyer(c) && !herd(c) && f.is("cover", "set") && (f.num("days") ?? 0) > 0 && f.num("days")! < 180,
      title: (f) => `Баталгаат хугацаа ердөө ${f.num("days")} хоног`,
      explain: (f) => `Гэрээнд баталгаат хугацаа заагаагүй бол бараа худалдан авагчийнх болсноос хойш зургаан сарын дотор илэрсэн доголдлоор шаардлага гаргаж болно гэж хуульд заасан. Энэ гэрээнд ${f.num("days")} хоног гэж бичсэн тул түүнээс хойш илэрсэн доголдлыг хариуцахгүй гэж маргаж болзошгүй.`,
      advice: "Зургаан сар, эсвэл үйлдвэрлэгчийн өгсөн баталгаат хугацаагаар бичүүлэхийг хүсээрэй. Болохгүй бол энэ хугацаанд барааг бүх горимоор нь ажиллуулж шалгаарай.",
      text: (_, c) => `${c.B.N} барааны чанарт хүлээлгэн өгсөн өдрөөс хойш 6 сарын баталгаат хугацаа өгнө.`,
      law: ["254.6"],
    },
  ],
  missing: {
    title: "Доголдол гарвал хэн, хэдий хугацаанд хариуцах нь бичигдээгүй",
    why: (c) => {
      const what = herd(c) ? "мал" : "бараа";
      const flaw = herd(c) ? "өвчин, гэмтэл зэрэг доголдлоор" : "доголдлоор";
      return buyer(c)
        ? `Баталгаат хугацаа бичээгүй бол ${what} таных болсноос хойш зургаан сарын дотор илэрсэн ${flaw} шаардлага гаргаж болно гэж хуульд заасан. Худалдагч үүнийг мэдэхгүй ч байж болох тул гэрээндээ бичүүлчихвэл маргаан багасна.`
        : `Баталгаат хугацаа бичээгүй бол ${what} худалдан авагчийнх болсноос хойш зургаан сарын дотор илэрсэн ${flaw} тэр шаардлага гаргаж болно гэж хуульд заасан. Харин авахдаа мэдсэн доголдлоор дараа нь шаардлага гаргах эрхгүй тул одоо байгааг нь бичээд үлдээгээрэй.`;
    },
    text: (c) =>
      !buyer(c)
        ? herd(c)
          ? `${c.A.N} малыг үзэж авсан бөгөөд дараах өвчин, гэмтлийг мэдэж байна: ____________________.`
          : `${c.A.N} барааг шалгаж авсан бөгөөд дараах доголдлыг мэдэж байна: ____________________.`
        : herd(c)
          ? `${c.B.N} мал эрүүл, халдварт өвчингүй болохыг мэдэгдэж байна. Хүлээлгэн өгөхөөс өмнө үүссэн өвчин, гэмтэл илэрвэл ${c.B.n} тухайн малыг солих, эсхүл үнийг нь буцаан төлнө.`
          : `${c.B.N} барааны чанарт хүлээлгэн өгсөн өдрөөс хойш 6 сарын баталгаат хугацаа өгнө. Энэ хугацаанд илэрсэн доголдлыг өөрийн зардлаар арилгана, эсхүл барааг солино.`,
    law: ["254.6", "255.1.1"],
    words: ["баталгаа", "доголд", "гологдол", "чанар", "өвчин"],
  },
};

const REPAIR: Topic = {
  id: "repair",
  label: "Доголдлыг яаж засах",
  find: "What the buyer gets when a defect is found after the purchase: repair, exchange or money back, who pays for the repair and for carrying the goods there, how long it takes. One entry for each rule. Damage caused by the buyer and repairs after the warranty has ended need no entry.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу шаардаж болох",
      ask: "what the buyer may ask for",
      options: [
        { id: "fix", label: "Зөвхөн засуулах", ask: "only repair: the clause itself rules out exchange or money back (зөвхөн засна, солихгүй, мөнгө буцаахгүй); a clause that just promises repair is empty here" },
        { id: "more", label: "Солиулах, мөнгөө авах ч болно", ask: "exchange or money back is possible too" },
      ],
    },
    { id: "who", kind: "who", label: "Зардлыг хэн төлөх", ask: "the party that pays for repairing a defect the buyer did not cause, or for carrying the goods to the repair; empty if the clause does not say who pays" },
    { id: "days", kind: "count", unit: "хоног", label: "Засах хугацаа", ask: "days the repair may take" },
  ],
  note: "Доголдолтой барааг худалдагч засаж, эсвэл ижил бараагаар сольж өгөх үүрэгтэй. Доголдлыг арилгах тээвэр, ажлын хөлс, материалын зардлыг худалдагч хариуцна гэж хуульд заасан.",
  law: ["253.1", "253.2"],
  also: "засвар солих эвдэрсэн буцаах доголдолтой",
  rules: [
    {
      id: "fixOnly",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "fix"),
      title: "Доголдолтой бол зөвхөн засаж өгөх, солихгүй, мөнгийг буцаахгүй гэжээ",
      explain: `Хуулиар бол доголдолтой бараа авсан хүн засуулах, солиулах, засах зардлаа төлүүлэх, эсвэл гэрээг цуцлахын аль нэгийг шаардаж болно. Энэ заалтаар зөвхөн засуулах эрх үлдэж байна. ${BAD_GOODS}`,
      advice: "Засаад дахин эвдэрвэл, эсвэл тодорхой хугацаанд засахгүй бол солих, мөнгийг буцаахыг бичүүлээрэй.",
      text: (_, c) => `Доголдлыг 14 хоногийн дотор арилгаагүй, эсхүл арилгасны дараа дахин илэрвэл ${c.B.n} барааг ижил шинэ бараагаар солих, эсхүл үнийг буцаан төлнө. Аль нь болохыг ${c.A.n} сонгоно.`,
      law: ["254.1", "HEHT-12.5", "HEHT-11.2"],
    },
    {
      id: "cost",
      level: "care",
      when: (f, c) => buyer(c) && f.is("who", "a", "both"),
      title: (f) => (f.is("who", "both") ? "Доголдлыг засах, тээвэрлэх зардлаас та ч төлөхөөр байна" : "Доголдлыг засах, тээвэрлэх зардлыг та төлөхөөр байна"),
      explain: `Доголдлыг арилгахтай холбогдсон ачих, тээвэрлэх, ажлын хөлс, материалын зардлыг худалдагч хариуцна гэж хуульд заасан. Таны буруугаас эвдэрсэн бол энэ хамаарахгүй. ${SHOP}`,
      advice: "Таны буруугаас болоогүй доголдлыг худалдагч өөрийн зардлаар засахаар солиулаарай.",
      text: (_, c) => `${c.A.G} буруугаас болоогүй доголдлыг арилгах, үүнтэй холбоотой тээвэр, ажлын хөлс, материалын зардлыг ${c.B.n} хариуцна.`,
      law: ["253.2", "255.1.3", "HEHT-11.2"],
    },
    {
      id: "slow",
      level: "care",
      when: (f, c) => buyer(c) && (f.num("days") ?? 0) > 30,
      title: (f) => `Засвар ${f.num("days")} хоног хүртэл үргэлжлэхээр байна`,
      explain: "Энэ хугацаанд та бараагаа хэрэглэж чадахгүй. Дэлгүүр, компаниас хувийн хэрэгцээндээ авсан бол худалдагч доголдлыг боломжтой хугацаанд арилгах үүрэгтэй, хүндэтгэх шалтгаангүйгээр хоцорвол хоног тутам үнийн дүнгийн 0,1 хувийн алданги төлнө гэж хуульд заасан.",
      advice: "Хугацааг багасгуулах, эсвэл засварын үеэр түр хэрэглэх бараа өгөхийг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} доголдлыг 14 хоногийн дотор арилгана. Энэ хугацаанд арилгаж чадахгүй бол барааг ижил бараагаар солих, эсхүл үнийг буцаан төлнө.`,
      law: ["HEHT-10.4", "HEHT-15.2"],
    },
  ],
};

const RETURNS: Topic = {
  id: "returns",
  label: "Буцаах, солих, гомдол гаргах",
  find: "Whether and until when the buyer may return or exchange the goods, or complain about them, after taking them (буцаахгүй, солихгүй, гомдол хүлээж авахгүй). One entry for each rule. The length of the warranty belongs to warranty, repair belongs to repair.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Буцааж, гомдол гаргаж болох эсэх",
      ask: "what is allowed",
      options: [
        { id: "never", label: "Огт болохгүй", ask: "no return, no exchange or no complaint after the goods are taken, without an exception for defective goods" },
        { id: "faulty", label: "Зөвхөн доголдолтой бол", ask: "only if the goods are defective or not what was agreed" },
        { id: "mind", label: "Таалагдаагүй бол ч болно", ask: "also if the buyer simply does not like the goods or they do not fit" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days within which the buyer must return the goods or complain; 0 if only at the moment of taking them" },
  ],
  note: "Баталгаат хугацаанд, хугацаа заагаагүй бол бараа худалдан авагчийнх болсноос хойш зургаан сарын дотор илэрсэн доголдлоор шаардлага гаргаж болно. Авахдаа мэдсэн, мэдэх боломжтой байсан доголдлоор дараа нь шаардлага гаргах эрхгүй, харин худалдагч нуусан бол энэ хамаарахгүй гэж хуульд заасан.",
  law: ["254.6", "255.1.1", "255.2"],
  also: "буцаах солих гомдол таалагдаагүй хэмжээ",
  rules: [
    {
      id: "never",
      level: "care",
      when: (f, c) => buyer(c) && f.is("how", "never") && !c.found("repair").some((r) => r.is("what", "more")),
      title: "Барааг буцаахгүй, солихгүй, гомдол авахгүй гэжээ",
      explain: `Таалагдаагүй, хэмжээ нь таараагүй үед буцаах эсэх нь тохиролцооноос хамаарна. Харин доголдолтой барааг засуулах, солиулах, эсвэл гэрээг цуцлахыг шаардаж болно гэж хуульд заасан, энэ заалтаар тэр эрхээ ч алдах мэт ойлгогдоно. ${BAD_GOODS}`,
      advice: "Энэ нь доголдолтой бараанд хамаарахгүй гэдгийг бичүүлээрэй. Барааг авахдаа сайтар шалгаарай.",
      text: (_, c) => `Энэ заалт доголдолтой, эсхүл гэрээнд нийцээгүй бараанд хамаарахгүй. Доголдол илэрвэл ${c.A.n} барааг засуулах, солиулах, эсхүл гэрээг цуцлахыг шаардах эрхтэй.`,
      law: ["254.1", "HEHT-12.5", "HEHT-11.2"],
    },
    {
      id: "open",
      level: "care",
      when: (f, c) => !buyer(c) && f.is("how", "mind") && (f.none("days") || f.num("days")! > 30),
      title: (f) => (f.none("days") ? "Худалдан авагч барааг хэзээ ч буцааж болохоор байна" : `Худалдан авагч барааг ${f.num("days")} хоногийн дотор буцааж болохоор байна`),
      explain: "Доголдолгүй ч таалагдаагүй гэдгээр буцааж болохоор бичигджээ. Барааны байдлыг нь заагаагүй бол хэрэглэсэн, сав баглаа боодолгүй барааг ч буцааж авахад хүрч болзошгүй.",
      advice: "Богино хугацаа тогтоож, хэрэглээгүй, иж бүрдэл нь бүтэн байхыг бичээрэй.",
      text: (_, c) => `${c.A.N} доголдолгүй барааг хүлээн авснаас хойш ____ хоногийн дотор, зөвхөн хэрэглээгүй, иж бүрдэл, сав баглаа боодол нь бүтэн байвал буцааж болно.`,
    },
    {
      id: "short",
      level: "care",
      when: (f, c) => buyer(c) && f.is("how", "faulty") && f.num("days") !== null && f.num("days")! <= 30 && !c.found("warranty").some((w) => w.is("cover", "set")),
      title: (f) => (f.num("days") ? `Доголдлыг ${f.num("days")} хоногийн дотор хэлэхээр байна` : "Доголдлыг зөвхөн авах үедээ хэлэхээр байна"),
      explain: `Гэрээнд баталгаат хугацаа заагаагүй бол бараа худалдан авагчийнх болсноос хойш зургаан сарын дотор илэрсэн доголдлоор шаардлага гаргаж болно гэж хуульд заасан. Энэ заалтаар дараа нь илэрсэн доголдлыг хүлээж авахгүй байж болзошгүй. ${SHOP}`,
      advice: "Хугацааг уртасгуулахыг хүсээрэй. Болохгүй бол энэ хугацаанд бүх зүйлийг нь шалгаж, доголдлыг бичгээр мэдэгдээрэй.",
      text: (_, c) => `${c.A.N} хүлээн авах үед илрүүлэх боломжгүй байсан доголдлыг хүлээн авснаас хойш 6 сарын дотор мэдэгдэж, арилгуулахыг шаардах эрхтэй.`,
      law: ["254.6", "HEHT-10.1", "HEHT-11.2"],
    },
  ],
};

const TITLE: Topic = {
  id: "title",
  label: "Бараа хэнийх болох, барьцаа",
  find: "The seller's statement that the goods or animals belong to the seller and are not pledged, seized or disputed; or a clause that says who answers if another person claims them. One entry.",
  fields: [{ id: "who", kind: "who", label: "Өөр хүн нэхвэл хэн хариуцах", ask: "the party that must answer or bears the loss if another person claims the goods" }],
  note: "Худалдагч бусдын эрхгүй, хэн нэгэн нэхэхээргүй барааг өгөх үүрэгтэй гэж хуульд заасан.",
  law: ["243.1", "252.1"],
  also: "эзэн барьцаа өмчлөгч маргаан",
  rules: [
    {
      id: "mine",
      level: "care",
      when: (f, c) => buyer(c) && f.is("who", "a"),
      title: "Барааг өөр хүн нэхвэл та өөрөө хариуцахаар байна",
      explain: "Худалдагч бусдын эрхгүй, хэн нэгэн нэхэхээргүй барааг өгөх үүрэгтэй гэж хуульд заасан. Энэ заалтаар бараа барьцаанд байсан, өөр эзэнтэй байсан ч бүх хохирол танд үлдэж болзошгүй.",
      advice: "Бараа худалдагчийнх, барьцаа, маргаангүй гэдгийг бичүүлж, өөр хүн нэхвэл худалдагч хариуцахаар солиулаарай.",
      text: (_, c) => `Бараа ${c.B.G} өмчлөлийнх бөгөөд барьцаанд байхгүй, битүүмжлэгдээгүй, маргаангүй. Гуравдагч этгээд бараанд эрхээ шаардвал ${c.B.n} учирсан хохирлыг хариуцна.`,
      law: ["243.1", "252.1"],
    },
  ],
  missing: {
    title: "Бараа худалдагчийнх, барьцаагүй гэдгийг бичээгүй",
    why: "Худалдагч бусдын эрхгүй, хэн нэгэн нэхэхээргүй барааг өгөх үүрэгтэй гэж хуульд заасан. Хуучин, үнэтэй эд зүйл, тоног төхөөрөмж, малыг хувь хүнээс авч байгаа бол үүнийг бичүүлчихвэл дараа нь нэхэхэд амар.",
    text: (c) => `Бараа ${c.B.G} өмчлөлийнх бөгөөд барьцаанд байхгүй, битүүмжлэгдээгүй, маргаангүй. Гуравдагч этгээд бараанд эрхээ шаардвал ${c.B.n} учирсан хохирлыг хариуцна.`,
    law: ["243.1", "252.1"],
    words: ["өмчлөл", "өмчлөгч", "барьцаа", "маргаангүй"],
    when: (c) => buyer(c) && c.org !== true,
  },
};

const HERD: Topic = {
  id: "herd",
  label: "Малын бүртгэл, гэрчилгээ",
  find: "Papers of livestock that is sold: the list of the animals with kind, age, sex, brand (им, тамга) or ear tag number, the certificate of origin (гарал үүслийн гэрчилгээ), the veterinary certificate (мал эмнэлгийн гэрчилгээ), and who gets them. One entry for each paper.",
  fields: [
    {
      id: "paper",
      kind: "choice",
      label: "Ямар бичиг",
      ask: "which paper",
      options: [
        { id: "list", label: "Малын жагсаалт", ask: "the list or register of the single animals" },
        { id: "origin", label: "Гарал үүслийн гэрчилгээ", ask: "the certificate of origin (гарал үүслийн гэрчилгээ)" },
        { id: "vet", label: "Мал эмнэлгийн гэрчилгээ", ask: "the veterinary certificate (мал эмнэлгийн гэрчилгээ)" },
      ],
    },
    { id: "who", kind: "who", label: "Хэн бүрдүүлэх", ask: "the party that must get or prepare it" },
  ],
  note: "Малыг бусдад шилжүүлэх гэрээнд мал бүрийн төрөл, нас, хүйс, им тамгыг бичсэн бүртгэл хавсаргана. Малын эзэн гарал үүслийн гэрчилгээ авна. Худалдах малыг сум, дүүргээс гаргахдаа мал эмнэлгийн гэрчилгээ авч бүртгүүлнэ гэж хуульд заасан.",
  law: ["L313-7.1.4", "L313-9.2", "L313-9.3", "L13026-7.4.2"],
  also: "мал им тамга ээмэг гэрчилгээ бүртгэл",
  rules: [
    {
      id: "self",
      level: "care",
      when: (f, c) => buyer(c) && f.is("paper", "origin") && f.is("who", "a"),
      title: "Малын гарал үүслийн гэрчилгээг танаар авахуулахаар байна",
      explain: "Малаа бусдад шилжүүлж байгаа эзэн нь гарал үүслийн гэрчилгээ авч, малын бүртгэлийг гэрээнд хавсаргах үүрэгтэй гэж хуульд заасан.",
      advice: "Гэрчилгээг худалдагч авч, малтай хамт өгөхөөр солиулаарай. Гэрчилгээгүй малыг замд гаргахаас болгоомжлоорой.",
      text: (_, c) => `${c.B.N} мал, мах бэлтгэх гарал үүслийн гэрчилгээг өөрийн зардлаар авч, малтай хамт ${c.A.d} хүлээлгэн өгнө.`,
      law: ["L313-7.1.4"],
    },
  ],
  whole: [
    {
      id: "noList",
      level: "care",
      when: (all, c) => (herd(c) && !all.some((f) => f.is("paper", "list")) && !all.some((f) => f.none("paper")) ? all : []),
      title: "Мал бүрийг бүртгэсэн жагсаалтыг дурдаагүй",
      explain: "Малыг бусдад шилжүүлэх гэрээнд мал бүрийн бүртгэлийг хавсаргаж, төрөл, нас, хүйс, им тамгыг нь тодорхой бичнэ гэж хуульд заасан. Жагсаалтгүй бол аль мал худалдсаныг нотлох ч хэцүү.",
      advice: "Мал бүрийн төрөл, нас, хүйс, зүс, им тамга, ээмгийн дугаарыг жагсааж, хоёр тал гарын үсэг зурж хавсаргаарай.",
      text: "Малын төрөл, нас, хүйс, зүс, им тамга, ээмгийн дугаарыг нэг бүрчлэн бичсэн бүртгэлийг гэрээнд хавсаргана. Энэ бүртгэл гэрээний салшгүй хэсэг байна.",
      law: ["L313-9.2", "L313-9.3"],
    },
  ],
  missing: {
    title: "Малын жагсаалт, гарал үүслийн гэрчилгээг дурдаагүй",
    why: "Малыг бусдад шилжүүлэх гэрээнд мал бүрийн төрөл, нас, хүйс, им тамгыг бичсэн бүртгэл хавсаргана, малын эзэн гарал үүслийн гэрчилгээ авна гэж хуульд заасан. Худалдах малыг сум, дүүргээс гаргахдаа мал эмнэлгийн гэрчилгээ ч авна.",
    text: (c) =>
      `Малын төрөл, нас, хүйс, зүс, им тамга, ээмгийн дугаарыг нэг бүрчлэн бичсэн бүртгэлийг гэрээнд хавсаргана. ${c.B.N} мал, мах бэлтгэх гарал үүслийн гэрчилгээ, малыг сум, дүүргээс гаргах бол мал эмнэлгийн гэрчилгээ авч, малтай хамт ${c.A.d} хүлээлгэн өгнө.`,
    law: ["L313-7.1.4", "L313-9.2", "L313-9.3", "L13026-7.4.2"],
    words: ["гэрчилгээ", "тамга", "ээмэг", "бүртгэл"],
    when: herd,
  },
};

const UNCOLLECTED: Topic = {
  id: "uncollected",
  label: "Барааг хугацаанд нь авахгүй бол",
  find: "What happens if the buyer does not collect or accept the goods in time: a storage fee, the seller sells them to somebody else, the buyer loses the goods or the money paid. One entry for each consequence.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу болох",
      ask: "the consequence",
      options: [
        { id: "fee", label: "Хадгалалтын хөлс төлнө", ask: "the buyer pays for storage" },
        { id: "sell", label: "Бусдад худалдана", ask: "the seller may sell the goods to somebody else, and the clause does not say that the buyer loses the money" },
        { id: "lost", label: "Бараа, мөнгөө алдана", ask: "the clause says that the buyer loses the right to the goods for good or that money already paid is not given back" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дараа", ask: "after how many days" },
  ],
  note: "Хугацаанд нь аваагүй барааг худалдагч хадгална, гарсан нэмэлт зардлаа нэхэж болно. Удаан авахгүй бол журмын дагуу худалдаж болох ч үүнийгээ долоо хоногийн дотор мэдэгдэж, зардлаа хасаад үлдсэн мөнгийг нөгөө талд өгнө гэж хуульд заасан.",
  law: ["258.1", "224.2.1", "259.1", "259.2"],
  also: "ирж авах хадгалах хадгалалт",
  rules: [
    {
      id: "lost",
      level: "care",
      when: (f, c) => buyer(c) && f.is("what", "lost"),
      title: "Барааг хугацаанд нь авахгүй бол бараа, мөнгөө алдахаар байна",
      explain: "Хуулиар бол худалдагч ирж аваагүй барааг хадгална. Удаан авахгүй бол журмын дагуу бусдад худалдаж болох ч үүнийгээ долоо хоногийн дотор мэдэгдэж, хадгалсан, худалдсан зардлаа хасаад үлдсэн мөнгийг нөгөө талд өгнө.",
      advice: "Урьдчилж мэдэгдэх, хэд хоног хадгалахыг бичүүлж, зөвхөн бодит зардлыг хасахаар засуулаарай.",
      text: (_, c) => `${c.A.N} барааг хугацаанд нь аваагүй бол ${c.B.n} бичгээр мэдэгдэж, 14 хоног хадгална. Энэ хугацаанд ч аваагүй бол барааг худалдаж, хадгалсан, худалдсан баримттай зардлаа хасаад үлдсэн мөнгийг ${c.A.d} шилжүүлнэ.`,
      law: ["258.1", "259.1", "259.2"],
    },
  ],
  missing: {
    title: "Худалдан авагч барааг ирж авахгүй бол яах нь бичигдээгүй",
    why: "Хуулиар та барааг хадгална, гарсан нэмэлт зардлаа нэхэж болно. Журмын дагуу бусдад худалдаж болох ч үүнийгээ долоо хоногийн дотор мэдэгдэж, зардлаа хасаад үлдсэн мөнгийг нь өгнө. Хугацаа, хөлсийг нь бичвэл маргаан багасна.",
    text: (c) => `${c.A.N} барааг хугацаанд нь аваагүй бол хадгалсан хоног тутамд ____________________ төгрөг төлнө. ${c.A.N} бичгээр мэдэгдсэнээс хойш 14 хоногийн дотор ч аваагүй бол ${c.B.n} барааг бусдад худалдаж, зардлаа хасаад үлдсэн мөнгийг ${c.A.d} шилжүүлнэ.`,
    law: ["258.1", "224.2.1", "259.1", "259.2"],
    words: ["ирж ав", "хадгалалт", "хүлээн аваагүй"],
    when: (c) => !buyer(c) && paidAhead(c),
  },
};

const FINE: Topic = {
  ...PENALTY,
  find: `${PENALTY.find} A fee for simply giving up the purchase or order belongs to locked, a storage fee belongs to uncollected.`,
};

const ENDS: Topic = {
  ...END,
  label: "Гэрээнээс татгалзах, цуцлах",
  find: "Who may end the sale or cancel the order (цуцлах, татгалзах), for what reason and with how much notice. One entry for each party and each reason. A clause that forbids or punishes giving up the order belongs to locked; taking delivered goods back after late payment belongs to late.",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f) => f.theirs() && f.is("ground", "free"),
      title: "Нөгөө тал шалтгаангүйгээр гэрээнээс гарч болохоор байна",
      explain: (_, c) => `${buyer(c) ? "Худалдагч үнэ өссөн, өөр хүн илүү үнэ санал болгосон үед ч захиалгыг тань болиулж болохоор ойлгогдоно." : "Худалдан авагч барааг бэлдсэний дараа ч болиод явж болохоор ойлгогдоно."} ${STANDARD}`,
      advice: "Зөвхөн нөгөө тал үүргээ зөрчсөн үед татгалзаж болохоор засуулаарай.",
      text: "Нэг тал үүргээ зөрчиж, бичгээр өгсөн 10 хоногийн хугацаанд арилгаагүй үед л нөгөө тал гэрээнээс татгалзаж болно.",
      law: ["225.1", "202.2.3"],
    },
    END.rules!.find((r) => r.id === "now")!,
  ],
  missing: undefined,
};

const GIVEUP: Topic = {
  ...LOCKED,
  label: "Худалдан авахаа, захиалгаа болих",
  find: "A clause that forbids a party to give up the purchase or order, or makes that party pay a fee or fine for giving it up. Money paid ahead that is simply not given back belongs to refund.",
  fields: [
    { id: "who", kind: "who", label: "Хэнд хамаатай", ask: "the party that may not give up, or pays for it" },
    {
      id: "how",
      kind: "choice",
      label: "Ямар үр дагавартай",
      ask: "what the clause says",
      options: [
        { id: "banned", label: "Болих эрхгүй", ask: "the party has no right to give up" },
        { id: "pay", label: "Төлбөр төлнө", ask: "the party may give up but pays a fee or fine" },
      ],
    },
    LEAVE_RATE,
  ],
  note: "Нэг тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол нөгөө тал гэрээнээс татгалзаж болно гэж хуульд заасан.",
  law: ["225.1"],
  also: "болих цуцлах буцах захиалга",
  rules: [
    {
      id: "banned",
      level: "care",
      when: (f) => f.mine() && f.is("how", "banned"),
      title: "Та гэрээнээс татгалзах эрхгүй гэжээ",
      explain: `Нөгөө тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол гэрээнээс татгалзаж болно гэж хуульд заасан. Энэ заалтаар тэр үед ч болих эрхгүй мэт ойлгогдоно. ${STANDARD}`,
      advice: "Нөгөө тал үүргээ зөрчсөн үед энэ нь хамаарахгүй гэдгийг бичүүлээрэй.",
      text: (_, c) => `Энэ заалт ${c.You.n} үүргээ зөрчиж, бичгээр өгсөн 10 хоногийн хугацаанд арилгаагүй үед хамаарахгүй. Ийм үед ${c.Me.n} гэрээнээс татгалзаж болно.`,
      law: ["225.1", "202.2.8"],
    },
    {
      id: "pay",
      level: "care",
      when: (f) => f.mine() && f.is("how", "pay"),
      title: "Болих юм бол та мөнгө төлөхөөр байна",
      explain: `Хэдэн төгрөг болохыг урьдчилж тооцоолоорой. Нөгөө тал үүргээ зөрчсөнөөс болж болиулсан үед ч төлөхөөр ойлгогдож болзошгүй. ${STANDARD}`,
      advice: "Нөгөө талын буруугаас болж болиулбал төлөхгүй гэдгээ бичүүлээрэй.",
      text: (_, c) => `${c.You.N} үүргээ зөрчсөнөөс болж ${c.Me.n} гэрээнээс татгалзсан бол ${c.Me.n} торгууль, нэмэлт төлбөр төлөхгүй.`,
      law: ["202.2.10", "202.2.15"],
    },
    COSTLY,
  ],
};

const ALTER: Topic = {
  ...CHANGE,
  label: "Үнэ, барааг өөрчлөх",
  find: "A clause that lets a party change the price, the goods (another model, colour or similar goods instead of the agreed ones) or another term after signing, or says how the contract may be changed. Putting off the delivery date belongs to term; a price in a foreign currency belongs to currency.",
  fields: [
    CHANGE.fields![0]!,
    CHANGE.fields![1]!,
    {
      id: "what",
      kind: "choice",
      label: "Юуг өөрчлөх",
      ask: "what may be changed",
      options: [
        { id: "price", label: "Үнийг", ask: "the price or a part of it" },
        { id: "goods", label: "Барааг", ask: "the goods: another model, colour, maker or similar goods" },
        { id: "other", label: "Бусад нөхцөлийг", ask: "another term, or the contract in general" },
      ],
    },
  ],
  note: "Нөхцөл байдал илт өөрчлөгдвөл талууд гэрээгээ нийцүүлэхийг бие биеэсээ шаардаж болно гэж хуульд заасан.",
  also: "үнэ нэмэх нэмэгдэх солих өөр загвар өөрчлөх",
  rules: [
    {
      id: "price",
      level: "care",
      when: (f, c) => buyer(c) && f.is("how", "alone") && f.is("who", "b") && f.is("what", "price"),
      title: "Тохирсны дараа ч худалдагч үнийг дангаараа нэмж болохоор байна",
      explain: `Худалдан авагч хэлэлцэн тохирсон үнийг төлдөг гэж хуульд заасан. Энэ заалтаар барааг авах хүртэл үнэ тань нэмэгдэж болзошгүй. ${STANDARD}`,
      advice: "Үнэ тогтмол байхаар, эсвэл нэмбэл та татгалзаж, төлсөн мөнгөө бүтнээр нь буцааж авахаар бичүүлээрэй.",
      text: (_, c) => `Гэрээний үнийг ${c.B.n} дангаараа нэмэхгүй. Үнийг зөвхөн талууд бичгээр тохиролцож өөрчилнө.`,
      law: ["243.1", "202.1"],
    },
    {
      id: "goods",
      level: "care",
      when: (f, c) => buyer(c) && f.is("how", "alone") && f.is("who", "b") && f.is("what", "goods"),
      title: "Худалдагч өөр загвар, өөр бараа өгч болохоор байна",
      explain: `Гэрээнд зааснаас өөр зүйлийг хүлээн авахаас татгалзаж болно гэж хуульд заасан. Энэ заалтаар тэр эрхээ алдах мэт ойлгогдоно. ${STANDARD}`,
      advice: "Солих бол урьдчилж танаас бичгээр зөвшөөрөл авахаар, зөвшөөрөхгүй бол мөнгийг буцаахаар засуулаарай.",
      text: (_, c) => `${c.B.N} барааг өөр загвар, өнгө, үйлдвэрлэгчийн бараагаар солихдоо ${c.A.abl} урьдчилан бичгээр зөвшөөрөл авна. ${c.A.N} зөвшөөрөөгүй бол ${c.B.n} төлсөн мөнгийг 10 хоногийн дотор бүтнээр нь буцаан төлнө.`,
      law: ["213.2", "202.2.4"],
    },
    {
      id: "other",
      level: "care",
      when: (f, c) => f.is("how", "alone") && f.theirs() && !f.mine() && !(buyer(c) && f.is("what", "price", "goods")),
      title: "Нөгөө тал гэрээний нөхцөлийг дангаараа өөрчилж болохоор байна",
      explain: `Та зөвшөөрөөгүй байхад гэрээ тань өөр болж болзошгүй. ${STANDARD}`,
      advice: "Өөрчлөлтийг зөвхөн хоёр тал бичгээр тохиролцож хийхээр засуулаарай.",
      text: "Гэрээний үнэ, нөхцөлийг зөвхөн талууд бичгээр харилцан тохиролцож өөрчилнө.",
      law: ["202.2.4"],
    },
  ],
};

export const GOODS: CheckDef = {
  key: "goods",
  what: "A sale of movable goods or animals: furniture, electronics, clothes, tools, equipment, livestock, bought in a shop or between private persons, also by instalments or as an advance order. Not a car, not real estate, not regular deliveries between businesses.",
  topics: [OBJECT, PAY, ADVANCE, CREDIT, LATE, HANDOVER, DELIVERY, RISK, WARRANTY, REPAIR, RETURNS, TITLE, HERD, OWNER, UNCOLLECTED, FINE, ENDS, GIVEUP, ALTER, FREED, FOREIGN],
  without: ["renew"],
  before: [
    { text: "Барааг авахаасаа өмнө нээж, асааж, ажиллуулж үзээд, зураг, бичлэг хийж үлдээгээрэй. Хүлээн авахдаа мэдэх боломжтой байсан доголдлоор дараа нь шаардлага гаргах эрхгүй гэж хуульд заасан.", law: ["255.1.1"], only: "a" },
    { text: "Мөнгийг гэрээнд нэр нь бичигдсэн худалдагчийн өөрийнх нь дансанд шилжүүлээрэй. Бэлнээр өгвөл хүлээн авсан баримт шаардаж авах эрхтэй.", law: ["236.3"], only: "a" },
    { text: "Үнэтэй эд зүйл, тоног төхөөрөмжийг хувь хүнээс авч байгаа бол барьцаанд байгаа эсэхийг хөдлөх хөрөнгийн барьцааны цахим бүртгэлээс шалгаарай. Энэ бүртгэл хүн бүрт нээлттэй.", law: ["L11220-37.1"], only: "a" },
    { text: "Барааг түрүүлж өгөхөөр тохироогүй бол мөнгө дансанд тань орсныг өөрөө шалгасны дараа өгөөрэй. Үнийг төлөх хүртэл барааг өөртөө үлдээж болно гэж хуульд заасан.", law: ["258.2"], only: "b" },
  ],
};
