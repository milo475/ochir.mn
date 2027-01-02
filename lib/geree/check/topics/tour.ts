import { DISPUTE, LIABILITY, PAPERS, PRICE, STANDARD } from "@/lib/geree/check/topics/general";
import { image, reader } from "@/lib/geree/check/topics/shared-c-learn";
import type { CheckCtx, CheckDef, Topic } from "@/lib/geree/check/types";
import { mnt, percent } from "@/lib/bichuuleh/text";

/**
 * Аяллын гэрээ. `a` — аялагч (жуулчин), `b` — аяллын компани (тур оператор, аяллын агент).
 * Иргэний хуулийн 370–378-ыг жуулчинд хохиролтойгоор өөрчилж болохгүй (379.1) тул түүнд харшилсан заалт «limit».
 * Хууль чимээгүй зүйл: үнэ нэмэх, хүн дүүрэхгүй бол цуцлах, шалтгаангүйгээр дундаас нь орхих, онцгой нөхцөлд мөнгө буцаах. Тэнд «care».
 * 377.1-ийн хоёр нөхцөл хамт байх уу, аль нэг нь хангалттай юу гэдэг тодорхойгүй: «компанийн өөрийн санаатай, болгоомжгүй үйлдэлд
 * хамаарахгүй» гэдэг нь аль ч уншлагад үнэн тул зөвхөн түүнийг хэлнэ.
 */
const abroad = (c: CheckCtx) => c.found("program").some((f) => f.is("where", "abroad"));
/** Үнэд юу багтсаныг тусад нь жагсаасан */
const listed = (c: CheckCtx) => c.found("extras").some((f) => f.is("kind", "in"));
const back = (c: CheckCtx) => `${c.B.N} баримтаар нотолсон зардлаа хасаж, үлдсэн мөнгийг 10 хоногийн дотор ${c.A.d} буцаан төлнө.`;
const withdraw = (c: CheckCtx) => `${c.A.N} аялал эхлэхээс өмнө хэдийд ч гэрээнээс татгалзаж болно. ${back(c)}`;
/** 378.1, 378.2 — уншигчийн талаас */
const right = (c: CheckCtx) =>
  reader(c)
    ? "Хуулиар та аялал эхлэхээс өмнө хэдийд ч татгалзаж, урьдчилж төлсөн мөнгөө буцааж авах эрхтэй. Компани тохирсон хөлсөө авахгүй, харин өөрт учирсан хохирлоо нэхэж болно."
    : "Хуулиар аялагч аялал эхлэхээс өмнө хэдийд ч татгалзаж, урьдчилж төлсөн мөнгөө буцааж авах эрхтэй. Та тохирсон хөлсөө авахгүй, харин өөрт учирсан хохирлоо нэхэж болно.";
const fix = (c: CheckCtx) => (reader(c) ? "засуулаарай" : "засаарай");
const FIXED = "Гэрээгээр үүнийг аялагчид хохиролтойгоор өөрчилж болохгүй.";
/** 373.1.2, 373.2 */
const ILL = "Өвдөх зэрэг хүндэтгэх шалтгаанаар явж чадахгүй болсноо мэдэгдсэн бол компани зөвхөн аль хэдийн үзүүлсэн үйлчилгээнийхээ хөлсийг авна.";
const ILL_B = "Аялагч хүндэтгэх шалтгаанаар явж чадахгүй болсноо мэдэгдсэн бол та зөвхөн аль хэдийн үзүүлсэн үйлчилгээнийхээ хөлсийг авна.";

const PROGRAM: Topic = {
  id: "program",
  label: "Аяллын хөтөлбөр",
  find: "Where the tour goes and what it consists of: the country or places, number of days, route, hotels and their class, meals, transport, sights, guide, or a programme attached to the contract. One entry for the whole description.",
  fields: [
    {
      id: "where",
      kind: "choice",
      label: "Хаашаа",
      ask: "where the tour goes",
      options: [
        { id: "inside", label: "Монгол дотор", ask: "places inside Mongolia" },
        { id: "abroad", label: "Гадаад улс", ask: "another country" },
      ],
    },
    {
      id: "detail",
      kind: "choice",
      label: "Хэр тодорхой",
      ask: "how the services are described",
      options: [
        { id: "named", label: "Буудал, хоол, унаа нь бичигдсэн, эсвэл хавсралттай", ask: "the clause names the hotel or its class, the meals or the transport, or refers to a programme attached to the contract" },
        { id: "loose", label: "Зөвхөн ерөнхий үгээр", ask: "only the destination or general words, with no hotel class, meals, transport or attached programme" },
      ],
    },
  ],
  note: "Аялал гэрээнд зааснаас муу болбол доголдлыг арилгуулахыг шаардаж, арилгасан хугацааг нь харгалзан үнийг бууруулж болно гэж хуульд заасан.",
  law: ["372.1", "372.2", "372.5"],
  also: "хөтөлбөр маршрут буудал хоол унаа үзвэр",
  rules: [
    {
      id: "loose",
      level: "care",
      when: (f, c) => reader(c) && f.is("detail", "loose"),
      title: (_, c) => (listed(c) ? "Өдөр бүрийн маршрут, хөтөлбөр нь тодорхой бичигдээгүй" : "Буудал, хоол, унаа нь тодорхой бичигдээгүй"),
      explain: (_, c) =>
        `Компани гэрээнд заасан аяллыг доголдолгүй явуулах үүрэгтэй гэж хуульд заасан. ${listed(c) ? "Үнэд юу багтсаныг дурдсан ч хаана, хэд хонож, юу үзэхийг бичээгүй" : "Харин гэрээнд буудал, хоол, унааг нэрлээгүй"} бол амласнаас муу үйлчилгээ авсан гэдгээ нотлох хэцүү.`,
      advice: "Өдөр бүрийн маршрут, буудлын нэр, зэрэглэл, хоолны тоо, унааг бичсэн хөтөлбөрийг гэрээндээ хавсаргуулаарай.",
      text: "Өдөр бүрийн маршрут, хоноглох газрын нэр, зэрэглэл, хоолны тоо, унаа, үзвэрийг хавсралтад заасан бөгөөд хавсралт нь энэ гэрээний салшгүй хэсэг болно.",
      law: ["372.1"],
    },
  ],
  missing: {
    title: "Аяллын хөтөлбөр бичигдээгүй",
    why: "Хаашаа, хэд хоног явах, ямар буудалд хоноглож, хэдэн удаа хооллохыг бичээгүй бол аялал амласнаас өөр болоход нотлох зүйлгүй үлдэнэ. Компани гэрээнд заасан аяллыг доголдолгүй явуулах үүрэгтэй гэж хуульд заасан.",
    text: "Аяллын хөтөлбөр: ____________________ (улс, газар), ____ хоног. Өдөр бүрийн маршрут, хоноглох газрын нэр, зэрэглэл, хоолны тоо, унаа, үзвэрийг хавсралтад заасан бөгөөд хавсралт нь энэ гэрээний салшгүй хэсэг болно.",
    law: ["372.1"],
    words: ["хөтөлбөр", "маршрут", "буудал", "хоног"],
  },
};

const FIRM: Topic = {
  id: "firm",
  label: "Аялал эрхлэх бүртгэл",
  find: "A statement that the company is a registered tour operator (тур оператор) or travel agent (аяллын агент), which other company runs the tour, or that the company is only an intermediary. The bare company name and its state registration number belong to parties, not here. One entry.",
  fields: [
    {
      id: "role",
      kind: "choice",
      label: "Компанийн үүрэг",
      ask: "how the company describes itself",
      options: [
        { id: "operator", label: "Тур оператор", ask: "a tour operator, or it runs the tour itself" },
        { id: "agent", label: "Аяллын агент", ask: "a travel agent that sells a tour run by another company, without denying its own responsibility" },
        { id: "broker", label: "Зөвхөн зуучилна, хариуцахгүй", ask: "it says that it only connects or mediates and is not itself responsible for the tour" },
      ],
    },
  ],
  note: "Тур оператор, аяллын агент аялал жуулчлалын мэргэжлийн холбоонд бүртгүүлсэн байна гэж хуульд заасан. Агент бусдын аяллыг зуучилж зардаг, өөрөө аялал зохион байгуулахыг хориглосон.",
  law: ["L16759637037101-6.4", "L16759637037101-26.1", "L16759637037101-7.1.1", "L16759637037101-8.1.1", "L16759637037101-8.2"],
  also: "бүртгэл зөвшөөрөл лиценз агент оператор",
  rules: [
    {
      id: "broker",
      level: "care",
      when: (f, c) => reader(c) && f.is("role", "broker"),
      title: "Компани зөвхөн зуучилна, хариуцахгүй гэжээ",
      explain: "Аялал муу болоход хэнээс нэхэхээ мэдэхгүй үлдэж болзошгүй. Хуулиар аялагчтай гэрээ хийсэн тур оператор ч, аяллын агент ч тохирсон үйлчилгээг үзүүлэх үүрэг хүлээж, буруугаасаа болсон хохирлыг төлнө.",
      advice: "Аяллыг яг аль компани явуулж, хэн хариуцахыг нэрээр нь бичүүлээрэй.",
      text: (_, c) => `Аяллыг ____________________ ХХК (бүртгэлийн дугаар ____________________) зохион байгуулна. ${c.B.N} энэ гэрээгээр хүлээсэн үүргийн биелэлтийг ${c.A.G} өмнө өөрөө хариуцна.`,
      law: ["370.1", "374.1"],
    },
  ],
  missing: {
    title: "Аялал эрхлэх бүртгэл нь бичигдээгүй",
    why: (c) =>
      reader(c)
        ? "Тур оператор, аяллын агент аялал жуулчлалын мэргэжлийн холбоонд бүртгүүлсэн байна гэж хуульд заасан. Бүртгэлгүй бол мөнгө төлөхөөсөө өмнө шалтгааныг нь асуугаарай."
        : "Тур оператор, аяллын агент аялал жуулчлалын мэргэжлийн холбоонд бүртгүүлсэн байна гэж хуульд заасан. Дугаараа бичвэл аялагч эргэлзэхгүй.",
    text: (c) => `${c.B.N} нь аялал жуулчлалын мэргэжлийн холбоонд бүртгэлтэй ____________________ (тур оператор, аяллын агент) бөгөөд бүртгэлийн дугаар нь ____________________ байна.`,
    law: ["L16759637037101-6.4", "L16759637037101-26.1"],
    words: ["тур оператор", "аяллын агент", "бүртгэлтэй"],
  },
};

const FEE: Topic = {
  ...PRICE,
  label: "Аяллын төлбөр",
  find: "The price of the tour and when it is paid. One entry. What the price includes belongs to extras, a later increase to raise.",
  fields: [
    { id: "sum", kind: "money", label: "Дүн", ask: "the price of the tour in төгрөг, for one person if both are given" },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ төлөх",
      ask: "when it is paid",
      options: [
        { id: "now", label: "Бүгдийг гэрээ хийхдээ", ask: "the whole price at once when the contract is signed or the place is booked" },
        { id: "parts", label: "Урьдчилгаа, дараа нь үлдсэнийг", ask: "a part first, the rest later" },
        { id: "later", label: "Аяллын өмнө, эсвэл дараа", ask: "the whole price at a later date than the signing" },
      ],
    },
  ],
  note: "Аяллын компани үйлчилгээ бүрд цахим төлбөрийн баримт олгоно гэж хуульд заасан.",
  law: ["L16759637037101-6.8"],
  rules: [
    {
      id: "now",
      level: "care",
      when: (f, c) => reader(c) && f.is("when", "now"),
      title: "Бүх мөнгийг гэрээ хийхдээ төлөхөөр байна",
      explain: "Аялал цуцлагдах, хөтөлбөр өөрчлөгдөхөд мөнгөө эргүүлж авах гэж хөөцөлдөхөд хүрч болзошгүй. Хэсэгчлэн төлбөл танд үлдэх эрсдэл бага.",
      advice: "Урьдчилгаа өгөөд, үлдсэнийг аялал эхлэхийн өмнө төлөхөөр санал болгоорой. Мөнгийг хувь хүний биш, компанийн дансанд шилжүүлж, баримтаа хадгалаарай.",
      text: (_, c) => `${c.A.N} аяллын төлбөрийн ____ хувийг гэрээ байгуулах өдөр, үлдсэнийг аялал эхлэхээс ____ хоногийн өмнө ${c.B.G} ____________________ дансанд шилжүүлнэ.`,
    },
  ],
};

const EXTRAS: Topic = {
  id: "extras",
  label: "Үнэд багтсан, багтаагүй зүйл",
  find: "What the price covers and does not cover, and payments on top of it: tips, entrance tickets, optional trips, baggage, single room, visa fee. One entry for the list of what is included, one for the list of what is not included, one for each further payment that every traveller has to make.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Аль нь",
      ask: "what the clause is",
      options: [
        { id: "in", label: "Багтсан зүйлс", ask: "a list of what the price covers" },
        { id: "out", label: "Багтаагүй зүйлс", ask: "a list of what the price does not cover" },
        { id: "must", label: "Нэмж заавал төлөх", ask: "a payment on top of the price that every traveller must make, for example a daily tip or service charge" },
      ],
    },
  ],
  also: "нэмэлт төлбөр цайны мөнгө тасалбар тийз",
  rules: [
    {
      id: "must",
      level: "care",
      when: (f, c) => reader(c) && f.is("kind", "must"),
      title: "Үнээс гадна заавал төлөх мөнгө байна",
      explain: "Аяллын жинхэнэ зардал гэрээнд бичсэн үнээс их гарна. Хүн, хоног бүрээр нь үржүүлж, нийт дүнг бодоорой.",
      advice: "Нийт хэд болохыг асууж, аяллын үнэд оруулах, эсвэл яг дүнг нь гэрээнд бичихийг хүсээрэй.",
      text: "Аяллын төлбөрт багтаагүй, заавал төлөх зардал нийт ____________________ төгрөг байна. Үүнээс өөр нэмэлт төлбөр авахгүй.",
    },
  ],
  missing: {
    title: "Төлбөрт юу багтсан нь бичигдээгүй",
    why: "Тийз, буудал, хоол, тасалбар, даатгал, визийн хураамжийн аль нь үнэд орсон нь тодорхойгүй бол замд нэмэлт төлбөр, маргаан гардаг.",
    text: (c) => `Аяллын төлбөрт дараах зүйл багтсан: ____________________. ${c.A.N} дараах зардлыг өөрөө төлнө: ____________________.`,
    words: ["багт", "үнэд орсон", "төлбөрт орсон"],
  },
};

const RAISE: Topic = {
  id: "raise",
  label: "Аяллын үнэ нэмэх",
  find: "Whether the price of the tour may go up after signing, for example because of the exchange rate, fuel, ticket or hotel prices. Changes of the hotel, route or dates belong to change.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж нэмэх",
      ask: "when the price may go up",
      options: [
        { id: "free", label: "Компани шийдвэл", ask: "whenever the company decides; no reason is named" },
        { id: "reason", label: "Ханш, тийз, шатахууны үнээс болж", ask: "for a named reason such as the exchange rate, fuel, ticket or hotel prices, without the traveller's consent" },
        { id: "never", label: "Нэмэхгүй, эсвэл тохиролцоно", ask: "it does not go up, or only if both parties agree" },
      ],
    },
    {
      id: "out",
      kind: "choice",
      label: "Татгалзвал",
      ask: "what the traveller may do if the price goes up",
      options: [{ id: "leave", label: "Мөнгөө буцааж авна", ask: "the traveller may refuse and gets the money back" }],
    },
  ],
  also: "үнэ нэмэх нэмэгдэх ханш доллар",
  rules: [
    {
      id: "alone",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "free", "reason") && f.none("out"),
      title: (f) => (f.is("how", "reason") ? "Ханш, тийзний үнээс болж аяллын төлбөр нэмэгдэж болохоор байна" : "Компани аяллын төлбөрийг дангаараа нэмж болохоор байна"),
      explain: `Гарын үсэг зурсны дараа хэдээр нэмэгдэх нь тодорхойгүй. ${STANDARD} Нэмсэн үнэтэй санал нийлэхгүй бол аялал эхлэхээс өмнө татгалзаж, урьдчилж төлсөн мөнгөө буцааж авч болно, гэхдээ компани хохирлоо нэхэж болдог.`,
      advice: "Үнэ нэмэхгүй гэж бичүүлээрэй. Болохгүй бол нэмэх дээд хувь, татгалзвал мөнгөө бүтнээр нь буцааж авахыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} аяллын төлбөрийг дангаараа нэмэхгүй. Төлбөр нэмэгдэх бол ${c.A.n} гэрээнээс татгалзаж, төлсөн мөнгөө бүтнээр нь буцаан авч болно.`,
      law: ["202.1", "378.1", "378.2"],
    },
  ],
};

const SWAP: Topic = {
  id: "change",
  label: "Хөтөлбөр, буудал, өдөр өөрчлөх",
  find: "Whether the company may change the programme, route, hotel, transport, flight, guide or any other term after signing, and how. An increase of the price belongs to raise; a tour that is cancelled or moved to another date belongs to group.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Яаж өөрчлөх",
      ask: "how the change is made",
      options: [
        { id: "alone", label: "Компани дангаараа", ask: "the company decides alone; telling the traveller is not consent" },
        { id: "equal", label: "Зөвхөн ижил, илүү чанартайгаар", ask: "only something of the same or better class may be given instead, or the price is reduced" },
        { id: "agree", label: "Хоёр тал тохиролцоно", ask: "only by agreement of both parties" },
      ],
    },
  ],
  note: "Аялал гэрээнд зааснаас муу болбол доголдлыг арилгуулахыг шаардаж, арилгасан хугацааг нь харгалзан үнийг бууруулж болно гэж хуульд заасан.",
  law: ["372.1", "372.2", "372.5"],
  also: "хөтөлбөр буудал солих өөрчлөх маршрут",
  rules: [
    {
      id: "alone",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "alone"),
      title: "Компани хөтөлбөр, буудлыг дангаараа өөрчилж болохоор байна",
      explain: `Доогуур зэрэглэлийн буудал, богиноссон хөтөлбөрийг ч та зөвшөөрсөн мэт болно. Хуулиар аялал гэрээнд зааснаас муу болбол доголдлыг арилгуулахыг шаардаж, арилгасан хугацааг нь харгалзан үнийг бууруулж болно. ${FIXED}`,
      advice: "Зөвхөн зайлшгүй үед, ижил эсвэл илүү зэрэглэлийнхээр, нэмэлт төлбөргүй солихоор засуулаарай.",
      text: (_, c) => `Цаг агаар, зам, аюулгүй байдлаас болж хөтөлбөрийг зайлшгүй өөрчлөх бол ${c.B.n} ${c.A.d} нэн даруй мэдэгдэж, тухайн үйлчилгээг ижил, эсхүл илүү чанартай үйлчилгээгээр нэмэлт төлбөргүй солино. Бусад өөрчлөлтийг талууд бичгээр тохиролцоно.`,
      law: ["372.1", "372.2", "372.5", "379.1"],
    },
  ],
};

const QUIT: Topic = {
  id: "quit",
  label: "Аялалд явахаа болих",
  find: "What the traveller pays or loses for withdrawing before the tour starts, whatever the reason: a percentage or sum that the company keeps, a scale by days left, or a refund. One entry for each step of a scale. A refused visa belongs to visa; leaving after the start belongs to leave; a tour cancelled or moved by the company belongs to group.",
  fields: [
    {
      id: "back",
      kind: "choice",
      label: "Мөнгө",
      ask: "what happens to the money that the traveller has paid",
      options: [
        { id: "never", label: "Огт буцаахгүй", ask: "nothing is given back (also when only a prepayment was paid and the company keeps it), or the full price is due" },
        { id: "part", label: "Тогтсон хувь, дүн суутгана", ask: "the company keeps a fixed percentage or a fixed sum" },
        { id: "loss", label: "Бодит зардлыг суутгана", ask: "the company keeps only costs that it really had" },
        { id: "full", label: "Бүтнээр нь буцаана", ask: "everything is given back" },
      ],
    },
    { id: "keep", kind: "percent", max: 100, label: "Суутгах хувь", ask: "the percentage of the price that the company keeps; empty if no percentage is written or only the percentage given back is written" },
  ],
  note: "Аялагч аялал эхлэхээс өмнө хэдийд ч татгалзаж, урьдчилж төлсөн мөнгөө буцааж авах эрхтэй. Компани өөрт учирсан хохирлоо нэхэж болно гэж хуульд заасан.",
  law: ["378.1", "378.2"],
  also: "болих цуцлах татгалзах явахгүй суутгал",
  rules: [
    {
      id: "never",
      level: "limit",
      when: (f) => f.is("back", "never") || (f.is("back", "part") && (f.num("keep") ?? 0) >= 100),
      title: "Аялалд явахаа больвол мөнгийг буцаахгүй гэжээ",
      explain: (_, c) => `${right(c)} ${reader(c) ? ILL : ILL_B} ${FIXED}`,
      advice: (_, c) => (reader(c) ? "Зөвхөн баримттай зардлыг хасаж, үлдсэнийг буцаахаар засуулаарай." : "Бодитоор гарсан, баримттай зардлаа хасаад, үлдсэнийг буцаахаар засаарай."),
      text: (_, c) => withdraw(c),
      law: ["378.1", "378.2", "373.1.2", "373.2", "379.1"],
    },
    {
      id: "part",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "part") && (f.num("keep") ?? 0) < 100,
      title: (f) => (f.num("keep") ? `Явахаа больвол төлбөрийн ${percent(String(f.num("keep")))} хувийг суутгахаар байна` : "Явахаа больвол тогтсон хэмжээгээр суутгахаар байна"),
      explain: (f) =>
        `${f.num("keep") ? `Жишээ нь 2 000 000 төгрөг төлсөн бол ${mnt(Math.round(f.num("keep")! * 20_000))} компанид үлдэнэ. ` : ""}Хуулиар компани зөвхөн өөрт учирсан хохирлоо нэхдэг тул суутгал бодит хохирлоос их байвал зөрүүг нь нэхэж болно. ${ILL}`,
      advice: "«Бодит зардлыг, гэхдээ энэ хувиас ихгүй» гэж засуулаарай. Тийз, буудлын аль нь буцаагддаггүйг урьдчилж асуугаарай.",
      text: (_, c) => `${c.A.N} аялал эхлэхээс өмнө татгалзвал ${c.B.n} зөвхөн баримтаар нотолсон зардлаа, гэхдээ аяллын төлбөрийн ____ хувиас ихгүй дүнг хасаж, үлдсэнийг 10 хоногийн дотор буцаан төлнө.`,
      law: ["378.1", "378.2", "373.1.2", "373.2", "379.1"],
    },
  ],
  missing: {
    title: "Аялалд явахаа больвол мөнгө яах нь бичигдээгүй",
    why: (c) => `${right(c)} Ямар зардал хасах, хэзээ буцаахыг бичвэл маргаангүй.`,
    text: withdraw,
    law: ["378.1", "378.2"],
    words: ["татгалз", "цуцл", "цуцал", "буцаа", "болих", "суутга"],
  },
};

const VISA: Topic = {
  id: "visa",
  label: "Виз",
  find: "The visa: who obtains it, who prepares the papers, and what happens to the money if it is refused or late. One entry per separate rule.",
  fields: [
    {
      id: "back",
      kind: "choice",
      label: "Виз гарахгүй бол",
      ask: "what happens to the price of the tour if the visa is refused or late",
      options: [
        { id: "never", label: "Аяллын мөнгийг буцаахгүй", ask: "the price or the prepayment of the tour is not given back" },
        { id: "part", label: "Тогтсон хувь, дүн суутгана", ask: "a fixed percentage or sum of the tour price is kept" },
        { id: "costs", label: "Визийн хураамж, бодит зардлыг хасна", ask: "only the visa fee or costs that the company really had are kept, or everything is given back" },
      ],
    },
  ],
  note: "Гадаадад хувийн хэргээр зорчих иргэн тухайн улсын виз авахыг өөрөө хариуцна гэж хуульд заасан. Тур оператор, аяллын агент визийн бичиг баримт бүрдүүлэх үйлчилгээ үзүүлж болно.",
  law: ["L345-6#1", "L16759637037101-7.1.3", "L16759637037101-8.1.2"],
  also: "виз элчин татгалзах",
  rules: [
    {
      id: "never",
      level: "limit",
      when: (f) => f.is("back", "never"),
      title: "Виз гарахгүй бол аяллын мөнгийг буцаахгүй гэжээ",
      explain: (_, c) => `${right(c)} Виз гараагүй үед ч ялгаагүй. ${FIXED}`,
      advice: (_, c) => (reader(c) ? "Визийн хураамж, буцаагддаггүй тийз зэрэг баримттай зардлаас бусдыг буцаахаар засуулаарай." : "Визийн хураамж, буцаагддаггүй тийз зэрэг баримттай зардлаа хасаад, үлдсэнийг буцаахаар засаарай."),
      text: (_, c) => `Виз олгохоос татгалзсан, эсхүл аялал эхлэхээс өмнө гараагүй бол ${c.B.n} визийн хураамж, баримтаар нотолсон зардлыг хасаж, үлдсэн мөнгийг 10 хоногийн дотор ${c.A.d} буцаан төлнө.`,
      law: ["378.1", "378.2", "379.1"],
    },
    {
      id: "part",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "part"),
      title: "Виз гарахгүй бол тогтсон хэмжээгээр суутгахаар байна",
      explain: "Виз олгох эсэхийг тухайн улс шийддэг. Хуулиар аялал эхлэхээс өмнө татгалзвал компани зөвхөн өөрт учирсан хохирлоо нэхдэг тул суутгал түүнээс их байвал зөрүүг нь нэхэж болно.",
      advice: "Визийн хураамж, баримттай зардлыг л хасахаар засуулаарай.",
      text: (_, c) => `Виз олгохоос татгалзсан, эсхүл аялал эхлэхээс өмнө гараагүй бол ${c.B.n} визийн хураамж, баримтаар нотолсон зардлыг хасаж, үлдсэн мөнгийг 10 хоногийн дотор ${c.A.d} буцаан төлнө.`,
      law: ["378.1", "378.2", "379.1"],
    },
  ],
  missing: {
    title: "Виз гарахгүй бол яах нь бичигдээгүй",
    why: (c) => `Визгүй зорчдог улс бол энэ хамаарахгүй. Виз олгох эсэхийг тухайн улс шийддэг тул гарахгүй байх эрсдэл үргэлж бий. ${right(c)}`,
    text: (c) => `Виз олгохоос татгалзсан, эсхүл аялал эхлэхээс өмнө гараагүй бол ${c.B.n} визийн хураамж, баримтаар нотолсон зардлыг хасаж, үлдсэн мөнгийг 10 хоногийн дотор ${c.A.d} буцаан төлнө.`,
    law: ["378.1", "378.2"],
    words: ["виз"],
    when: abroad,
  },
};

const GROUP: Topic = {
  id: "group",
  label: "Компани аяллыг цуцлах, хойшлуулах",
  find: "The company cancels the tour or moves it to another date for its own reasons, for example because too few people have signed up, and what the traveller then gets. One entry per separate rule. Weather, epidemics and other emergencies belong to force.",
  fields: [
    {
      id: "back",
      kind: "choice",
      label: "Мөнгө",
      ask: "what the traveller gets",
      options: [
        { id: "never", label: "Мөнгө буцаахгүй", ask: "the money is not given back" },
        { id: "move", label: "Зөвхөн өөр өдөр, өөр аялал", ask: "only another date, another tour or a voucher; a refund is not mentioned" },
        { id: "part", label: "Зардал хасаад буцаана", ask: "the money is given back less costs or a percentage" },
        { id: "full", label: "Бүтнээр буцаана, эсвэл аялагч сонгоно", ask: "all the money is given back, or the traveller may choose between the money and another date" },
      ],
    },
    { id: "notice", kind: "count", unit: "хоног", label: "Хэд хоногийн өмнө мэдэгдэх", ask: "how many days before the start the company tells the traveller" },
    {
      id: "why",
      kind: "choice",
      label: "Ямар үед",
      ask: "when the company may do it",
      options: [
        { id: "any", label: "Хүссэн үедээ", ask: "whenever the company decides or finds it necessary; no reason is named" },
        { id: "named", label: "Нэрлэсэн шалтгаанаар", ask: "for a named reason, for example too few people" },
      ],
    },
  ],
  note: "Аялал болоогүй, эсвэл зохих ёсоор зохион байгуулаагүй бол аялагч үр ашиггүй өнгөрүүлсэн хугацаандаа мөнгөн нөхөн төлбөр шаардаж болно гэж хуульд заасан.",
  law: ["374.2"],
  also: "хүн дүүрэхгүй хойшлох цуцлагдах болохгүй",
  rules: [
    {
      id: "never",
      level: "limit",
      when: (f) => f.is("back", "never"),
      title: "Компани аяллыг цуцалсан ч мөнгө буцаахгүй гэжээ",
      explain: (_, c) =>
        `${reader(c) ? "Хуулиар та" : "Хуулиар аялагч"} аялал эхлэхээс өмнө хэдийд ч татгалзаж, урьдчилж төлсөн мөнгөө буцааж авах эрхтэй. Аялал болоогүй бол үр ашиггүй өнгөрүүлсэн хугацаандаа ч мөнгөн нөхөн төлбөр шаардаж болно. ${FIXED}`,
      advice: (_, c) => (reader(c) ? "Аялал болохгүй бол мөнгийг бүтнээр нь, тоогоор бичсэн хугацаанд буцаахаар засуулаарай." : "Аялал болохгүй бол мөнгийг бүтнээр нь буцаахаар засаарай."),
      text: (_, c) => `Аялал болохгүй, эсхүл хойшлох бол ${c.B.n} энэ тухай аялал эхлэхээс ____ хоногийн өмнө мэдэгдэж, төлсөн мөнгийг 10 хоногийн дотор ${c.A.d} бүтнээр нь буцаан төлнө. ${c.A.N} хүсвэл оронд нь өөр өдрийн аялал сонгож болно.`,
      law: ["378.1", "374.2", "379.1"],
    },
    {
      id: "move",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "move"),
      title: "Аялал хойшлоход мөнгөө буцааж авах тухай бичигдээгүй",
      explain: "Шинэ өдөр, өөр аялал танд таарахгүй байж болно. Хуулиар та аялал эхлэхээс өмнө хэдийд ч татгалзаж, урьдчилж төлсөн мөнгөө буцааж авах эрхтэй. Аялал болоогүй бол үр ашиггүй өнгөрүүлсэн хугацаандаа ч мөнгөн нөхөн төлбөр шаардаж болно.",
      advice: "Шинэ өдөр таарахгүй бол мөнгөө бүтнээр нь буцааж авахаа бичүүлээрэй.",
      text: (_, c) => `Аялал болохгүй, эсхүл хойшлох бол ${c.A.n} мөнгөө 10 хоногийн дотор бүтнээр нь буцаан авах, эсхүл өөр өдрийн аялалд явахаа өөрөө сонгоно.`,
      law: ["378.1", "374.2"],
    },
    {
      id: "part",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "part"),
      title: "Компани өөрөө цуцалсан ч мөнгөнөөс суутгахаар байна",
      explain: "Аялал болохгүй байгаа нь таны буруу биш. Хуулиар аялал болоогүй бол үр ашиггүй өнгөрүүлсэн хугацаандаа ч мөнгөн нөхөн төлбөр шаардаж болно.",
      advice: "Компанийн шалтгаанаар болохгүй бол мөнгийг бүтнээр нь буцаахаар засуулаарай.",
      text: (_, c) => `${c.B.G} шалтгаанаар аялал болохгүй, эсхүл хойшилсон бол ${c.B.n} төлсөн мөнгийг 10 хоногийн дотор ${c.A.d} бүтнээр нь буцаан төлнө.`,
      law: ["374.2"],
    },
    {
      id: "any",
      level: "care",
      when: (f, c) => reader(c) && f.is("why", "any"),
      title: "Компани аяллыг шалтгаан нэрлэхгүйгээр цуцалж болохоор байна",
      explain: `Чөлөө авч, бусад захиалгаа хийчихсэн хойно тань аялал цуцлагдаж болзошгүй. ${STANDARD} Аялал болоогүй бол үр ашиггүй өнгөрүүлсэн хугацаандаа мөнгөн нөхөн төлбөр шаардаж болно гэж хуульд заасан.`,
      advice: "Ямар шалтгаанаар, хэд хоногийн өмнө мэдэгдэж цуцлахыг нэрлэн бичүүлээрэй.",
      text: (_, c) => `${c.B.N} аяллыг зөвхөн ____________________ шалтгаанаар, аялал эхлэхээс дор хаяж 14 хоногийн өмнө ${c.A.d} мэдэгдэж цуцалж болно. Энэ тохиолдолд төлсөн мөнгийг 10 хоногийн дотор бүтнээр нь буцаан төлнө.`,
      law: ["202.2.3", "374.2"],
    },
    {
      id: "late",
      level: "care",
      when: (f, c) => reader(c) && f.num("notice") !== null && f.num("notice")! < 7,
      title: "Аялал болохгүйг дөнгөж эхлэхийн өмнө мэдэгдэхээр байна",
      explain: "Та чөлөө авч, бусад захиалгаа хийчихсэн байж болзошгүй. Хуулиар аялал болоогүй бол үр ашиггүй өнгөрүүлсэн хугацаандаа мөнгөн нөхөн төлбөр шаардаж болно.",
      advice: "Дор хаяж 14 хоногийн өмнө мэдэгдэхээр засуулаарай.",
      text: (_, c) => `Аялал болохгүй, эсхүл хойшлох бол ${c.B.n} энэ тухай аялал эхлэхээс дор хаяж 14 хоногийн өмнө ${c.A.d} мэдэгдэнэ.`,
      law: ["374.2"],
    },
  ],
};

const FORCE: Topic = {
  id: "force",
  label: "Онцгой нөхцөл, цаг агаар, тахал",
  find: "What happens to the tour, the money and the cost of going home in an emergency outside the control of both parties (давагдашгүй хүчин): weather, natural disaster, epidemic, war, closed borders.",
  fields: [
    {
      id: "back",
      kind: "choice",
      label: "Мөнгө",
      ask: "what happens to the money that the traveller has paid",
      options: [
        { id: "never", label: "Буцаахгүй", ask: "it is not given back" },
        { id: "some", label: "Бүгдийг, эсвэл хэсгийг буцаана", ask: "all or a part of it is given back, or it is used for a later tour" },
      ],
    },
    { id: "home", kind: "who", label: "Буцах зардлыг хэн төлөх", ask: "the party that pays for bringing the traveller home, also if the clause says that this party pays all extra costs; both if they share it; empty if only other costs are named, such as extra hotel nights" },
  ],
  note: "Урьдчилан мэдэх боломжгүй онцгой нөхцөл аялалд ноцтой саад болбол аль ч тал гэрээг дуусгавар болгож болно. Аялагчийг буцаах зардлыг хоёр тал тэнцүү хариуцна гэж хуульд заасан.",
  law: ["373.4"],
  also: "цаг агаар тахал гамшиг дайн хил хаагдах давагдашгүй",
  rules: [
    {
      id: "home",
      level: "limit",
      when: (f) => f.is("home", "a"),
      title: "Онцгой нөхцөлд буцах зардлыг бүгдийг аялагч төлөхөөр байна",
      explain: `Урьдчилан мэдэх боломжгүй онцгой нөхцөлөөс болж гэрээ дуусгавар болбол аялагчийг буцаах зардлыг хоёр тал тэнцүү хариуцна гэж хуульд заасан. ${FIXED}`,
      advice: (_, c) => `Буцах зардлыг тэнцүү хуваахаар ${fix(c)}.`,
      text: (_, c) => `Урьдчилан мэдэх боломжгүй онцгой нөхцөл байдлын улмаас гэрээ дуусгавар болбол ${c.A.acc} буцаах зардлыг талууд тэнцүү хуваан төлнө.`,
      law: ["373.4", "379.1"],
    },
    {
      id: "never",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "never"),
      title: "Онцгой нөхцөлд мөнгө буцаахгүй гэжээ",
      explain: "Онцгой нөхцөл аялалд ноцтой саад болбол аль ч тал гэрээг дуусгавар болгож болно. Аялал эхлээгүй бол та хэдийд ч татгалзаж, урьдчилж төлсөн мөнгөө буцааж авах эрхтэй, компани өөрт учирсан хохирлоо нэхэж болно гэж хуульд заасан.",
      advice: "Аваагүй үйлчилгээнд ногдох мөнгийг буцаахаар засуулаарай.",
      text: (_, c) => `Онцгой нөхцөл байдлын улмаас аялал болоогүй, эсхүл дундаасаа зогссон бол ${c.B.n} үзүүлээгүй үйлчилгээнд ногдох төлбөрийг 10 хоногийн дотор ${c.A.d} буцаан төлнө.`,
      law: ["373.4", "378.1", "378.2"],
    },
  ],
};

const LEAVE: Topic = {
  id: "leave",
  label: "Хоцрох, дундаас нь орхих",
  find: "The traveller misses the departure, does not use a part of the services, falls ill on the way or leaves the tour before its end: the money for the unused part and the cost of the way home. Being sent away by the company for bad behaviour or for breaking the rules belongs to end.",
  fields: [
    {
      id: "back",
      kind: "choice",
      label: "Ашиглаагүй үйлчилгээний мөнгө",
      ask: "what happens to the money for services not used",
      options: [
        { id: "never", label: "Буцаахгүй", ask: "it is not given back" },
        { id: "some", label: "Бүгдийг, эсвэл хэсгийг буцаана", ask: "all or a part of it is given back" },
      ],
    },
    { id: "home", kind: "who", label: "Буцах зардлыг хэн төлөх", ask: "the party that pays for the way home" },
    {
      id: "why",
      kind: "choice",
      label: "Ямар шалтгаанаар",
      ask: "for which reasons the clause applies",
      options: [
        { id: "any", label: "Өвдсөн ч мөн адил, эсвэл шалтгаан ялгаагүй", ask: "also for illness or another good reason, or the clause makes no difference between reasons" },
        { id: "own", label: "Зөвхөн өөрийн буруу, дур зоргоос болбол", ask: "only if the traveller is at fault or has no good reason, for example is late or leaves without permission" },
      ],
    },
  ],
  note: "Хүндэтгэх шалтгаанаар аялалд оролцож чадахгүй болсноо мэдэгдсэн бол компани зөвхөн үзүүлсэн үйлчилгээнийхээ хөлсийг авна гэж хуульд заасан.",
  law: ["373.1.2", "373.2"],
  also: "хоцрох өвдөх дундаас орхих буцах",
  rules: [
    {
      id: "never",
      level: "care",
      when: (f, c) => reader(c) && f.is("why", "any") && (f.is("back", "never") || f.is("home", "a")),
      title: (f) => (f.is("back", "never") ? "Аяллыг дундаас нь орхивол мөнгө буцаахгүй гэжээ" : "Аяллыг дундаас нь орхивол буцах зардлаа та төлөхөөр байна"),
      explain: "Өвдсөн үед ч мөн адил гэж ойлгогдож болзошгүй. Хуулиар хүндэтгэх шалтгаанаар үргэлжлүүлж чадахгүй болсноо мэдэгдвэл компани зөвхөн үзүүлсэн үйлчилгээнийхээ хөлсийг авна. Гэрээгээр буцааж хүргэх үүрэг хүлээсэн бол тэр зардлыг компани хариуцна.",
      advice: "Өвдсөн, гэр бүлд нь гачигдал гарсан үед энэ заалт хамаарахгүй гэж нэмүүлээрэй.",
      text: (_, c) => `${c.A.N} хүндэтгэн үзэх шалтгаанаар аяллыг үргэлжлүүлж чадахгүй болсноо мэдэгдсэн бол ${c.B.n} үзүүлээгүй үйлчилгээнд ногдох төлбөрийг буцаан төлж, гэрээнд заасан буцах тээврийг өөрийн зардлаар хангана.`,
      law: ["373.1.2", "373.2", "373.3"],
    },
  ],
};

const REFUND: Topic = {
  id: "refund",
  label: "Мөнгө буцаах журам",
  find: "A general sentence about money already paid that names no particular case: for example that paid money is never given back, or within how many days refunds are paid. A sentence that gives a number of days for a refund is entered here even if it also belongs to quit, visa, group, force or leave.",
  fields: [
    {
      id: "back",
      kind: "choice",
      label: "Буцаах эсэх",
      ask: "what the general sentence says",
      options: [
        { id: "never", label: "Ямар ч үед буцаахгүй", ask: "money once paid is not given back; no particular case is named" },
        { id: "some", label: "Буцаана", ask: "money is given back in full or in part" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days within which the money is given back (a month is 30)" },
  ],
  note: "Мөнгө буцаах хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор төлнө гэж хуульд заасан.",
  law: ["208.3"],
  also: "буцаах буцааж авах мөнгөө урьдчилгаа",
  rules: [
    {
      id: "never",
      level: "limit",
      when: (f) => f.is("back", "never"),
      title: "Төлсөн мөнгийг буцаахгүй гэжээ",
      explain: (_, c) => `${right(c)} Аялал доголдолтойгоос болж гэрээ дуусгавар болбол компани зөвхөн доголдолгүй үзүүлсэн үйлчилгээнийхээ хөлсийг авна. ${FIXED}`,
      advice: (_, c) => (reader(c) ? "Энэ заалтыг хасуулж, ямар үед, хэдийг, хэзээ буцаахыг бичүүлээрэй." : "Энэ заалтыг хасаж, ямар үед, хэдийг, хэзээ буцаахаа бичээрэй."),
      text: (_, c) => `${withdraw(c)} ${c.B.G} шалтгаанаар аялал болоогүй бол төлсөн мөнгийг бүтнээр нь буцаан төлнө.`,
      law: ["378.1", "378.2", "373.1.1", "373.1.3", "373.2", "379.1"],
    },
    {
      id: "long",
      level: "care",
      when: (f, c) => reader(c) && (f.num("days") ?? 0) > 30,
      title: (f) => `Мөнгийг ${f.num("days")} хоногийн дотор буцаахаар байна`,
      explain: "Буцах мөнгөө удаан хүлээнэ. Хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор төлнө гэж хуульд заасан.",
      advice: "Хугацааг 10 хоног болгуулахыг хүсээрэй.",
      text: (_, c) => `${c.B.N} буцаах мөнгийг 10 хоногийн дотор ${c.A.d} шилжүүлнэ.`,
      law: ["208.3"],
    },
  ],
  whole: [
    {
      id: "noTerm",
      level: "care",
      when: (all, c) => (reader(c) && all.length > 0 && all.every((f) => f.none("days") && f.is("back", "some")) ? all : []),
      title: "Мөнгийг хэзээ буцаах нь бичигдээгүй",
      explain: "Хугацаа бичээгүй бол шаардсанаас хойш 10 хоногийн дотор төлнө гэж хуульд заасан. Гэрээндээ бичүүлбэл нэхэхэд амар.",
      advice: "Буцаах хоногийг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} буцаах мөнгийг 10 хоногийн дотор ${c.A.d} шилжүүлнэ.`,
      law: ["208.3"],
    },
  ],
  missing: {
    title: "Мөнгийг хэд хоногийн дотор буцаах нь бичигдээгүй",
    why: "Аялал болохгүй, эсвэл аялагч болих үед мөнгө буцаах нь удаашрах нь элбэг. Хугацаа тохироогүй бол шаардсанаас хойш 10 хоногийн дотор төлнө гэж хуульд заасан.",
    text: (c) => `${c.B.N} буцаах мөнгийг 10 хоногийн дотор ${c.A.d} шилжүүлнэ.`,
    law: ["208.3"],
    words: ["буцаа", "буцаж"],
  },
};

const REPLACE: Topic = {
  id: "replace",
  label: "Оронд нь өөр хүн явуулах",
  find: "Whether the traveller may send another person instead of himself or herself, or change the name on the booking, and what it costs.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Болох эсэх",
      ask: "what the clause says",
      options: [
        { id: "ban", label: "Болохгүй", ask: "it is not allowed" },
        { id: "fee", label: "Тогтсон төлбөртэй", ask: "it is allowed for a fixed fee, percentage or fine" },
        { id: "may", label: "Болно", ask: "it is allowed, or allowed with the company's consent, with no fixed fee" },
      ],
    },
  ],
  note: "Аялагч аялал эхлэхээс өмнө оронд нь өөр хүн явуулах хүсэлт гаргаж болно. Компани тэр хүн аялалд тохирохгүй гэж үзвэл өөр хүнээр солихыг шаардаж, гарсан нэмэлт зардлаа нэхэж болно гэж хуульд заасан.",
  law: ["371.1", "371.2", "371.3"],
  also: "өөр хүн нэр солих шилжүүлэх",
  rules: [
    {
      id: "ban",
      level: "limit",
      when: (f) => f.is("how", "ban"),
      title: "Оронд нь өөр хүн явуулахыг хориглосон байна",
      explain: `Хуулиар аялагч аялал эхлэхээс өмнө оронд нь өөр хүн явуулах хүсэлт гаргах эрхтэй. Компани тэр хүн аялалд тохирохгүй гэж үзвэл өөр хүнээр солихыг шаардаж, гарсан нэмэлт зардлаа нэхэж болно. ${FIXED}`,
      advice: (_, c) => (reader(c) ? "Хоригийг хасуулж, нэмэлт зардлыг төлөөд солих боломж бичүүлээрэй." : "Хоригийг хасаж, нэмэлт зардлыг төлөөд солих боломж бичээрэй."),
      text: (_, c) => `${c.A.N} аялал эхлэхээс өмнө оронд нь өөр хүн аялуулах хүсэлт гаргаж болно. Үүнээс болж бодитоор гарсан нэмэлт зардлыг ${c.A.n} төлнө.`,
      law: ["371.1", "371.2", "371.3", "379.1"],
    },
    {
      id: "fee",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "fee"),
      title: "Аялах хүнийг солиход тогтсон төлбөр авахаар байна",
      explain: "Хуулиар компани зөвхөн үүнээс болж гарсан нэмэлт зардлаа нэхдэг. Тогтсон төлбөр түүнээс их байж болзошгүй.",
      advice: "Тийзний нэр солих зэрэг бодитоор гарсан зардлыг л төлөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} аялал эхлэхээс өмнө оронд нь өөр хүн аялуулах хүсэлт гаргаж болно. Үүнээс болж бодитоор гарсан нэмэлт зардлыг ${c.A.n} төлнө.`,
      law: ["371.1", "371.3"],
    },
  ],
};

const OTHERS: Topic = {
  id: "others",
  label: "Нислэг, буудал, хөтчийн хариуцлага",
  find: "Who answers for airlines, carriers, hotels, guides and other performers: delayed or cancelled flights, lost baggage, overbooked hotels, poor service. A sentence that frees the company from responsibility in general belongs to liability.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Компани",
      ask: "what the clause says about the company",
      options: [
        { id: "free", label: "Хариуцахгүй", ask: "the company is not responsible for them" },
        { id: "own", label: "Хариуцна, туслана", ask: "the company is responsible for them, or arranges another flight, hotel or service at its own cost" },
      ],
    },
  ],
  note: "Үүргээ өөр хүн, байгууллагаар гүйцэтгүүлсэн тал тэдний үйлдлээс нөгөө талд учирсан хохирлыг хариуцна гэж хуульд заасан.",
  law: ["219.5"],
  also: "нислэг хойшлох цуцлагдах ачаа тээш алдагдах буудал",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "free"),
      title: "Нислэг, буудал, хөтчөөс болсон хохирлыг компани хариуцахгүй гэжээ",
      explain: "Хуулиар үүргээ өөр хүн, байгууллагаар гүйцэтгүүлсэн тал тэдний үйлдлээс учирсан хохирлыг хариуцна. Аяллын компани хариуцлагаа гэрээгээр хязгаарлаж болох ч үйлчилгээний хөлсийг гурав дахин өсгөсөнтэй тэнцэх хэмжээгээр хязгаарлана. Тийзээ та өөрөө тусад нь авсан бол нислэгийн асуудлаар авиакомпанид нь хандана.",
      advice: "Аяллын үнэд багтсан тийз, буудал, унаа, хөтчийг компани өөрөө хариуцахаар засуулаарай.",
      text: (_, c) => `${c.B.N} аяллын төлбөрт багтсан тээвэр, буудал, хөтөч зэрэг үйлчилгээг өөр этгээдээр гүйцэтгүүлсэн ч тэдний буруугаас ${c.A.d} учирсан хохирлыг хариуцна.`,
      law: ["219.5", "377.1"],
    },
  ],
};

const ANSWER: Topic = {
  ...LIABILITY,
  find: "A sentence that frees the company from paying for damage in general, limits how much it pays, or puts every risk (health, life, belongings) on the traveller. What airlines, hotels or guides do belongs to others; emergencies belong to force.",
  fields: [
    { id: "who", kind: "who", label: "Хэнийг чөлөөлсөн", ask: "the party that is freed or protected" },
    {
      id: "scope",
      kind: "choice",
      label: "Ямар хэмжээнд",
      ask: "how far it goes",
      options: [
        { id: "all", label: "Ямар ч хохирлыг хариуцахгүй", ask: "that party is not responsible for any damage, or for accidents, health or life in general, and no exception is made for damage that it causes itself" },
        { id: "price", label: "Аяллын үнээс ихгүй", ask: "that party pays at most the price of the tour or a part of it" },
        { id: "three", label: "Аяллын үнийг гурав дахин өсгөснөөс ихгүй", ask: "that party pays at most three times the price of the tour" },
        { id: "sum", label: "Тогтсон дүнгээс ихгүй", ask: "that party pays at most a fixed sum of money" },
        { id: "some", label: "Тодорхой тохиолдолд л", ask: "that party is not responsible only in named cases that it does not cause, for example the traveller's own fault, or only for belongings that the traveller keeps himself or herself" },
      ],
    },
  ],
  note: "Аяллын компани хариуцлагаа гэрээгээр үйлчилгээний хөлсийг гурав дахин өсгөсөнтэй тэнцэх хэмжээгээр хязгаарлаж болно. Компанийн өөрийн санаатай, болгоомжгүй үйлдлээс болсон хохиролд энэ хамаарахгүй гэж хуульд заасан.",
  law: ["377.1", "377.1.1"],
  also: "хариуцахгүй хохирол эрсдэл осол гэмтэл",
  rules: [
    {
      id: "all",
      level: "limit",
      when: (f) => f.is("who", "b") && f.is("scope", "all"),
      title: "Компани ямар ч хохирол хариуцахгүй гэжээ",
      explain: `Хуулиар компанийн буруугаас аялал муу болбол аялагч хөлсийг бууруулахаас гадна учирсан хохирлоо нөхөн төлүүлэхийг шаардаж болно. Компани хариуцлагаа хязгаарлаж болох ч үйлчилгээний хөлсийг гурав дахин өсгөсөн дүнгээс доогуур болгож болохгүй. Өөрийн санаатай, болгоомжгүй үйлдлээс болсон хохиролд хязгаар огт хамаарахгүй. ${FIXED}`,
      advice: (_, c) => (reader(c) ? "Энэ заалтыг хасуулах, эсвэл зөвхөн онцгой нөхцөлд хамаарахаар засуулаарай." : "Энэ заалтыг хасах, эсвэл зөвхөн онцгой нөхцөлд хамаарахаар засаарай."),
      text: (_, c) => `${c.B.N} өөрийн буруугаас ${c.A.d} учирсан хохирлыг нөхөн төлнө. Урьдчилан мэдэх, зайлсхийх боломжгүй онцгой нөхцөл байдлаас болсон бол энэ хамаарахгүй.`,
      law: ["374.1", "377.1", "377.1.1", "379.1"],
    },
    {
      id: "price",
      level: "limit",
      when: (f) => f.is("who", "b") && f.is("scope", "price"),
      title: "Компанийн төлөх хохирлыг аяллын үнээр хязгаарлажээ",
      explain: `Хариуцлагаа гэрээгээр хязгаарлах бол үйлчилгээний хөлсийг гурав дахин өсгөсөнтэй тэнцэх хэмжээгээр хязгаарлахыг хууль зөвшөөрдөг. Компанийн өөрийн санаатай, болгоомжгүй үйлдлээс болсон хохиролд энэ хязгаар ч хамаарахгүй. ${FIXED}`,
      advice: (_, c) => (reader(c) ? "Хязгаарыг хасуулах, эсвэл аяллын үнийг гурав дахин өсгөсөн дүн болгуулаарай." : "Хязгаарыг хасах, эсвэл аяллын үнийг гурав дахин өсгөсөн дүн болгож засаарай."),
      text: (_, c) => `${c.B.G} хариуцлага аяллын төлбөрийг гурав дахин өсгөсөнтэй тэнцэх хэмжээнээс хэтрэхгүй. ${c.B.G} санаатай, болгоомжгүй үйлдлээс учирсан хохиролд энэ хязгаар хамаарахгүй.`,
      law: ["377.1", "377.1.1", "379.1"],
    },
    {
      id: "sum",
      level: "care",
      when: (f, c) => reader(c) && f.is("who", "b") && f.is("scope", "sum"),
      title: "Компанийн төлөх хохирлыг тогтсон дүнгээр хязгаарлажээ",
      explain: `Хариуцлагаа гэрээгээр хязгаарлах бол үйлчилгээний хөлсийг гурав дахин өсгөсөнтэй тэнцэх хэмжээгээр хязгаарлахыг хууль зөвшөөрдөг. Гэрээнд бичсэн дүн аяллын үнийг гурав дахин өсгөснөөс бага эсэхийг бодоорой. Компанийн өөрийн санаатай, болгоомжгүй үйлдлээс болсон хохиролд энэ хязгаар хамаарахгүй.`,
      advice: "Дүнг аяллын үнийг гурав дахин өсгөснөөс багагүй болгуулаарай.",
      text: (_, c) => `${c.B.G} хариуцлага аяллын төлбөрийг гурав дахин өсгөсөнтэй тэнцэх хэмжээнээс хэтрэхгүй. ${c.B.G} санаатай, болгоомжгүй үйлдлээс учирсан хохиролд энэ хязгаар хамаарахгүй.`,
      law: ["377.1", "377.1.1"],
    },
  ],
};

const CLAIM: Topic = {
  id: "claim",
  label: "Гомдол гаргах хугацаа",
  find: "How and by when the traveller complains: reporting a fault on the spot, or the last day for claims after the tour. The time in which the company must answer a complaint does not belong here.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуны хугацаа",
      ask: "what the clause is about",
      options: [
        { id: "spot", label: "Аяллын үед мэдэгдэх", ask: "reporting a fault during the tour so that it can be put right" },
        { id: "after", label: "Аяллын дараа шаардлага гаргах", ask: "the last day for complaints or claims after the tour; later ones are not accepted" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days after the end of the tour (a month is 30; 0 if nothing is accepted after the tour)" },
  ],
  note: "Доголдлыг өөрийн буруугаас мэдэгдээгүй бол аяллын үнийг бууруулахгүй. Доголдлыг өөрөө арилгасан зардал, хохирлоо аялал дууссанаас хойш гурван сарын дотор нэхнэ гэж хуульд заасан.",
  law: ["372.6", "375.1"],
  also: "гомдол санал хохирол нэхэх хугацаа",
  rules: [
    {
      id: "short",
      level: "limit",
      when: (f) => f.is("what", "after") && f.num("days") !== null && f.num("days")! < 89,
      title: (f) => (f.num("days") ? `Аяллын дараа гомдол гаргах хугацааг ${f.num("days")} хоног болгожээ` : "Аяллын дараа гомдол хүлээж авахгүй гэжээ"),
      explain: `Аялагч доголдлыг өөрөө арилгасан зардал, хохирлоо нэхэх шаардлагаа аялал дууссанаас хойш гурван сарын дотор гаргаж болно гэж хуульд заасан. ${FIXED}`,
      advice: (_, c) => (reader(c) ? "Хугацааг гурван сар болгуулаарай. Доголдол гарвал зураг авч, тэр дор нь мэдэгдэж байх нь нотлоход тустай." : "Хугацааг гурван сар болгож засаарай."),
      text: (_, c) => `${c.A.N} гомдлын шаардлагаа аялал дууссанаас хойш гурван сарын дотор ${c.B.d} гаргаж болно.`,
      law: ["375.1", "372.3", "374.1", "379.1"],
    },
  ],
};

const INSURANCE: Topic = {
  id: "insurance",
  label: "Даатгал",
  find: "Insurance: the liability insurance of the company, the accident, health or travel insurance of the traveller, who buys it, or a statement that there is none. One entry per kind.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Ямар даатгал",
      ask: "which insurance the clause is about",
      options: [
        { id: "firm", label: "Компанийн хариуцлагын даатгал", ask: "the company's own liability insurance" },
        { id: "own", label: "Аялагчийн даатгал", ask: "accident, health or travel insurance of the traveller" },
        { id: "none", label: "Даатгалгүй", ask: "there is no insurance, or the traveller goes without it at his or her own risk" },
      ],
    },
  ],
  note: "Тур оператор, аяллын агент алдаанаасаа учруулсан хохирлыг нөхөх хариуцлагын даатгалтай байна. Өндөр уулын авиралт, усны гүнд шумбах, авто спорт, нисдэг тэрэг, агнуурын аялалд оролцогч гэнэтийн ослын даатгалтай байна гэж хуульд заасан.",
  law: ["L16759637037101-14.1", "L16759637037101-14.2"],
  also: "даатгал осол эмчилгээ",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => reader(c) && f.is("kind", "none"),
      title: "Даатгалгүй явахаар бичигджээ",
      explain: "Замд өвдөж, гэмтвэл эмчилгээний зардлаа өөрөө гаргахад хүрч болзошгүй. Хуулиар тур оператор, аяллын агент алдаанаасаа учруулсан хохирлыг нөхөх хариуцлагын даатгалтай байна. Өндөр уулын авиралт, усны гүнд шумбах, авто спорт, нисдэг тэрэг, агнуурын аялалд оролцогчийг гэнэтийн ослын даатгалд хамруулах ажлыг компани зохион байгуулна.",
      advice: "Компанийн хариуцлагын даатгалын дугаарыг асууж бичүүлээрэй. Өөрийн ослын, эрүүл мэндийн даатгалаа ч авахыг бодоорой.",
      text: (_, c) => `${c.B.N} үйл ажиллагаандаа гаргасан алдаанаас ${c.A.d} учруулсан хохирлыг нөхөн төлөх хариуцлагын даатгалтай байна. Даатгалын компани, гэрээний дугаар: ____________________.`,
      law: ["L16759637037101-14.1", "L16759637037101-14.2", "L16759637037101-14.4"],
    },
  ],
  missing: {
    title: "Даатгалын талаар бичигдээгүй",
    why: "Тур оператор, аяллын агент алдаанаасаа учруулсан хохирлыг нөхөх хариуцлагын даатгалтай байна гэж хуульд заасан. Аялагчийн өөрийнх нь өвдөх, гэмтэх зардлыг тусад нь даатгуулдаг.",
    text: (c) => `${c.B.N} үйл ажиллагаандаа гаргасан алдаанаас ${c.A.d} учруулсан хохирлыг нөхөн төлөх хариуцлагын даатгалтай байна. Даатгалын компани, гэрээний дугаар: ____________________.`,
    law: ["L16759637037101-14.1"],
    words: ["даатгал", "даатгуул"],
  },
};

const BOND: Topic = {
  id: "bond",
  label: "Буцаж ирэх барьцаа",
  find: "A deposit, pledge or guarantee (барьцаа, дэнчин, батлан даалт) that the traveller or a relative gives so that the traveller comes back in time or keeps to the rules, when it is given back and when it is lost. A prepayment of the price does not belong here.",
  fields: [
    { id: "sum", kind: "money", label: "Дүн", ask: "the deposit in төгрөг" },
    { id: "days", kind: "count", unit: "хоног", label: "Буцаж ирснээс хойш хэд хоногт", ask: "within how many days after the return it is given back (0 if on the same day)" },
    {
      id: "lost",
      kind: "choice",
      label: "Ямар үед алдах",
      ask: "when it is lost",
      options: [
        { id: "stay", label: "Буцаж ирээгүй бол", ask: "only if the traveller does not come back in time" },
        { id: "any", label: "Журам зөрчсөн бол ч", ask: "also for other breaches, for example leaving the group or being late" },
      ],
    },
  ],
  also: "барьцаа дэнчин батлан даалт буцаж ирэх",
  rules: [
    {
      id: "any",
      level: "care",
      when: (f, c) => reader(c) && f.is("lost", "any"),
      title: (f) => (f.num("sum") ? `Буцаж ирсэн ч журам зөрчвөл ${mnt(f.num("sum")!)}ийн барьцаагаа алдана` : "Буцаж ирсэн ч журам зөрчвөл барьцаагаа алдахаар байна"),
      explain: "Барьцааг авч үлдэх нь үүргээ зөрчсөний төлөө мөнгө төлөхтэй адил. Хуулиар ийм төлбөр буюу анзын хэмжээ илт их байвал шүүх багасгаж болно.",
      advice: "Зөвхөн хугацаандаа буцаж ирээгүй үед авч үлдэхээр засуулаарай.",
      text: (_, c) => `${c.B.N} барьцаа мөнгийг зөвхөн ${c.A.n} аяллын хугацаа дуусахад буцаж ирээгүй тохиолдолд авч үлдэнэ. Бусад тохиолдолд буцаж ирснээс хойш 3 хоногийн дотор бүтнээр нь буцаан өгнө.`,
      law: ["232.1", "232.8"],
    },
  ],
  whole: [
    {
      id: "noTerm",
      level: "care",
      when: (all, c) => (reader(c) && all.length > 0 && all.every((f) => f.none("days")) ? all : []),
      title: "Барьцаа мөнгийг хэзээ буцааж өгөх нь бичигдээгүй",
      explain: "Буцаж ирснийхээ дараа «удахгүй өгнө» гээд удаашрахаас сэргийлж өдрийг нь тохироорой. Мөнгө өгсөн баримтаа заавал аваарай.",
      advice: "Буцаж ирснээс хойш хэд хоногийн дотор өгөхийг тоогоор бичүүлээрэй.",
      text: (_, c) => `${c.B.N} ${c.A.n} аяллаас буцаж ирснээс хойш 3 хоногийн дотор барьцаа мөнгийг бүтнээр нь буцаан өгнө.`,
    },
  ],
};

const KIDS: Topic = {
  id: "kids",
  label: "Хүүхэд аялах",
  find: "Children on the tour: the parents' permission, who travels with them, who looks after them, their price.",
  fields: [
    {
      id: "with",
      kind: "choice",
      label: "Хэнтэй явах",
      ask: "who the child travels with",
      options: [
        { id: "parent", label: "Эцэг эх, асран хамгаалагч", ask: "a parent or legal guardian" },
        { id: "other", label: "Өөр хүн, эсвэл ганцаараа", ask: "a teacher, group leader or another adult, or nobody" },
      ],
    },
  ],
  note: "Насанд хүрээгүй хүн гадаадад хувийн хэргээр эцэг, эх, асран хамгаалагч, харгалзан дэмжигчийнхээ хамт явна гэж хуульд заасан. Тэдэнгүй хүүхдийг хилээр гаргахад хяналт тавьж, хүүхэд хамгааллын байгууллагад мэдэгддэг.",
  law: ["L345-7#1", "L345-7#3"],
  also: "хүүхэд зөвшөөрөл эцэг эх",
  rules: [
    {
      id: "other",
      level: "care",
      when: (f, c) => abroad(c) && f.is("with", "other"),
      title: "Хүүхэд эцэг эхгүйгээр гадаад явахаар байна",
      explain: "Насанд хүрээгүй хүн гадаадад хувийн хэргээр эцэг, эх, асран хамгаалагч, харгалзан дэмжигчийнхээ хамт явна гэж хуульд заасан. Тэдэнгүй бол хил дээр итгэмжлэл, дагалдаж яваа хүн, хаашаа ямар зорилгоор явж байгааг шалгадаг тул хилээс буцах эрсдэлтэй.",
      advice: "Явахаасаа өмнө хилийн шалгалтад ямар бичиг хэрэгтэйг лавлаж, эцэг эхийн итгэмжлэлийг бэлдээрэй. Хэн хүүхдийг хариуцахыг нэрээр нь бичүүлээрэй.",
      text: (_, c) => `Хүүхдийг аяллын туршид ____________________ (нэр, утас) хариуцан дагалдаж, аюулгүй байдлыг нь хангана. ${c.B.N} эцэг, эх, асран хамгаалагчийн бичгээр өгсөн итгэмжлэлийг хилийн шалгалтад зориулан урьдчилан бүрдүүлнэ.`,
      law: ["L345-7#1", "L345-7#3", "L554-5.8.1"],
    },
  ],
};

const STOP: Topic = {
  id: "end",
  label: "Зөрчлөөс болж гэрээг цуцлах",
  find: "One party ends the contract because the other breaks it: the company cancels the booking or sends the traveller away for late payment or bad behaviour, or the traveller ends it because the company does not do what it promised. One entry for each party. The traveller's change of mind before the start belongs to quit; a tour cancelled for too few people or at the company's wish to group; emergencies to force.",
  fields: [
    { id: "who", kind: "who", label: "Хэн цуцлах", ask: "the party that may end it" },
    { id: "notice", kind: "count", unit: "хоног", label: "Засах хугацаа", ask: "days given to put the breach right; 0 if it says at once or without notice" },
    {
      id: "paid",
      kind: "choice",
      label: "Төлсөн мөнгө",
      ask: "what happens to the money that the traveller has paid when the company ends the contract",
      options: [
        { id: "kept", label: "Компанид үлдэнэ", ask: "it is not given back" },
        { id: "back", label: "Буцаана", ask: "all or a part of it is given back" },
      ],
    },
  ],
  note: "Аяллын доголдлоос үлэмж хохирол учирсан, эсвэл компани тогтоосон хугацаанд доголдлыг арилгаагүй бол аялагч гэрээг дуусгавар болгож болно гэж хуульд заасан.",
  law: ["373.1.1", "373.1.3"],
  also: "цуцлах хасах зөрчил хоцрох",
  rules: [
    {
      id: "kept",
      level: "care",
      when: (f, c) => reader(c) && f.theirs() && f.is("paid", "kept"),
      title: "Компани гэрээг цуцалбал төлсөн мөнгийг тань буцаахгүй гэжээ",
      explain: "Хуулиар гэрээнээс татгалзвал талууд авсан зүйлээ харилцан буцааж, үүргээ зөрчсөн тал нөгөөгийнхөө хохирлыг төлдөг. Бүх мөнгийг авч үлдэх нь компанийн хохирлоос хамаагүй их байж болзошгүй.",
      advice: "Зөвхөн баримттай зардлыг хасаад, үлдсэнийг буцаахаар засуулаарай.",
      text: (_, c) => `${c.A.N} үүргээ зөрчсөн бол ${c.B.n} бичгээр мэдэгдэж, засах 7 хоногийн хугацаа өгнө. Энэ хугацаанд засаагүй бол ${c.B.n} гэрээг цуцалж болно. ${back(c)}`,
      law: ["205.1", "227.1"],
    },
    {
      id: "now",
      level: "care",
      when: (f, c) => reader(c) && f.theirs() && f.num("notice") === 0,
      title: "Зөрчлөө засах хугацаа өгөхгүйгээр цуцлахаар байна",
      explain: `Төлбөрөө нэг өдөр хоцроосон ч захиалга тань цуцлагдаж болзошгүй. Хуульд эхлээд нэмэлт хугацаа өгөх, эсвэл сануулахаар заасан. ${STANDARD}`,
      advice: "Эхлээд сануулж, засах хугацаа өгөхөөр засуулаарай.",
      text: (_, c) => `${c.A.N} үүргээ зөрчсөн бол ${c.B.n} бичгээр мэдэгдэж, засах 7 хоногийн хугацаа өгнө. Энэ хугацаанд засаагүй бол ${c.B.n} гэрээг цуцалж болно.`,
      law: ["225.1", "225.2", "202.2.9"],
    },
  ],
  whole: [
    {
      id: "oneSided",
      level: "care",
      when: (all, c) => (c.found("quit").length === 0 && all.some((f) => f.theirs() && !f.mine()) && !all.some((f) => f.mine()) ? all.filter((f) => f.theirs()) : []),
      title: "Цуцлах эрхийг зөвхөн нөгөө талд бичжээ",
      explain: (_, c) =>
        reader(c)
          ? "Таны эрхийг гэрээнд дурдаагүй ч хуулиар та аялал эхлэхээс өмнө хэдийд ч татгалзаж болно. Аяллын доголдлоос үлэмж хохирол учирсан, эсвэл компани таны өгсөн хугацаанд доголдлыг арилгаагүй бол гэрээг дуусгавар болгож болно."
          : "Таны эрхийг гэрээнд дурдаагүй ч хуулиар аялагч үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол та гэрээнээс татгалзаж болно. Гэрээндээ бичвэл маргаангүй.",
      advice: (_, c) => (reader(c) ? "Өөрийн эрхээ бас бичүүлээрэй." : "Өөрийн эрхээ бас бичээрэй."),
      text: (_, c) => `${c.A.N} аялал эхлэхээс өмнө хэдийд ч гэрээнээс татгалзаж болно. Аль нэг тал үүргээ зөрчиж, бичгээр өгсөн хугацаанд арилгаагүй бол нөгөө тал гэрээнээс татгалзаж болно.`,
      law: ["378.1", "373.1.1", "373.1.3", "225.1"],
    },
  ],
};

const MEDIATE: Topic = {
  ...DISPUTE,
  note: "Гэрээндээ арбитраар шийдүүлэхээр тохироогүй бол маргааныг шүүх шийднэ. Хууль, гэрээнд өөрөөр заагаагүй бол аяллын маргааныг аялал жуулчлалын мэргэжлийн холбооны дэргэдэх эвлэрүүлэн зуучлагчаар шийдвэрлүүлж ч болно.",
  law: ["IHSH-13.3", "L16759637037101-13.2"],
};

/**
 * Компани виз мэдүүлэх, тийз авахын тулд паспортыг түр авах нь хэвийн. Торгууль зөвхөн барьцаалсанд хамаарна (Зөрчлийн тухай 15.24.2);
 * «хадгална» гэдэг нь барьцаа мөн эсэх нь гэрээний үгнээс мэдэгдэхгүй тул тэнд «care».
 */
const PASSPORT: Topic = {
  ...PAPERS,
  fields: [
    ...PAPERS.fields!,
    {
      id: "why",
      kind: "choice",
      label: "Юунд зориулж",
      ask: "what the document is kept for",
      options: [
        { id: "pledge", label: "Барьцаанд", ask: "as a pledge or security (барьцаа), so that the traveller comes back, pays or keeps to the rules" },
        { id: "visa", label: "Виз, тийз, бүртгэлд түр авна", ask: "only for a visa application, tickets, the border or the hotel registration" },
        { id: "keep", label: "Зүгээр хадгална", ask: "for safe keeping, or no purpose is stated" },
      ],
    },
  ],
  note: "Гадаад паспорт, иргэний үнэмлэхийг барьцаалсан, барьцаалуулсан хүн, байгууллагыг торгохоор хуульд заасан.",
  law: ["L12695-15.24#2"],
  rules: [
    { ...PAPERS.rules![0]!, when: (f) => f.is("what", "id") && !f.is("why", "visa") },
    { ...PAPERS.rules![1]!, when: (f) => f.is("what", "pass") && f.is("why", "pledge") },
    {
      id: "hold",
      level: "care",
      when: (f) => f.is("who", "a") && f.is("what", "pass") && f.is("why", "keep"),
      title: "Аялагчийн паспортыг компани авч үлдэхээр байна",
      explain: (_, c) =>
        reader(c)
          ? "Паспорт тань өөрт тань байхгүй бол эмнэлэгт хандах, эрт буцах хэрэг гарахад хүндрэлтэй. Гадаад паспортыг барьцаалсан, барьцаалуулсан хүн, байгууллагыг торгохоор хуульд заасан тул энэ нь барьцаа биш гэдгийг тодруулаарай."
          : "Гадаад паспортыг барьцаалсан хүн, байгууллагыг торгохоор хуульд заасан. Ямар зорилгоор, хэдий хугацаанд авахаа бичээгүй бол барьцаалсан гэж ойлгогдож болзошгүй.",
      advice: (_, c) =>
        reader(c)
          ? "Виз мэдүүлэх, хил нэвтрэхэд л түр өгч, бусад үед паспортоо өөрөө авч явахаар засуулаарай."
          : "Виз мэдүүлэх, тийз захиалах зэрэг зорилгоо нэрлэж, ажил дуусмагц буцааж өгөхөөр засаарай.",
      text: (_, c) => `${c.B.N} ${c.A.G} гадаад паспортыг зөвхөн виз мэдүүлэх, тийз захиалах, хил нэвтрэхэд шаардлагатай хугацаанд авч, дуусмагц буцаан өгнө. Бусад үед паспортыг ${c.A.n} өөрөө хадгална.`,
      law: ["L12695-15.24#2"],
    },
    PAPERS.rules![2]!,
  ],
};

export const TOUR: CheckDef = {
  key: "tour",
  what: "A package tour: a travel company takes a person on a trip in Mongolia or abroad (hotel, transport, guide, programme) for a price.",
  topics: [PROGRAM, FIRM, FEE, EXTRAS, RAISE, SWAP, QUIT, VISA, GROUP, FORCE, LEAVE, REFUND, REPLACE, OTHERS, ANSWER, CLAIM, INSURANCE, BOND, KIDS, STOP, PASSPORT, image("таны"), MEDIATE],
  without: ["locked", "renew"],
  before: [
    { text: "Компани нь аялал жуулчлалын мэргэжлийн холбоонд бүртгэлтэй эсэхийг лавлаж, хариуцлагын даатгалын гэрээг нь үзээрэй.", law: ["L16759637037101-6.4", "L16759637037101-26.1", "L16759637037101-14.1"], only: "a" },
    { text: "Зар, хөтөлбөр, буудлын зургийг хадгалж аваарай. Амласнаас өөр байвал энэ нь нотолгоо болно.", only: "a" },
    { text: "Гадаад явах бол паспортынхаа хүчинтэй хугацаа, тухайн улсын визийн шаардлагыг өөрөө давхар шалгаарай.", only: "a" },
    { text: "Мөнгийг компанийн нэр дээрх дансанд шилжүүлж, гүйлгээний утганд аяллын нэр, өдрийг бичээрэй.", only: "a" },
    { text: "Аялагч бүрийн паспорт, визийн хугацаа, эрүүл мэндийн анхаарах зүйлийг явахаас өмнө асууж тэмдэглээрэй.", only: "b" },
  ],
};
