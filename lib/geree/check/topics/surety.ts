import { END, PARTIES, PENALTY, STANDARD } from "@/lib/geree/check/topics/general";
import { CURRENCY_DEBT, NO_FINE, TRAVEL, WAGES } from "@/lib/geree/check/topics/shared-c-debt";
import type { CheckCtx, CheckDef, Topic } from "@/lib/geree/check/types";

/**
 * Батлан даалтын гэрээ. `a` — батлан даагч (бусдын өрийг хариуцах хүн), `b` — зээлдүүлэгч. Зээлдэгч өөрөө энэ хоёр талын аль нь ч биш.
 * Иргэний хууль 458–465. Банк, ББСБ-ын зээлд L16230554816671-23, 26.2, ломбард, зээлийн үйлчилгээнд L16532149634331-15 нэмж үйлчилнэ:
 * зээлдүүлэгч хэн болох нь гэрээнээс мэдэгдэхгүй тул тэр дүрмийг үргэлж «банкны зээлд», «ломбард бол» гэсэн нөхцөлтэй нь хэлнэ.
 */
const surety = (c: CheckCtx) => c.me === "a";

const debtText = (c: CheckCtx) =>
  `${c.A.N} зөвхөн 20___ оны ___ сарын ___-ны өдрийн ____________________ дугаартай зээлийн гэрээний ____________________ төгрөгийн үндсэн өр, түүний хүүг батлан даана. Зээлдэгчийн бусад өр, дараа үүсэх өр энэ гэрээнд хамаарахгүй.`;
const maxText = (c: CheckCtx) =>
  `Энэ гэрээгээр ${c.A.G} хүлээх хариуцлагын дээд хэмжээ нийт ____________________ төгрөг байна. Үндсэн өр, хүү, анз, хохирол, зардал бүгд энэ дүнд багтана.`;
const firstText = (c: CheckCtx) =>
  `Зээлдэгч төлбөрөө хугацаанд нь төлөөгүй бол ${c.B.n} эхлээд зээлдэгчээс бичгээр шаардана. Шаардсанаас хойш 30 хоногийн дотор төлөгдөөгүй бол үлдсэн хэсгийг ${c.A.abl} шаардана.`;
const jointText = (c: CheckCtx) =>
  `${c.A.N} энэ гэрээнд заасан дээд хэмжээнд багтаан зээлдэгчтэй хамтран хариуцна. Зээлдэгч төлбөрөө хугацаанд нь төлөөгүй бол ${c.B.n} энэ тухай бичгээр мэдэгдэж, ${c.A.abl} шаардах эрхтэй.`;
const laterText = (c: CheckCtx) =>
  `Зээлийн дүн, хүүг нэмэх, хугацааг сунгах зэрэг зээлийн гэрээний өөрчлөлт зөвхөн ${c.A.n} бичгээр зөвшөөрсөн бол ${c.A.d} хамаарна.`;
const noticeText = (c: CheckCtx) =>
  `Зээлдэгч төлбөрөө хугацаанд нь төлөөгүй бол ${c.B.n} 5 хоногийн дотор ${c.A.d} бичгээр мэдэгдэнэ. ${c.A.N} хүсвэл өрийн үлдэгдэл, төлсөн дүнгийн мэдээллийг 5 хоногийн дотор өгнө.`;
const termText = "Батлан даалт 20___ оны ___ сарын ___-ны өдрийг дуустал хүчинтэй. Зээл түүнээс өмнө бүрэн төлөгдвөл батлан даалт төлөгдсөн өдөр дуусгавар болно.";
const recourseText = (c: CheckCtx) =>
  `${c.A.N} зээлдэгчийн өрийг төлсөн бол ${c.B.G} тэр өрийн талаарх бүх эрх ${c.A.d} шилжинэ. ${c.B.N} зээлийн гэрээ, төлбөрийн тооцоо, өрийг хангасан баримт бичгийг 5 хоногийн дотор ${c.A.d} хүлээлгэн өгнө.`;

const BANK_SAME = "Банк, банк бус санхүүгийн байгууллагын зээлд батлан даагч зээлдэгчийн нэгэн адил хариуцлага хүлээнэ гэж тусгай хуульд заасан.";

// ───────────────────────── Ямар өр, хэдэн төгрөг хүртэл ─────────────────────────

const DEBT: Topic = {
  id: "debt",
  label: "Батлан дааж байгаа өр",
  find: "Which debt of the borrower the surety guarantees: the loan or other contract, its date, number and amount. One entry for each guaranteed debt.",
  fields: [
    { id: "sum", kind: "money", label: "Өрийн дүн", ask: "the principal of the guaranteed debt in төгрөг" },
    {
      id: "scope",
      kind: "choice",
      label: "Аль өрийг",
      ask: "which debts are guaranteed",
      options: [
        { id: "one", label: "Нэрлэсэн өр", ask: "a named contract or a stated sum" },
        { id: "all", label: "Одоогийн, дараагийн бүх өр", ask: "all debts of the borrower to the creditor, also those that arise later or from other contracts" },
      ],
    },
  ],
  note: "Батлан даалт үндсэн өрөө дагадаг: үндсэн өр хүчин төгөлдөр бус болбол батлан даалтын гэрээ ч хүчин төгөлдөр бус болно гэж хуульд заасан.",
  law: ["458.3", "458.4"],
  also: "зээл өр дүн хэний өр",
  rules: [
    {
      id: "all",
      level: "care",
      when: (f) => f.is("scope", "all"),
      title: "Зээлдэгчийн дараа үүсэх өрийг ч батлан даахаар байна",
      explain: (_, c) =>
        surety(c)
          ? "Зээлдэгч дараа нь шинэ зээл авбал түүнийг ч танаас нэхэж болзошгүй. Ирээдүйн өрийг батлан дааж болно. Харин гэрээ хийсний дараа зээлдэгчийн хийсэн хэлцлийн үр дагаврыг батлан даагч хариуцахгүй гэж хуульд заасан тул ийм өргөн заалт маргаантай."
          : "Ирээдүйн өрийг батлан дааж болно. Харин гэрээ хийсний дараа зээлдэгчийн хийсэн хэлцлийн үр дагаврыг батлан даагч хариуцахгүй гэж хуульд заасан. Аль өр, хэдэн төгрөг хүртэл нь тодорхойгүй бол нэхэхэд маргаан гарна.",
      advice: "Зөвхөн нэр, огноо, дүнг нь бичсэн өрийг батлан даахаар засуулаарай.",
      text: (_, c) => debtText(c),
      law: ["458.2", "458.5"],
    },
  ],
  missing: {
    title: "Аль өрийг батлан дааж байгаа нь бичигдээгүй",
    why: "Батлан даагчийн үүрэг зээлдэгчийн зээлдүүлэгчийн өмнө хүлээсэн үүрэгт хамаарна гэж хуульд заасан. Аль гэрээ, хэдэн төгрөг болох нь бичигдээгүй бол өөр өр хамаарах эсэх дээр маргаан гарна.",
    text: debtText,
    law: ["458.3"],
    words: ["зээлийн гэрээ", "үндсэн гэрээ", "үндсэн үүрэг", "өрийг", "өрийн"],
  },
};

const MAX: Topic = {
  id: "max",
  label: "Хариуцлагын дээд хэмжээ",
  find: "How much the surety pays at most: a stated maximum, or words that there is no limit, that the surety answers for the whole debt with everything added to it, or with all its property. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэр хэмжээгээр",
      ask: "how far the surety answers",
      options: [
        { id: "sum", label: "Тоогоор хязгаарласан", ask: "a maximum is stated as a sum, or as a share from which a sum can be counted" },
        { id: "open", label: "Дээд дүнгүй, өрийг бүхэлд нь", ask: "without a maximum sum: without limit, or the whole debt with everything that is added to it" },
        { id: "all", label: "Бүх хөрөнгөөрөө", ask: "with all its property, and no maximum sum is stated" },
      ],
    },
    { id: "sum", kind: "money", label: "Дээд дүн", ask: "the stated maximum in төгрөг" },
  ],
  note: "Батлан даагчийн хүлээх хариуцлагын дээд хэмжээг гэрээнд заана, батлан даагч гэрээнд заасан хэмжээгээр хариуцна гэж хуульд заасан.",
  law: ["459.3", "460.4"],
  also: "дээд хэмжээ хязгаар хэдэн төгрөг бүх хөрөнгө",
  rules: [
    {
      id: "open",
      level: "care",
      when: (f) => f.is("how", "open", "all"),
      title: (f) => (f.is("how", "all") ? "Батлан даагч бүх хөрөнгөөрөө хариуцахаар бичжээ" : "Батлан даагчийн хариуцах дээд дүн алга"),
      explain: (_, c) =>
        `Батлан даагчийн хүлээх хариуцлагын дээд хэмжээг гэрээнд заана гэж хуульд заасан. ${surety(c) ? "Тийм дүн байхгүй бол хүү, алданги, зардал нэмэгдэх тусам танаас нэхэх мөнгө ч өсөж болзошгүй." : "Тийм дүн байхгүй бол хэдэн төгрөг нэхэж болох дээр маргаан гарна."}`,
      advice: (_, c) => (surety(c) ? "Хамгийн ихдээ хэдэн төгрөг хариуцахаа тоогоор бичүүлээрэй. Өөрөө төлж чадах хэмжээнээс хэтрүүлэх хэрэггүй." : "Дээд хэмжээг төгрөгөөр тодорхой бичээрэй."),
      text: (_, c) => maxText(c),
      law: ["459.3", "460.4"],
    },
  ],
  missing: {
    title: "Батлан даагчийн хариуцлагын дээд хэмжээ бичигдээгүй",
    why: (c) =>
      `Энэ дээд хэмжээг батлан даалтын гэрээнд заана, батлан даагч гэрээнд заасан хэмжээгээр хариуцна гэж хуульд заасан. ${surety(c) ? "Бичээгүй бол танаас хэдэн төгрөг хүртэл нэхэж болох нь тодорхойгүй үлдэнэ." : "Бичээгүй бол хэдэн төгрөг нэхэж болох дээр маргаан гарна."}`,
    text: maxText,
    law: ["459.3", "460.4"],
    words: ["дээд хэмжээ", "дээд дүн", "хэтрэхгүй", "хүртэлх"],
  },
};

const COVERS: Topic = {
  id: "covers",
  label: "Үндсэн өрөөс гадна юуг хариуцах",
  find: "What the surety pays besides the principal of the loan: interest, the borrower's penalty, damage, costs. One entry for each kind.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг",
      ask: "what is meant",
      options: [
        { id: "interest", label: "Хүү", ask: "interest of the loan, also increased interest (нэмэгдүүлсэн хүү)" },
        { id: "penalty", label: "Анз, алданги, торгууль", ask: "the borrower's penalty: анз, алданги, торгууль" },
        { id: "damage", label: "Учирсан хохирол", ask: "damage or loss of the creditor" },
        { id: "costs", label: "Шүүхийн болон бусад зардал", ask: "costs of court, of collecting the debt or of ending the loan contract" },
      ],
    },
    {
      id: "how",
      kind: "choice",
      label: "Хариуцах эсэх",
      ask: "whether the surety pays it",
      options: [
        { id: "yes", label: "Хариуцна", ask: "the surety pays it" },
        { id: "no", label: "Хариуцахгүй", ask: "the surety does not pay it" },
      ],
    },
  ],
  note: "Батлан даагч гэрээнд заасан хэмжээндээ үндсэн өр, шүүхийн зардал, гэрээнд өөрөөр заагаагүй бол хүүг төлнө. Анз, учирсан хохирлыг гэрээнд заасан бол төлнө.",
  law: ["460.5.1", "460.5.2", "460.5.4", "460.5.5"],
  also: "хүү алданги торгууль хохирол зардал",
  rules: [
    {
      id: "penalty",
      level: "care",
      when: (f, c) => surety(c) && f.is("what", "penalty", "damage") && f.is("how", "yes"),
      title: (f) => (f.is("what", "penalty") ? "Зээлдэгчийн алданги, торгуулийг ч та төлөхөөр байна" : "Зээлдүүлэгчид учирсан хохирлыг ч та төлөхөөр байна"),
      explain: `Батлан даагч анз, учирсан хохирлыг гэрээнд заасан бол төлнө гэж хуульд заасан. Тиймээс энэ заалтаас болж таны төлөх дүн нэмэгдэнэ. ${NO_FINE}`,
      advice: "Хасуулахыг хүсээрэй. Зөвшөөрөхгүй бол анз, хохирлыг таны хариуцах дээд дүнд багтаалгаарай.",
      text: (_, c) => `${c.A.N} үндсэн өр, зээлийн гэрээгээр тохирсон хүүг хариуцна. Анз, учирсан хохирол энэ батлан даалтад хамаарахгүй.`,
      law: ["460.5.2", "452.2"],
    },
  ],
  missing: {
    title: "Анз, хохирлыг батлан даагч хариуцах эсэх бичигдээгүй",
    why: `Батлан даагч анз, учирсан хохирлыг гэрээнд заасан бол төлнө гэж хуульд заасан. Бичээгүй бол эдгээрийг батлан даагчаас нэхэхэд хэцүү. ${NO_FINE}`,
    text: (c) => `${c.A.N} хариуцлагынхаа дээд хэмжээнд багтаан үндсэн өр, хүү, анз, учирсан хохирол, шүүхийн зардлыг хариуцна.`,
    law: ["460.5.2", "452.2"],
    words: ["анз", "алданг", "торгуул", "хохирол", "хохирл"],
    when: (c) => !surety(c),
  },
};

// ───────────────────────── Хэзээ, яаж нэхэх ─────────────────────────

const MODE: Topic = {
  id: "mode",
  label: "Батлан даагчаас хэзээ нэхэх",
  find: "When the creditor may turn to the surety: only after the borrower was asked or could not pay, jointly with the borrower as soon as a payment is late (хамтран хариуцах), or at any time. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Ямар дарааллаар",
      ask: "when the surety may be asked to pay",
      options: [
        { id: "first", label: "Эхлээд зээлдэгчээс, дараа нь", ask: "only after the creditor asked the borrower, or could not collect from the borrower" },
        { id: "joint", label: "Зээлдэгчтэй хамтран, хоцормогц шууд", ask: "jointly with the borrower (хамтран хариуцна), or directly as soon as the borrower is late" },
        { id: "any", label: "Хэдийд ч, хоцроогүй байхад ч", ask: "at any time on demand, even if the borrower is not late" },
      ],
    },
  ],
  note: "Хамтран хариуцна гэж гэрээнд заагаагүй бол батлан даагч нөхөх хариуцлага хүлээнэ. Банк, банк бус санхүүгийн байгууллагын зээлд зээлдэгчийн нэгэн адил хариуцлага хүлээнэ гэж тусгай хуульд заасан.",
  law: ["460.1", "460.2", "L16230554816671-23.3"],
  also: "хамтран хариуцах эхлээд зээлдэгчээс шаардах",
  rules: [
    {
      id: "joint",
      level: "care",
      when: (f, c) => surety(c) && f.is("how", "joint"),
      title: "Зээлдэгч хоцормогц шууд танаас нэхэж болохоор байна",
      explain: `Хамтран хариуцахаар тохирсон бол зээлдэгч хугацаандаа төлөөгүй, эсвэл төлж чадахгүй нь илт болмогц танаас шаардаж болно. Ингэж тохироогүй бол та нөхөх хариуцлага хүлээнэ. ${BANK_SAME}`,
      advice: "Эхлээд зээлдэгчээс шаардаж, төлөгдөөгүй үлдсэнийг нь танаас нэхэхээр засуулахыг хүсээрэй. Зөвшөөрөхгүй бол энэ өрийг ганцаараа төлж чадах эсэхээ тооцоолоорой.",
      text: (_, c) => firstText(c),
      law: ["460.1", "460.2", "L16230554816671-23.3"],
    },
    {
      id: "any",
      level: "care",
      when: (f) => f.is("how", "any"),
      title: (_, c) => (surety(c) ? "Зээлдэгч хоцроогүй байхад ч танаас нэхэж болохоор байна" : "Зээлдэгч хоцроогүй байхад батлан даагчаас нэхэх заалт маргаантай"),
      explain: "Зээлдэгч үүргээ гүйцэтгэхгүй бол батлан даагч хариуцна гэж хуульд заасан. Хамтран хариуцахаар тохирсон үед ч зээлдэгч хугацаандаа төлөөгүй, эсвэл төлж чадахгүй нь илт байх хэрэгтэй.",
      advice: "Зээлдэгч хугацаандаа төлөөгүй үед л нэхэхээр засуулаарай.",
      text: (_, c) => (surety(c) ? firstText(c) : jointText(c)),
      law: ["458.1", "460.2"],
    },
  ],
  missing: {
    title: "Батлан даагчаас хэзээ, яаж нэхэх нь бичигдээгүй",
    why: (c) =>
      `Хамтран хариуцна гэж гэрээнд заагаагүй бол ${surety(c) ? "та" : "батлан даагч"} нөхөх хариуцлага хүлээнэ. ${surety(c) ? "Эхлээд зээлдэгчээс нэхнэ гэж тодорхой бичүүлчихвэл маргаангүй." : "Зээлдэгч хоцормогц батлан даагчаас шууд нэхэх бол үүнийг гэрээнд бичнэ."} ${BANK_SAME}`,
    text: (c) => (surety(c) ? firstText(c) : jointText(c)),
    law: ["460.1", "460.2", "L16230554816671-23.3"],
    words: ["хамтран хариуц", "хамтран хүлээ", "хариуцлага хүлээ", "нөхөх", "шаардах эрхтэй"],
  },
};

const NOTICE: Topic = {
  id: "notice",
  label: "Батлан даагчид мэдэгдэх",
  find: "Whether and how soon the creditor tells the surety that the borrower is late, and gives the surety information about the debt. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Мэдэгдэх эсэх",
      ask: "whether the creditor tells the surety",
      options: [
        { id: "yes", label: "Мэдэгдэнэ", ask: "the creditor tells the surety or gives the information" },
        { id: "no", label: "Мэдэгдэхгүй, мэдэгдэх үүрэггүй", ask: "the creditor need not tell the surety, or the surety must find it out itself" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэд хоногийн дотор", ask: "days after the missed payment within which the surety is told" },
  ],
  note: "Зээлдэгч хугацаандаа төлөөгүй бол зээлдүүлэгч батлан даагчид мэдэгдэнэ. Батлан даагч шаардвал зээлдэгчийн өрийн талаар үнэн зөв мэдээлэл өгөх үүрэгтэй гэж хуульд заасан.",
  law: ["462.1", "462.2"],
  also: "мэдэгдэх хоцорсон үлдэгдэл мэдээлэл",
  rules: [
    {
      id: "no",
      level: "care",
      when: (f) => f.is("how", "no"),
      title: (_, c) => (surety(c) ? "Зээл хоцорсныг танд мэдэгдэхгүй гэжээ" : "Батлан даагчид мэдэгдэхгүй гэсэн нь танд эрсдэлтэй"),
      explain: (_, c) =>
        surety(c)
          ? "Та хоцролтыг мэдэхгүй байх хооронд хүү, алданги нэмэгдэж болно. Зээлдэгч хугацаандаа төлөөгүй бол зээлдүүлэгч батлан даагчид мэдэгдэнэ, батлан даагч шаардвал өрийн талаар үнэн зөв мэдээлэл өгнө гэж хуульд заасан."
          : "Зээлдэгч хоцорвол батлан даагчид мэдэгдэнэ, шаардвал өрийн талаар үнэн зөв мэдээлэл өгнө гэж хуульд заасан. Мэдээлэл өгөөгүй бол учрах хохирлын хэмжээгээр батлан даагчаас нэхэх эрхээ алдана.",
      advice: "Хоцорсон өдрөөс хэд хоногийн дотор мэдэгдэхийг бичүүлээрэй.",
      text: (_, c) => noticeText(c),
      law: ["462.1", "462.2", "462.3"],
    },
    {
      id: "slow",
      level: "care",
      when: (f, c) => surety(c) && f.is("how", "yes") && (f.num("days") ?? 0) > 14,
      title: (f) => `Зээл хоцорсныг танд мэдэгдэх хугацаа ${f.num("days")} хоног байна`,
      explain: "Тэр хооронд хүү, алданги нэмэгдсэн ч та мэдэхгүй байж болно. Зээлдэгч хугацаандаа төлөөгүй бол батлан даагчид мэдэгдэнэ гэж хуульд заасан ч хэд хоногийн дотор гэдгийг хэлээгүй.",
      advice: "Хугацааг 5 хоног орчим болгуулаарай.",
      text: (_, c) => noticeText(c),
      law: ["462.1"],
    },
  ],
  missing: {
    title: "Зээл хоцорвол батлан даагчид хэзээ мэдэгдэх нь бичигдээгүй",
    why: (c) =>
      surety(c)
        ? "Зээлдэгч хугацаандаа төлөөгүй бол зээлдүүлэгч танд мэдэгдэнэ гэж хуульд заасан. Хэд хоногийн дотор гэдгийг гэрээнд бичүүлбэл хүү, алданги нэмэгдэхээс өмнө арга хэмжээ авч амжина."
        : "Зээлдэгч хоцорвол батлан даагчид мэдэгдэнэ, шаардвал өрийн талаар үнэн зөв мэдээлэл өгнө гэж хуульд заасан. Мэдээлэл өгөөгүй бол учрах хохирлын хэмжээгээр батлан даагчаас нэхэх эрхээ алдана.",
    text: noticeText,
    law: ["462.1", "462.2", "462.3"],
    words: ["мэдэгд", "мэдээл"],
  },
};

const LATER: Topic = {
  id: "later",
  label: "Зээлийн гэрээг дараа өөрчлөх",
  find: "What happens to the surety if the loan contract is changed later: the sum or interest is raised, the term extended, or another person becomes the debtor. One entry for each kind of change.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу өөрчлөгдөх",
      ask: "what is changed in the loan contract",
      options: [
        { id: "terms", label: "Дүн, хүү, хугацаа, бусад нөхцөл", ask: "the sum, the interest, the term or any other condition" },
        { id: "debtor", label: "Зээлдэгч солигдох", ask: "another person becomes the debtor (өр шилжүүлэх)" },
      ],
    },
    {
      id: "consent",
      kind: "choice",
      label: "Батлан даагчийн зөвшөөрөл",
      ask: "whether the surety must agree",
      options: [
        { id: "free", label: "Хэрэггүй, хариуцсаар байна", ask: "the surety stays bound without being asked, or agrees in advance; only telling the surety about the change is not asking" },
        { id: "ask", label: "Зөвшөөрсөн бол л хариуцна", ask: "the surety is bound by the change only if it agrees" },
      ],
    },
  ],
  note: "Батлан даалтын гэрээ хийсний дараа зээлдэгчийн хийсэн хэлцлийн үр дагаврыг батлан даагч хариуцахгүй гэж хуульд заасан.",
  law: ["458.5"],
  also: "сунгах нэмэх өөрчлөх хүү өсгөх",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f) => f.is("consent", "free") && !f.is("what", "debtor"),
      title: (_, c) => (surety(c) ? "Зээлийн нөхцөл танаас асуухгүй өөрчлөгдсөн ч та хариуцахаар байна" : "Зээлийн нөхцөлийг батлан даагчаас асуухгүй өөрчлөх заалт маргаантай"),
      explain: (_, c) =>
        `${surety(c) ? "Зээлийн дүн, хүү нэмэгдэж, хугацаа сунгагдсаныг та мэдэхгүй байж ч төлж болзошгүй. " : ""}Гэрээ хийсний дараа зээлдэгчийн хийсэн хэлцлийн үр дагаврыг батлан даагч хариуцахгүй гэж хуульд заасан. Ийм заалт үүнтэй зөрөх тул маргаан гарна.`,
      advice: "Өөрчлөлт бүрд батлан даагчийн бичгээр өгсөн зөвшөөрөл авахаар засуулаарай.",
      text: (_, c) => laterText(c),
      law: ["458.5"],
    },
    {
      id: "debtor",
      level: "care",
      when: (f) => f.is("consent", "free") && f.is("what", "debtor"),
      title: "Өр өөр хүнд шилжсэн ч батлан даагч хариуцсаар байхаар бичжээ",
      explain: (_, c) =>
        `${surety(c) ? "Шинэ хүн төлж чадах эсэхийг та мэдэхгүй байж болно. " : ""}Өр шилжихэд батлан даагч харилцаагаа үргэлжлүүлэхээс татгалзвал батлан даалт дуусгавар болно гэж хуульд заасан.`,
      advice: "Зээлдэгч солигдох бол батлан даагчийн зөвшөөрлийг бичгээр авахаар засуулаарай.",
      text: (_, c) => `Зээлдэгчийн өрийг өөр этгээдэд шилжүүлэхэд ${c.A.n} батлан даалтыг үргэлжлүүлэхийг бичгээр зөвшөөрөөгүй бол батлан даалт дуусгавар болно.`,
      law: ["124.3"],
    },
  ],
  missing: {
    title: "Зээлийг сунгах, нэмэх үед батлан даалт яах нь бичигдээгүй",
    why: (c) =>
      `Гэрээ хийсний дараа зээлдэгчийн хийсэн хэлцлийн үр дагаврыг батлан даагч хариуцахгүй гэж хуульд заасан. ${surety(c) ? "Үүнийг гэрээндээ бичүүлчихвэл зээл нэмэгдэж, сунгагдсан үед маргаангүй." : "Зээлийг нэмэх, сунгахдаа батлан даагчийн бичгээр өгсөн зөвшөөрлийг аваагүй бол тэр хэсэг нь баталгаагүй үлдэж болзошгүй."}`,
    text: laterText,
    law: ["458.5"],
    words: ["сунга", "нэмэгдүүл", "өөрчлөлт", "өөрчлөгд", "өөрчлөх"],
  },
};

// ───────────────────────── Батлан даагчийн эрх ─────────────────────────

const WAIVE: Topic = {
  id: "waive",
  label: "Эрхээсээ урьдчилж татгалзах",
  find: "The surety gives up in advance a right: to dispute the debt, to raise the borrower's objections, to complain or to go to court. One entry for each right. A promise to talk first and go to court only afterwards gives up nothing and does not belong here.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Ямар эрхээсээ",
      ask: "which right is given up",
      options: [
        { id: "object", label: "Өрийн талаар маргах, татгалзал гаргах", ask: "to dispute the debt or its amount, or to raise objections against the demand" },
        { id: "court", label: "Шүүхэд хандах, гомдол гаргах", ask: "to go to court or to complain" },
      ],
    },
  ],
  note: "Зээлдэгчийн гаргаж болох бүх татгалзлыг батлан даагч ч гаргах эрхтэй. Зээлдэгч түүнээсээ татгалзсан ч батлан даагчийн энэ эрх алдагдахгүй гэж хуульд заасан.",
  law: ["461.1", "461.3"],
  also: "маргахгүй гомдолгүй татгалзах шүүх",
  rules: [
    {
      id: "object",
      level: "care",
      when: (f, c) => surety(c) && f.is("what", "object"),
      title: "Өрийн дүнд маргах эрхээсээ татгалзахаар байна",
      explain: `Хүүг буруу бодсон, төлсөн мөнгийг хасаагүй байсан ч маргахгүй гэсэн утгатай. Зээлдэгчийн гаргаж болох бүх татгалзлыг батлан даагч гаргах эрхтэй гэж хуульд заасан. ${STANDARD}`,
      advice: "Энэ заалтыг хасуулаарай.",
      text: (_, c) => `${c.A.N} зээлдэгчийн гаргаж болох бүх татгалзлыг ${c.B.G} шаардлагын эсрэг гаргах эрхтэй.`,
      law: ["461.1", "461.3", "202.2.8"],
    },
    {
      id: "court",
      level: "care",
      when: (f, c) => surety(c) && f.is("what", "court"),
      title: "Шүүхэд хандахгүй, гомдол гаргахгүй гэж амлахаар байна",
      explain: `Эрх нь зөрчигдсөн гэж үзсэн хүн бүр шүүхэд хандах эрхтэй гэж хуульд заасан. ${STANDARD}`,
      advice: "Энэ заалтыг хасуулаарай.",
      text: (_, c) => `Энэ гэрээ ${c.A.G} шүүхэд хандах, гомдол гаргах эрхийг хязгаарлахгүй.`,
      law: ["IHSH-3.1", "202.2.8"],
    },
  ],
};

const RECOURSE: Topic = {
  id: "recourse",
  label: "Төлсний дараа зээлдэгчээс нэхэх",
  find: "What the surety may do after paying for the borrower: claim the money from the borrower, receive the creditor's rights and papers, or give this up, or wait. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Мөнгөө буцааж авах",
      ask: "what the contract says about getting the money back from the borrower",
      options: [
        { id: "yes", label: "Зээлдэгчээс нэхнэ, эрх шилжинэ", ask: "the surety may claim it, or the creditor's rights pass to the surety" },
        { id: "wait", label: "Өр бүрэн төлөгдтөл нэхэхгүй", ask: "the surety may not claim it until the whole debt is paid" },
        { id: "none", label: "Нэхэхгүй, эрхээсээ татгалзсан", ask: "the surety gives up the claim, or the creditor's rights do not pass" },
      ],
    },
  ],
  note: "Батлан даагч өрийг төлсөн бол зээлдүүлэгчийн тэр өрийн талаарх бүх эрх түүнд шилжинэ гэж хуульд заасан.",
  law: ["465.1"],
  also: "буцааж авах нэхэмжлэх эрх шилжих",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => surety(c) && f.is("how", "none"),
      title: "Төлсөн мөнгөө зээлдэгчээс нэхэхгүй гэжээ",
      explain: "Батлан даагч өрийг төлсөн бол зээлдүүлэгчийн тэр өрийн талаарх бүх эрх түүнд шилжинэ гэж хуульд заасан. Энэ эрхээсээ татгалзвал та төлсөн мөнгөө буцааж авч чадахгүй үлдэж болзошгүй.",
      advice: "Энэ заалтыг хасуулж, эрх танд шилжихийг бичүүлээрэй.",
      text: (_, c) => recourseText(c),
      law: ["465.1"],
    },
    {
      id: "wait",
      level: "care",
      when: (f, c) => surety(c) && f.is("how", "wait"),
      title: "Өр бүрэн төлөгдтөл та мөнгөө зээлдэгчээс нэхэхгүй гэжээ",
      explain: "Та хэсгийг нь төлсөн ч үлдсэн өр дуустал хүлээнэ гэсэн үг. Энэ хооронд зээлдэгчийн хөрөнгө багасаж болзошгүй. Өрийг төлсөн батлан даагчид зээлдүүлэгчийн тэр өрийн талаарх эрх шилжинэ гэж хуульд заасан.",
      advice: "Төлсөн хэсгээ шууд нэхэж болохоор засуулахыг хүсээрэй.",
      text: (_, c) => `${c.A.N} төлсөн дүнгийнхээ хэмжээгээр зээлдэгчээс шууд шаардах эрхтэй.`,
      law: ["465.1"],
    },
  ],
  missing: {
    title: "Та төлсөн мөнгөө зээлдэгчээс яаж буцааж авах нь бичигдээгүй",
    why: "Та өрийг төлбөл зээлдүүлэгчийн тэр өрийн талаарх бүх эрх танд шилжинэ гэж хуульд заасан. Зээлдэгчээс нэхэхэд зээлийн гэрээ, тооцооны баримт хэрэг болох тул хэзээ өгөхийг нь бичүүлээрэй.",
    text: recourseText,
    law: ["465.1"],
    words: ["эрх шилж", "шилжинэ", "буцаан шаард", "буцаан нэхэ", "нөхөн төлүүл"],
    when: surety,
  },
};

const OTHERS: Topic = {
  id: "others",
  label: "Бусад батлан даагч",
  find: "Other sureties besides this one, and whether each answers for the whole debt or only for its own part. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэн хэдийг хариуцах",
      ask: "how the sureties share the liability",
      options: [
        { id: "joint", label: "Бүгд хамтран, өрийг бүхэлд нь", ask: "all sureties are jointly liable for the whole debt" },
        { id: "share", label: "Тус бүр өөрийн хэсгийг", ask: "each surety is liable only for its own stated part" },
      ],
    },
  ],
  note: "Хэд хэдэн батлан даагч байвал батлан даалтыг хамт гаргасан эсэхээс үл хамааран хариуцлагыг хамтран хүлээнэ гэж хуульд заасан.",
  law: ["460.3"],
  also: "хоёр дахь батлан даагч хамтран хувь",
  rules: [
    {
      id: "joint",
      level: "care",
      when: (f, c) => surety(c) && f.is("how", "joint"),
      title: "Бусад батлан даагчийн хэсгийг ч танаас нэхэж болохоор байна",
      explain: "Хамтран хариуцвал зээлдүүлэгч аль нэг хүнээс бүгдийг нь шаардаж болно. Бүгдийг төлсөн хүн бусдаасаа тэдэнд ногдох хэсгийг нэхэж болно. Хэд хэдэн батлан даагч хамтран хариуцдаг нь хуулийн ерөнхий журам.",
      advice: "Таны хариуцах дээд дүнг төгрөгөөр бичүүлж, бусад батлан даагч хэн болохыг асуугаарай.",
      text: (_, c) => `Бусад батлан даагч байгаа эсэхээс үл хамааран ${c.A.n} нийт ____________________ төгрөгөөс хэтрэхгүй хэмжээгээр хариуцна.`,
      law: ["460.3", "460.4", "242.3", "242.12"],
    },
    {
      id: "share",
      level: "care",
      when: (f, c) => !surety(c) && f.is("how", "share"),
      title: "Батлан даагч бүр зөвхөн өөрийн хэсгийг хариуцахаар байна",
      explain: "Нэг нь төлж чадахгүй бол түүний хэсгийг бусдаас нь нэхэхэд маргаан гарна. Ингэж хуваагаагүй бол хэд хэдэн батлан даагч хариуцлагыг хамтран хүлээнэ гэж хуульд заасан.",
      advice: "Бүгд хамтран хариуцахаар бичих эсэхээ ярилцаарай.",
      text: (_, c) => `Батлан даагчид өрийг хамтран хариуцна. ${c.B.N} тэдний аль нэгээс нь өрийг бүхэлд нь, эсхүл хэсэгчлэн шаардаж болно.`,
      law: ["460.3", "242.3"],
    },
  ],
};

// ───────────────────────── Хэзээ дуусах ─────────────────────────

const LASTS: Topic = {
  id: "term",
  label: "Батлан даалтын хугацаа",
  find: "How long the surety itself lasts: an end date, a number of months, until the debt is fully paid, or without a term. The term of the loan alone does not count. One entry.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэзээ дуусах",
      ask: "when the surety ends",
      options: [
        { id: "date", label: "Тодорхой өдөр, хугацаанд", ask: "on a date or after a stated time" },
        { id: "paid", label: "Өр бүрэн төлөгдөхөд", ask: "only when the debt is fully paid, with no end date" },
        { id: "none", label: "Хугацаагүй", ask: "the contract says that the surety has no term" },
      ],
    },
    { id: "months", kind: "count", unit: "сар", label: "Хэдэн сар", ask: "the length of the surety in months (a year is 12)" },
  ],
  note: "Тодорхой хугацаа заагаагүй батлан даалтыг батлан даагч гурваас доошгүй сарын өмнө мэдэгдэж дуусгавар болгож болно. Цуцлахаас өмнө хүлээсэн үүргээ биелүүлнэ.",
  law: ["463.1", "463.3"],
  also: "хэзээ дуусах хүчинтэй хугацаа",
  rules: [
    {
      id: "open",
      level: "care",
      when: (f) => f.is("how", "paid", "none"),
      title: "Батлан даалт дуусах тодорхой өдөргүй байна",
      explain: (f, c) =>
        `${surety(c) ? "Өр төлөгдөхгүй бол таны үүрэг олон жил үргэлжилж болно. " : ""}Тодорхой хугацаа заагаагүй батлан даалтыг ${surety(c) ? "та" : "батлан даагч"} гурваас доошгүй сарын өмнө мэдэгдэж дуусгавар болгож болно, харин цуцлахаас өмнө хүлээсэн үүргээ биелүүлнэ.${f.is("how", "paid") ? " Өр төлөгдөх хүртэл гэснийг тодорхой хугацаа гэж үзэх эсэх нь маргаантай." : ""}`,
      advice: "Дуусах өдрийг тодорхой бичүүлээрэй.",
      text: termText,
      law: ["463.1", "463.3"],
    },
    {
      id: "long",
      level: "care",
      when: (f) => (f.num("months") ?? 0) > 60,
      title: "Батлан даалтын хугацаа 5 жилээс урт байна",
      explain: (_, c) => `Ийм батлан даалтыг таван жил өнгөрсний дараа ${surety(c) ? "та" : "батлан даагч"} гурваас доошгүй сарын өмнө мэдэгдэж дуусгавар болгож болно. Цуцлахаас өмнө хүлээсэн үүргээ биелүүлнэ гэж хуульд заасан.`,
      advice: (_, c) => (surety(c) ? "Хугацааг богиносгуулах, эсвэл зээл төлөгдөх тусам таны хариуцах дүн багасахаар бичүүлэхийг хүсээрэй." : "Таван жилийн дараа батлан даагчгүй үлдэж болохыг тооцож, өөр баталгааг ч бодоорой."),
      text: (_, c) => (surety(c) ? `Зээлдэгч үндсэн өрөөс төлөх бүрд ${c.A.G} хариуцлагын дээд хэмжээ төлсөн дүнгээр багасна.` : `${c.A.N} батлан даалтыг дуусгавар болгохоос 3 сарын өмнө ${c.B.d} бичгээр мэдэгдэнэ.`),
      law: ["463.1", "463.2", "463.3"],
    },
  ],
  missing: {
    title: "Батлан даалт хэзээ дуусах нь бичигдээгүй",
    why: (c) =>
      `Тодорхой хугацаа заагаагүй бол ${surety(c) ? "та" : "батлан даагч"} гурваас доошгүй сарын өмнө мэдэгдэж дуусгавар болгож болно, цуцлахаас өмнө хүлээсэн үүргээ биелүүлнэ. Ломбард, зээлийн үйлчилгээ эрхлэгчийн гэрээнд батлан даалтын хугацааг тусгасан байна гэж хуульд заасан.`,
    text: termText,
    law: ["463.1", "463.3", "L16532149634331-15.4.3"],
    words: ["батлан даалтын хугацаа", "хүчинтэй", "хүчин төгөлдөр", "дуусгавар"],
  },
};

const STAY: Topic = {
  id: "locked",
  label: "Батлан даалтаас гарах хориг",
  find: "A clause that forbids the surety to end the surety contract or to refuse its duty.",
  note: "Таван жилээс урт хугацаатай батлан даалтыг таван жил өнгөрсний дараа гурваас доошгүй сарын өмнө мэдэгдэж дуусгавар болгож болно гэж хуульд заасан.",
  law: ["463.1", "463.2"],
  also: "гарах болих цуцлах татгалзах",
  rules: [
    {
      id: "banned",
      level: "care",
      when: (_, c) => surety(c),
      title: "Та батлан даалтаас гарах эрхгүй гэжээ",
      explain: `Хугацаа заагаагүй батлан даалтыг, мөн таван жилээс урт бол таван жил өнгөрсний дараа гурваас доошгүй сарын өмнө мэдэгдэж дуусгавар болгож болно гэж хуульд заасан. Зээлдэгчийн даалгавраар батлан даасан бол түүний хөрөнгийн байдал эрс муудсан зэрэг хуульд заасан үндэслэлээр үүргээсээ татгалзаж ч болно. ${STANDARD}`,
      advice: "Хасуулаарай. Ядаж хуульд заасан үндэслэлээр гарах эрхээ хэвээр үлдээлгээрэй.",
      text: (_, c) => `${c.A.N} хуульд заасан үндэслэлээр батлан даалтыг дуусгавар болгох, үүргээсээ татгалзах эрхтэй.`,
      law: ["463.1", "463.2", "464.1", "464.1.1", "202.2.8"],
    },
  ],
};

const LEAVES: Topic = {
  ...END,
  label: "Батлан даалтыг цуцлах",
  find: "Who may end the surety contract (цуцлах, татгалзах) before its term, for what reason and with how much notice. One entry for each party and each reason.",
  note: "Батлан даагч нэг талын санаачилгаар цуцалсан бол цуцлахаас өмнө хүлээсэн үүргээ биелүүлнэ гэж хуульд заасан.",
  law: ["463.3"],
  rules: [
    {
      id: "leaves",
      level: "care",
      when: (f, c) => !surety(c) && f.theirs() && !f.mine() && f.is("ground", "free"),
      title: "Батлан даагч хэдийд ч гарч болохоор байна",
      explain: "Зээл төлөгдөөгүй байхад батлан даалт дуусгавар болж, цаашдын өрд таны баталгаа алга болж болзошгүй. Батлан даагч цуцлахаас өмнө хүлээсэн үүргээ биелүүлнэ гэж хуульд заасан.",
      advice: "Урьдчилж мэдэгдэх хугацаа, цуцлахаас өмнөх өрийг хариуцсаар байхыг бичээрэй.",
      text: (_, c) => `${c.A.N} батлан даалтыг дуусгавар болгохоос 3 сарын өмнө ${c.B.d} бичгээр мэдэгдэнэ. Цуцлахаас өмнө хүлээсэн үүргээ биелүүлнэ.`,
      law: ["463.1", "463.3"],
    },
  ],
  whole: undefined,
  missing: undefined,
};

const HEIRS: Topic = {
  id: "heirs",
  label: "Нас барвал, гэр бүлийн хариуцлага",
  find: "Clauses on death or family: the heirs or family of the surety answer for the debt, or the surety stays bound after the borrower dies. One entry for each.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу гэж заасан",
      ask: "what the clause says",
      options: [
        { id: "family", label: "Батлан даагчийн гэр бүл, өвлөгч хариуцна", ask: "the family or heirs of the surety answer for the debt" },
        { id: "debtor", label: "Зээлдэгч нас барсан ч батлан даалт үлдэнэ", ask: "the surety stays bound after the borrower dies" },
      ],
    },
  ],
  note: "Зээлдэгч нас барвал өвлөгч нь өвлөсөн хөрөнгийнхөө хэмжээгээр, батлан даагч төлөгдөөгүй үлдсэн хэсгийг хариуцна гэж хуульд заасан.",
  law: ["461.2"],
  also: "нас барах өвлөх гэр бүл хүүхэд",
  rules: [
    {
      id: "family",
      level: "care",
      when: (f, c) => surety(c) && f.is("what", "family"),
      title: "Таны гэр бүл, өвлөгчид ч өрийг хариуцахаар байна",
      explain: "Өвлөгч өвлөн авсан өвийн хэмжээгээр талийгаачийн үүргийг хүлээнэ гэж хуульд заасан. Энэ заалтыг түүнээс илүү дүнг хариуцуулах гэж ойлгож болзошгүй.",
      advice: "Хасуулах, эсвэл хуульд заасан хэмжээнд оруулж засуулаарай.",
      text: (_, c) => `${c.A.N} нас барвал түүний өвлөгч өвлөн авсан өвийн хэмжээгээр л энэ гэрээний үүргийг хүлээнэ.`,
      law: ["515.2"],
    },
  ],
};

// ───────────────────────── Данс, цалин, хөрөнгө, хувийн хориг ─────────────────────────

const TAKE: Topic = {
  id: "take",
  label: "Данс, цалин, хөрөнгөөс авах",
  find: "The creditor may take the money directly from the surety's bank account or salary, or the surety also pledges its own property. One entry for each.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юунаас",
      ask: "what the money is taken from",
      options: [
        { id: "account", label: "Банкны данс", ask: "money on the surety's bank account" },
        { id: "salary", label: "Цалин", ask: "the surety's salary, through its employer" },
        { id: "property", label: "Барьцаалсан хөрөнгө", ask: "a thing, car, flat or land of the surety that is pledged for the debt" },
      ],
    },
  ],
  also: "данс цалин суутгах барьцаа хөрөнгө",
  rules: [
    {
      id: "account",
      level: "care",
      when: (f, c) => surety(c) && f.is("what", "account"),
      title: "Данснаас тань шууд мөнгө авч болохоор байна",
      explain: "Банк, банк бус санхүүгийн байгууллагын зээлд гэрээнд ингэж заасан бол төлөх хугацаа болмогц батлан даагчийн дансан дахь мөнгөнөөс үл маргах журмаар төлүүлнэ гэж хуульд заасан. Өөрөөр хэлбэл авахаас нь өмнө та маргаж амжихгүй байж болно.",
      advice: "Хасуулахыг хүсээрэй. Зөвшөөрөхгүй бол аль данснаас, хэд хоногийн өмнө мэдэгдэж авахыг бичүүлээрэй.",
      text: (_, c) => `${c.B.N} ${c.A.G} зөвхөн ____________________ дансан дахь мөнгөнөөс, 5 хоногийн өмнө бичгээр мэдэгдсэний дараа төлбөр авна.`,
      law: ["L16230554816671-26.2"],
    },
    {
      id: "salary",
      level: "care",
      when: (f) => f.is("what", "salary"),
      title: (_, c) => (surety(c) ? "Цалингаас тань суутгахаар байна" : "Батлан даагчийн цалингаас суутгах заалт хэрэгжихгүй байж болзошгүй"),
      explain: WAGES.explain,
      advice: (_, c) => (surety(c) ? "Хасуулахыг хүсээрэй." : "Ажил олгогч нь суутгана гэдэгт найдахгүйгээр, батлан даагч өөрөө хэзээ, яаж төлөхийг бичээрэй."),
      text: (_, c) => `${c.A.G} цалингаас зөвхөн хуульд заасан үндэслэл, хэмжээгээр суутгал хийнэ.`,
      law: WAGES.law,
    },
    {
      id: "property",
      level: "care",
      when: (f, c) => surety(c) && f.is("what", "property"),
      title: "Батлан даахаас гадна хөрөнгөө ч барьцаалахаар байна",
      explain: "Өр төлөгдөхгүй бол барьцаалсан хөрөнгөө алдаж болзошгүй. Байр, газрын барьцааны гэрээг бичгээр хийж, улсын бүртгэлд бүртгүүлнэ, үгүй бол хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Барьцааны нөхцөлийг тусад нь уншиж шалгаарай. Батлан даалт, барьцаа хоёрын зөвхөн нэгийг нь үлдээхийг хүсээрэй.",
      text: (_, c) => `Энэ гэрээгээр ${c.A.G} эд хөрөнгийг барьцаалахгүй.`,
      law: ["156.1", "156.2", "156.3"],
    },
  ],
};

const BOUND: Topic = {
  id: "bound",
  label: "Батлан даагчид тавих хориг, үүрэг",
  find: "What the surety itself may not do or must report while the debt is unpaid: travel abroad, take loans, sell property, change address or work. One entry for each.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юуг",
      ask: "what the surety is bound to",
      options: [
        { id: "travel", label: "Гадаад явахгүй, зөвшөөрөл авна", ask: "not to go abroad, or only with the creditor's permission" },
        { id: "money", label: "Зээл авах, хөрөнгөө зарахдаа зөвшөөрөл авна", ask: "not to take loans, guarantee others, sell or give away its property, or only with the creditor's permission" },
        { id: "report", label: "Хаяг, ажил, орлогын өөрчлөлтөө мэдэгдэнэ", ask: "only to tell the creditor: about a change of address, phone, work or income, or about a trip, without needing permission" },
      ],
    },
  ],
  also: "гадаад явах хориглох зээл авах хаяг",
  rules: [
    {
      id: "travel",
      level: "limit",
      when: (f) => f.is("what", "travel"),
      title: (_, c) => (surety(c) ? "Гадаад явахыг тань гэрээгээр хориглохоор байна" : "Батлан даагч гадаад явахыг гэрээгээр хориглохоор бичжээ"),
      explain: TRAVEL.explain,
      advice: (_, c) => (surety(c) ? "Энэ заалтыг хасуулаарай. Оронд нь хаяг, утсаа өөрчилбөл мэдэгдэхээр тохирч болно." : "Энэ заалтад найдаж болохгүй. Оронд нь хаяг, утсаа өөрчилбөл танд мэдэгдэхээр бичээрэй."),
      text: (_, c) => `${c.A.N} оршин суугаа хаяг, утасны дугаараа өөрчилбөл 10 хоногийн дотор ${c.B.d} мэдэгдэнэ.`,
      law: TRAVEL.law,
    },
    {
      id: "money",
      level: "care",
      when: (f, c) => surety(c) && f.is("what", "money"),
      title: "Зээл авах, хөрөнгөө зарахдаа зөвшөөрөл авахаар байна",
      explain: "Зээлдэгч хугацаандаа төлж байхад ч таны мөнгө, хөрөнгийн шийдвэр нөгөө талаас хамаарна. Зөвшөөрөл өгөхгүй бол та яах нь тодорхойгүй.",
      advice: "Хасуулах, эсвэл зөвхөн зээл хоцорсон үед хамаарахаар засуулаарай.",
      text: "Энэ хязгаарлалт зөвхөн зээлдэгч төлбөрөө хугацаанд нь төлөөгүй хугацаанд үйлчилнэ.",
    },
  ],
};

const COSTS: Topic = {
  id: "costs",
  label: "Гэрээний шимтгэл, зардал",
  find: "A fee or cost of making this contract that a party pays: the creditor's fee, notary, registration. One entry for each.",
  fields: [
    { id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that pays it" },
    {
      id: "what",
      kind: "choice",
      label: "Ямар зардал",
      ask: "what kind of cost it is",
      options: [
        { id: "fee", label: "Зээлдүүлэгчийн шимтгэл", ask: "a fee that the creditor itself takes for making or handling the contract" },
        { id: "other", label: "Нотариат, бүртгэл", ask: "costs paid to others: notary, registration" },
      ],
    },
  ],
  also: "нотариат хураамж шимтгэл",
  rules: [
    {
      id: "fee",
      level: "care",
      when: (f, c) => surety(c) && f.mine() && f.is("what", "fee"),
      title: "Гэрээ хийсний шимтгэлийг та төлөхөөр байна",
      explain: "Ломбард, зээлийн үйлчилгээ эрхлэгч батлан даалтын гэрээ хийхдээ шимтгэл, хураамж, нэмэлт төлбөр авахыг хуулиар хориглосон. Банк, банк бус санхүүгийн байгууллага бол гэрээнд бичсэн шимтгэлийг л авна.",
      advice: "Юуны шимтгэл болохыг асуугаарай. Ломбард, зээлийн үйлчилгээ бол хасуулаарай.",
      text: (_, c) => `Энэ гэрээг байгуулахад ${c.B.n} ${c.A.abl} шимтгэл, хураамж авахгүй.`,
      law: ["L16532149634331-15.10", "L16230554816671-6.5"],
    },
  ],
};

// ───────────────────────── Нийтлэг сэдвийн энэ төрлийнх ─────────────────────────

/** Зээлдэгчийн анз `covers`-д орно; энд зөвхөн батлан даагч өөрөө хоцорсны анз */
const LATE: Topic = {
  ...PENALTY,
  label: "Батлан даагчийн өөрийн алданги",
  find: "A penalty (алданги, торгууль, анз) that the surety itself must pay for its own delay or breach, or that the creditor must pay. The borrower's penalty under the loan does not count. One entry for each amount and paying party. A promise that no penalty is charged does not belong here.",
  note: `Алданги хоногт гүйцэтгээгүй үүргийн үнийн дүнгийн 0,5 хувиас, анзын нийт дүн 50 хувиас хэтрэхгүй. ${NO_FINE}`,
  law: ["232.4", "232.6", "452.2"],
  whole: [
    {
      id: "double",
      level: "care",
      when: (all, c) => (surety(c) ? all.filter((f) => f.mine()) : []),
      title: "Зээлдэгчийн өрөөс гадна та өөрөө алданги, торгууль төлөхөөр байна",
      explain: `Таны төлөх дүн зээлдэгчийн өрөөс ч их болж болзошгүй. Батлан даагч гэрээнд заасан хэмжээгээр хариуцлага хүлээнэ гэж хуульд заасан. ${NO_FINE}`,
      advice: "Хасуулахыг хүсээрэй. Зөвшөөрөхгүй бол энэ алданги таны хариуцах дээд дүнд багтана гэж бичүүлээрэй.",
      text: (_, c) => `${c.A.G} төлөх анз түүний хариуцлагын дээд хэмжээнд багтана.`,
      law: ["460.4", "452.2"],
    },
  ],
  missing: undefined,
};

const NAMES: Topic = {
  ...PARTIES,
  find: "The clause or heading that names the parties and the borrower: names, registration numbers, addresses. One entry.",
  missing: {
    ...PARTIES.missing!,
    text: (c) =>
      `${c.B.N} ____________________ (регистрийн дугаар ____________________, хаяг ____________________), ${c.A.n} ____________________ (регистрийн дугаар ____________________, хаяг ____________________) энэ гэрээг байгуулав. Өрийг нь батлан дааж байгаа зээлдэгч: ____________________ (регистрийн дугаар ____________________, хаяг ____________________).`,
  },
};

export const SURETY: CheckDef = {
  key: "surety",
  what: "A surety or guarantee: a person promises a lender or other creditor to pay the debt of somebody else if that person does not pay.",
  topics: [DEBT, MAX, MODE, COVERS, LATER, NOTICE, WAIVE, LASTS, STAY, LEAVES, RECOURSE, OTHERS, TAKE, BOUND, HEIRS, COSTS, LATE, NAMES, CURRENCY_DEBT],
  without: ["price", "refund", "renew"],
  before: [
    { text: "Зээлдэгч огт төлөхгүй бол энэ өрийг юунаас, хэдэн сард төлөхөө тооцоолоорой. Чадахгүй бол гарын үсэг зурахгүй байсан нь дээр.", only: "a" },
    { text: "Зээлийн гэрээний хувийг авч, дүн, хүү, төлөх хуваарийг нь уншаарай. Таны үүрэг тэр гэрээний өрд хамаарна.", only: "a", law: ["458.3"] },
    { text: "Зээлдэгчийн одоогийн үлдэгдэл, хоцролтыг зээлдүүлэгчээс асуугаарай. Батлан даагч шаардвал үнэн зөв мэдээлэл өгөх үүрэгтэй гэж хуульд заасан.", only: "a", law: ["462.2"] },
    { text: "Эхнэр, нөхөртэйгээ урьдчилж ярилцаарай. Таны хувийн хөрөнгө өрөнд хүрэлцэхгүй бол гэр бүлийн дундын хөрөнгөөс танд ногдох хэсгийг тодорхойлж болно гэж хуульд заасан.", only: "a", law: ["129.1.2"] },
    { text: "Нөгөө тал ломбард, зээлийн үйлчилгээ эрхэлдэг бол бүртгэлийн гэрчилгээг нь үзээрэй. Ийм зээлдүүлэгч батлан даалтын нөхцөл бүрийг танд тайлбарлаж өгнө гэж хуульд заасан.", only: "a", law: ["L16532149634331-12.1", "L16532149634331-15.5"] },
    { text: "Батлан даагч энэ өрийг төлөх орлого, хөрөнгөтэй эсэхийг баримтаар нь шалгаарай.", only: "b" },
    { text: "Гэрээг бичгээр хийж, батлан даагчаар өөрөөр нь гарын үсэг зуруулаарай. Батлан даалтын гэрээг бичгээр байгуулна гэж хуульд заасан.", only: "b", law: ["459.1"] },
    { text: "Хэд хэдэн хүн хамтран батлан даасан бол нэгийг нь өрөөс чөлөөлөхөд бусад нь ч чөлөөлөгдөнө. Хэн нэгийг чөлөөлөхөөсөө өмнө үүнийг бодоорой.", only: "b", law: ["239.6"] },
    { text: "Зээл хоцорвол удаалгүй нэхээрэй. Зээлийн өрийг нэхэх хөөн хэлэлцэх хугацаа дуусвал батлан даалтынх ч хамт дуусна.", only: "b", law: ["77.1"] },
    { text: "Та ашиг олохоор байнга зээл олгодог бол эхлээд бүртгүүлээрэй. Бүртгүүлээгүй хүн мөнгөн зээлийн үйл ажиллагаа эрхлэхийг хориглосон.", only: "b", law: ["L16532149634331-12.1"] },
  ],
};
