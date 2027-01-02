import { END, PENALTY, PRICE, TERM } from "@/lib/geree/check/topics/general";
import type { CheckCtx, CheckDef, Facts, Rule, Topic } from "@/lib/geree/check/types";

/**
 * Гэрээнд өөрчлөлт оруулах, гэрээг дуусгавар болгох тохиролцоо. Хоёр тал тэгш (`a` — нэгдүгээр, `b` — хоёрдугаар тал) тул
 * дүрэм бүр хэн төлөх, буцаах, татгалзахыг талбараас нь хардаг.
 *  - `which.does` өөрчлөх, дуусгах хоёрыг ялгана: «юу өөрчлөгдсөн» нь эхнийхэд, «тооцоо, хүлээлцэх» нь хоёрдахад л дутуу гэж гарна.
 *  - Энэ нь нэг талын татгалзал (204, 205, 225) биш, харилцан тохиролцоо тул буцаах, төлөх бүхнийг талууд өөрсдөө бичнэ (189.1, 239.1).
 *  - `job` сэдэв олдвол Хөдөлмөрийн тухай хууль (52.1, 78.1.1) үйлчилнэ. Ажилгүйдлийн тэтгэмж авах болзлыг (L16760148705641-9) бичээгүй: 2027 оноос өөрчлөгдсөн.
 */
const some = (c: CheckCtx, topic: string, test: (f: Facts) => boolean) => c.found(topic).some(test);
const ends = (c: CheckCtx) => some(c, "which", (f) => f.is("does", "end"));
const changes = (c: CheckCtx) => some(c, "which", (f) => f.is("does", "change"));
const kind = (c: CheckCtx, ...ids: string[]) => some(c, "which", (f) => f.is("kind", ...ids));
const job = (c: CheckCtx) => c.found("job").length > 0 || kind(c, "job");
/** Би ажилтан уу */
const staff = (c: CheckCtx) => some(c, "job", (f) => f.mine() && !f.theirs());
/** Би ажил олгогч уу */
const boss = (c: CheckCtx) => some(c, "job", (f) => f.theirs() && !f.mine());
/** Заалт ажилтанд, ажил олгогчид хамаарах эсэх (хоёуланд нь хамаарвал хоёулаа үнэн) */
const onStaff = (f: Facts, c: CheckCtx) => (staff(c) && f.mine()) || (boss(c) && f.theirs());
const onBoss = (f: Facts, c: CheckCtx) => (boss(c) && f.mine()) || (staff(c) && f.theirs());
/** Нөгөө тал надад өртэй үлдэж байгаа эсэх («тооцоо дууссан» бол `who` хоосон) */
const owedMe = (c: CheckCtx) => some(c, "price", (f) => f.theirs() && !f.mine());

const KEEP_TEXT = "Энэ тохиролцоогоор өөрчлөөгүй Үндсэн гэрээний бүх нөхцөл хэвээр үйлчилнэ. Өмнө үүссэн төлбөр, шаардлага хүчинтэй үлдэнэ.";
const WHICH: Topic = {
  id: "which",
  label: "Аль гэрээг өөрчлөх, дуусгах",
  find: "The clause or heading that names the earlier contract (main contract, үндсэн гэрээ) which this agreement changes or ends: its name, date and number. One entry.",
  fields: [
    {
      id: "does",
      kind: "choice",
      label: "Юу хийж байгаа",
      ask: "what this agreement does with the earlier contract",
      options: [
        { id: "change", label: "Өөрчилнө, сунгана", ask: "some terms are changed, added or removed, or the time is extended; the contract goes on" },
        { id: "end", label: "Дуусгана", ask: "the contract is ended" },
        { id: "replace", label: "Шинэ гэрээгээр солино", ask: "the earlier contract is replaced by this new contract, or is void from now on and only the new one counts" },
      ],
    },
    {
      id: "kind",
      kind: "choice",
      label: "Ямар гэрээ",
      ask: "what the earlier contract is",
      options: [
        { id: "sale", label: "Байр, байшин, газар худалдах, шилжүүлэх", ask: "sale, gift or exchange of a flat, building or land" },
        { id: "pledge", label: "Байр, газар барьцаалах", ask: "pledge or mortgage of a flat, building or land" },
        { id: "lease", label: "Байр, газар түрээслэх", ask: "lease (түрээс) of a flat, building, office, shop or land for business" },
        { id: "rent", label: "Сууц, эд зүйл хөлслөх", ask: "rent of a dwelling to live in, or of a movable thing such as a vehicle or tool" },
        { id: "loan", label: "Зээл", ask: "a loan of money, or a sale on credit" },
        { id: "work", label: "Ажил, үйлчилгээ, бараа нийлүүлэх", ask: "work, services or the delivery of goods for a private customer" },
        { id: "state", label: "Төрийн худалдан авалт", ask: "a contract with a state body made under the law on public procurement or after a state tender" },
        { id: "job", label: "Хөдөлмөрийн гэрээ", ask: "an employment contract" },
        { id: "family", label: "Гэр бүлийн гэрээ", ask: "a marriage contract, or an agreement about children or child support" },
        { id: "other", label: "Бусад", ask: "another contract" },
      ],
    },
  ],
  also: "үндсэн гэрээ дугаар огноо сунгах дуусгавар",
  rules: [
    {
      id: "replace",
      level: "care",
      when: (f) => f.is("does", "replace"),
      title: "Хуучин гэрээг шинэ гэрээгээр бүрэн солихоор байна",
      explain: "Талууд өмнөх үүргийг солихоор тохирвол өмнөх нь дуусгавар болно гэж хуульд заасан. Хуучин гэрээгээр авах байсан мөнгө, алданги, баталгаа, барьцаагаа шинэ гэрээнд бичээгүй бол алдаж болзошгүй.",
      advice: "Солих хэрэггүй бол «өөрчлөлт оруулна» гэж засуулаарай. Солих бол хуучин гэрээнээс үлдсэн төлбөр бүрийг нэрлэж бичүүлнэ.",
      text: KEEP_TEXT,
      law: ["236.1.3", "236.2"],
    },
    {
      id: "state",
      level: "care",
      when: (f) => f.is("kind", "state") && f.is("does", "change", "replace"),
      title: "Төрийн худалдан авалтын гэрээг цөөн үндэслэлээр л өөрчилж болно",
      explain: "Хугацааг урьдчилан харах боломжгүй онцгой байдал, эсвэл гэрээнд заасан үндэслэлээр сунгаж, үнийг хуульд заасан аргачлалаар тохируулж болно. Өөр үндэслэлээр өөрчлөхийг хориглосон бөгөөд тийм өөрчлөлт илт хууль бус гэж хуульд заасан.",
      advice: "Аль үндэслэлээр өөрчилж байгааг нэрлэж бичүүлээрэй. Түүнийг нотлох баримтыг хавсаргана.",
      text: "Энэ өөрчлөлтийг дараах үндэслэлээр хийв: ____________________. Үндэслэлийг нотлох баримтыг энэ тохиролцоонд хавсаргав.",
      law: ["L16760359992351-40.1.1", "L16760359992351-40.1.2", "L16760359992351-40.2.1", "L16760359992351-41.2"],
    },
    {
      id: "family",
      level: "care",
      when: (f) => f.is("kind", "family"),
      title: "Гэр бүлийн гэрээг анх байгуулсан хэлбэрээр нь өөрчилж, дуусгана",
      explain: "Гэрлэлтийн гэрээ, эцэг, эхийн эрх, үүргийн гэрээг бичгээр хийж, нотариатаар гэрчлүүлдэг. Өөрчлөх, цуцлахад ч мөн адил. Тэтгэлгийн гэрээг ч нотариатаар гэрчлүүлдэг бөгөөд тэтгэлгийг хуульд заасан доод хэмжээнээс бууруулж болохгүй.",
      advice: "Гарын үсгээ нотариатч дээр зураарай. Тэтгэлэг өөрчилж байгаа бол доод хэмжээг урьдчилж асууна.",
      text: "Талууд энэ тохиролцоог нотариатаар гэрчлүүлнэ. Тохиролцоо гэрчлүүлснээр хүчин төгөлдөр болно.",
      law: ["L17438692438732-22.1", "L17438692438732-23.3", "L17438692438732-33.4", "L17438692438732-46.3", "L17438692438732-46.4"],
    },
  ],
  missing: {
    title: "Аль гэрээг өөрчилж, дуусгаж байгаа нь тодорхой бичигдээгүй",
    why: "Хоёр талын хооронд хэд хэдэн гэрээ байвал алинд нь хамаарах дээр маргаан гарна. Гэрээний нэр, өдөр, дугаарыг бичдэг.",
    text: "Энэ тохиролцоо талуудын 20___ оны ___ сарын ___-ны өдөр байгуулсан ____________________ гэрээнд (дугаар ____________________, цаашид «Үндсэн гэрээ» гэх) хамаарна.",
    words: ["үндсэн гэрээ", "байгуулсан", "дугаар"],
  },
};

const TERMS: Topic = {
  id: "terms",
  label: "Юу өөрчлөгдөх",
  find: "Each term of the earlier contract that is changed, added or removed: price, payment days, end date, amount of work, interest, penalty, another clause. One entry per changed term.",
  fields: [
    { id: "who", kind: "who", label: "Хэнд хүндрэх", ask: "the party that pays more, does more, waits longer or gets less because of this change; empty if that cannot be told from the words" },
    {
      id: "what",
      kind: "choice",
      label: "Юу",
      ask: "which term is changed",
      options: [
        { id: "price", label: "Үнэ, хөлс, цалин", ask: "price, rent, fee, wages or interest" },
        { id: "end", label: "Гэрээ дуусах өдөр", ask: "the day on which the contract ends, or how long it runs" },
        { id: "time", label: "Гүйцэтгэх, төлөх өдөр", ask: "a deadline or the payment days, not the end of the contract" },
        { id: "work", label: "Ажил, зүйлийн хэмжээ", ask: "the amount of work, goods, area or duties" },
        { id: "other", label: "Бусад заалт", ask: "another clause" },
      ],
    },
    {
      id: "clear",
      kind: "choice",
      label: "Тодорхой эсэх",
      ask: "whether the new term can be read from the words",
      options: [
        { id: "exact", label: "Шинэ тоо, өдөр, үг нь бичигдсэн", ask: "the new number, day or wording is written down, here or in an annex" },
        { id: "vague", label: "Дараа тохирно, тодорхойгүй", ask: "it says only that the term will change or will be agreed later" },
      ],
    },
  ],
  note: "Гэрээг хоёр тал тохиролцож өөрчилнө. Нөхцөл байдал илт өөрчлөгдсөн бол гэрээгээ нийцүүлэхийг бие биеэсээ шаардаж болно гэж хуульд заасан.",
  law: ["189.1", "220.1"],
  also: "нэмэлт өөрчлөлт үнэ хугацаа сунгах",
  rules: [
    {
      id: "worse",
      level: "care",
      when: (f, c) => f.mine() && !f.theirs() && !job(c) && !ends(c),
      title: "Энэ өөрчлөлтөөр таны нөхцөл хүндэрч байна",
      explain: "Танд тохирохгүй бол гарын үсэг зурахгүй байж болно, тэгвэл хуучин нөхцөл хэвээр үйлчилнэ. Харин нөхцөл байдал илт өөрчлөгдсөн байхад нийцүүлэхийг зөвшөөрөхгүй бол эрх ашиг нь хөндөгдсөн тал гэрээнээс татгалзаж болно гэж хуульд заасан.",
      advice: "Оронд нь юу авахаа тохироорой: удаан хугацаа, хямд үнэ, алдангиас чөлөөлөх гэх мэт.",
      text: "Энэ өөрчлөлт 20___ оны ___ сарын ___-ны өдрийг дуустал үйлчилнэ. Түүнээс хойш Үндсэн гэрээний анхны нөхцөлийг хэрэглэнэ.",
      law: ["220.1", "220.4"],
    },
    {
      id: "jobTerm",
      level: "care",
      when: (f, c) => f.is("what", "end") && job(c) && !ends(c),
      title: "Хөдөлмөрийн гэрээг хуулиар голдуу хугацаагүй байгуулдаг",
      explain:
        "Гэрээ дуусах өдөр тогтоож, сунгаж байгаа бол үндэслэлийг нь шалгаарай. Хугацаатай гэрээг туршилт, дагалдан, улирлын ажил, түр ажлын байр, ажилтны түр эзгүй байр, санхүүжилт нь хугацаатай ажилд байгуулна. Анхны болон сунгасан хугацааны нийлбэр хоёр жилээс дээш бол хуульд зааснаас бусад тохиолдолд хугацаагүй гэрээ гэж тооцно.",
      advice: "Ажил нь байнгынх бол хугацаагүй гэж бичүүлээрэй. Хугацаатай бол шалтгааныг нь гэрээнд бичнэ.",
      text: "Хөдөлмөрийн гэрээ хугацаагүй үйлчилнэ.",
      law: ["HT-50.1", "HT-50.4"],
    },
    {
      id: "vague",
      level: "care",
      when: (f) => f.is("clear", "vague"),
      title: "Шинэ нөхцөл нь яг юу болох нь бичигдээгүй",
      explain: "Агуулгыг нь тодорхойлох боломжгүй хэлцлийг хийгдээгүйд тооцно гэж хуульд заасан. Хуучин, шинэ нөхцөлийн аль нь үйлчлэх дээр маргаан гарна.",
      advice: "Хуучнаар ямар байсан, шинээр ямар болохыг тоо, өдрөөр нь бичүүлээрэй.",
      text: "Үндсэн гэрээний ____ дугаар заалтын «____________________» гэснийг «____________________» гэж өөрчилнө.",
      law: ["43.4"],
    },
  ],
  missing: {
    title: "Яг юу өөрчлөгдөж байгаа нь бичигдээгүй",
    why: "Аль заалт, хуучнаасаа ямар болж өөрчлөгдсөнийг бичээгүй бол өөрчлөлт хийгээгүйтэй адил болж болзошгүй. Агуулгыг нь тодорхойлох боломжгүй хэлцлийг хийгдээгүйд тооцно гэж хуульд заасан.",
    text: "Үндсэн гэрээний ____ дугаар заалтын «____________________» гэснийг «____________________» гэж өөрчилнө.",
    law: ["43.4"],
    words: ["өөрчил", "нэмэлт", "гэснийг", "сунга"],
    when: changes,
  },
};

const KEEP: Topic = {
  id: "keep",
  label: "Бусад нөхцөл хэвээр",
  find: "A statement that the terms of the earlier contract which are not changed stay in force, or which text is followed if the two differ.",
  also: "хэвээр үйлчилнэ салшгүй хэсэг",
  missing: {
    title: "Өөрчлөөгүй нөхцөл хэвээр үлдэх нь бичигдээгүй",
    why: "Ингэж бичээгүй бол энэ бичиг хуучин гэрээг бүхэлд нь сольсон гэж маргах зай үлдэнэ. Тэгвэл өмнөх үүрэг дуусгавар болно гэж хуульд заасан.",
    text: KEEP_TEXT,
    law: ["236.1.3", "236.2"],
    words: ["хэвээр", "салшгүй", "үйлчилнэ"],
    when: changes,
  },
};

const FROM: Topic = {
  ...TERM,
  label: "Хэзээнээс",
  find: "The day from which the change takes effect, or the day on which the earlier contract ends. One entry. A new end date of the contract belongs to the topic terms.",
  fields: [
    {
      id: "from",
      kind: "choice",
      label: "Хэзээнээс",
      ask: "from when it applies",
      options: [
        { id: "sign", label: "Гарын үсэг зурсан өдрөөс", ask: "from the day of signing, certification or registration" },
        { id: "date", label: "Ирэх тодорхой өдрөөс", ask: "from a named day on or after the day of signing" },
        { id: "back", label: "Өнгөрсөн өдрөөс", ask: "from a day before the day of signing" },
      ],
    },
  ],
  rules: [
    {
      id: "back",
      level: "care",
      when: (f) => f.is("from", "back"),
      title: "Өнгөрсөн өдрөөс эхлэн үйлчлэхээр бичжээ",
      explain: "Өнгөрсөн хугацааны төлбөр, алданги, хийсэн ажил шинэ нөхцөлөөр дахин бодогдож, хэн нэгэн нь өртэй гарч болзошгүй.",
      advice: "Тэр өдрөөс хойш төлсөн, төлөх байсан мөнгөө шинэ нөхцөлөөр тооцоод, зөрүүг нь хэн төлөхийг бичүүлээрэй.",
      text: "Гарын үсэг зурахаас өмнөх хугацаанд Үндсэн гэрээний тухайн үед үйлчилж байсан нөхцөлийг хэрэглэнэ. Өмнөх хугацааны төлбөрийг дахин тооцохгүй.",
    },
  ],
  missing: {
    title: "Хэзээнээс хэрэгжих өдөр нь бичигдээгүй",
    why: "Энгийн бичгийн хэлцэл гарын үсэг зурснаар хүчинтэй болдог гэж хуульд заасан. Хуучин нөхцөл яг хэдий хүртэл үйлчилснийг бичээгүй бол төлбөр тооцоход маргаан гарна.",
    text: (c) => (ends(c) ? "Үндсэн гэрээ 20___ оны ___ сарын ___-ны өдөр дуусгавар болно." : "Шинэ нөхцөл 20___ оны ___ сарын ___-ны өдрөөс хэрэгжинэ. Түүнээс өмнө Үндсэн гэрээний хуучин нөхцөл үйлчилнэ."),
    law: ["42.2"],
    words: ["өдрөөс", "дуусгавар", "хэрэгжинэ", "хүчин төгөлдөр"],
  },
};

const FORM: Topic = {
  id: "form",
  label: "Нотариат, улсын бүртгэл",
  find: "A statement that the earlier contract was certified by a notary or registered with the state register, or that this agreement will be. One entry.",
  fields: [
    {
      id: "first",
      kind: "choice",
      label: "Хуучин гэрээ",
      ask: "the form of the earlier contract",
      options: [
        { id: "notary", label: "Нотариатаар гэрчлүүлсэн", ask: "certified by a notary, no registration is mentioned" },
        { id: "registry", label: "Улсын бүртгэлд бүртгүүлсэн", ask: "registered with the state register (also if it was certified as well)" },
      ],
    },
    {
      id: "now",
      kind: "choice",
      label: "Энэ тохиролцоо",
      ask: "whether this agreement will have the same form",
      options: [
        { id: "same", label: "Мөн гэрчлүүлнэ, бүртгүүлнэ", ask: "it says that this agreement is or will be certified or registered too" },
        { id: "plain", label: "Гэрчлүүлэхгүй, бүртгүүлэхгүй", ask: "it says that signatures are enough" },
      ],
    },
  ],
  note: "Хуульд гэрчлүүлэх, бүртгүүлэхээр заасан хэлцлийг гэрчлүүлж, бүртгүүлснээр хийсэнд тооцно.",
  law: ["43.2.3"],
  also: "гэрчлүүлэх бүртгүүлэх",
  rules: [
    {
      id: "notary",
      level: "care",
      when: (f) => f.is("first", "notary") && !f.is("now", "same"),
      title: "Хуучин гэрээ нотариаттай, харин энэ тохиролцоог гэрчлүүлэхээр заагаагүй",
      explain: "Хуульд нотариатаар гэрчлүүлэхээр заасан хэлцлийг гэрчлүүлснээр л хийсэнд тооцно. Тийм гэрээний өөрчлөлтийг гэрчлүүлээгүй бол хүчингүй гэж маргагдаж болзошгүй.",
      advice: "Хоёулаа хамт нотариатад очиж гэрчлүүлээрэй. Түүнээс өмнө шинэ нөхцөлөөр мөнгө бүү шилжүүлээрэй.",
      text: "Үндсэн гэрээг нотариатаар гэрчлүүлсэн тул талууд энэ тохиролцоог мөн нотариатаар гэрчлүүлнэ. Тохиролцоо гэрчлүүлснээр хүчин төгөлдөр болно.",
      law: ["42.4", "43.2.3"],
    },
    {
      id: "registry",
      level: "care",
      when: (f) => f.is("first", "registry") && !f.is("now", "same"),
      title: "Энэ тохиролцоог улсын бүртгэлд бүртгүүлэхээр заагаагүй",
      explain: "Бүртгэлтэй гэрээний эрх, үүрэг өөрчлөгдсөн, гэрээ дуусгавар болсон бол бүртгэлд өөрчлөлт оруулна гэж хуульд заасан. Бүртгэлд хуучин түрээс, барьцаа үлдвэл байр, газрыг зарах, барьцаалахад саад болно.",
      advice: "Хэн, хэд хоногийн дотор бүртгүүлэх, хураамжийг хэн төлөхийг бичүүлээрэй.",
      text: "Талууд гарын үсэг зурснаас хойш ____ хоногийн дотор энэ өөрчлөлтийг улсын бүртгэлд бүртгүүлнэ. Тал бүр шаардлагатай баримт бичгээ гаргаж өгч, зардлыг тэнцүү хуваан төлнө.",
      law: ["L13589-15.5"],
    },
  ],
  missing: {
    title: "Нотариат, улсын бүртгэлийн тухай бичигдээгүй",
    why: "Байр, газар шилжүүлэх хэлцлийг нотариатаар гэрчлүүлж, байр, газрын барьцаа, түрээсийн гэрээг улсын бүртгэлд бүртгүүлдэг. Эрх, үүрэг өөрчлөгдсөн, гэрээ дууссан бол бүртгэлд мөн өөрчлөлт оруулна гэж хуульд заасан.",
    text: "Үндсэн гэрээг нотариатаар гэрчлүүлсэн, эсхүл улсын бүртгэлд бүртгүүлсэн бол талууд энэ тохиролцоог мөн тэр хэлбэрээр хийнэ. Үүнийг гарын үсэг зурснаас хойш ____ хоногийн дотор хамтран гүйцэтгэнэ.",
    law: ["109.2", "156.2", "318.3", "L13589-15.5"],
    words: ["нотариат", "бүртгэл", "бүртгүүл"],
    when: (c) => kind(c, "sale", "pledge", "lease"),
  },
};

const OWE: Topic = {
  ...PRICE,
  label: "Тооцоо, үлдэгдэл",
  find: "What one party still owes the other under the earlier contract after this agreement, or the statement that nobody owes anything (тооцоо дууссан). One entry per debt. Deposits belong to the topic deposit, old penalties to past, a payment for ending early to fee, an employee's last wages to jobPay.",
  fields: [
    {
      id: "state",
      kind: "choice",
      label: "Үлдэгдэл",
      ask: "what the clause says",
      options: [
        { id: "owe", label: "Өр, үлдэгдэл бий", ask: "one party still has to pay" },
        { id: "none", label: "Тооцоо дууссан", ask: "nobody owes anything, or everything is settled" },
      ],
    },
    { id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that still has to pay; empty if nobody owes anything" },
    { id: "sum", kind: "money", label: "Дүн", ask: "the sum still owed in төгрөг" },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ",
      ask: "when it is paid",
      options: [
        { id: "date", label: "Өдөр, хуваарь нь тодорхой", ask: "on signing, by a named day, within a number of days, or in parts on named days" },
        { id: "open", label: "Хугацаагүй", ask: "no day is named, or only words such as when possible" },
      ],
    },
  ],
  also: "үлдэгдэл өр тооцоо нийлэх",
  rules: [
    {
      id: "admit",
      level: "care",
      when: (f) => f.is("state", "owe") && f.mine(),
      title: "Та үлдэгдэл өрөө бичгээр хүлээн зөвшөөрч байна",
      explain: "Дүн нь буруу байсан ч дараа нь маргахад хэцүү болно. Өрөө хүлээн зөвшөөрвөл шүүхээр нэхэх хуулийн хугацаа шинээр тоологдож эхэлдэг.",
      advice: "Төлсөн баримтаа нэг бүрчлэн тулгаарай. Дүнд алданги, хүү орсон эсэхийг тусад нь бичүүлнэ.",
      text: (_, c) => `${c.Me.N} ${c.You.d} үндсэн төлбөр ____________________ төгрөг, хүү ____________________ төгрөг, алданги ____________________ төгрөг, нийт ____________________ төгрөг төлөхөөр үлдэв.`,
      law: ["79.1", "79.7"],
    },
    {
      id: "sum",
      level: "care",
      when: (f) => f.is("state", "owe") && f.none("sum"),
      title: "Хэдэн төгрөг үлдсэн нь бичигдээгүй",
      explain: "Тоо бичээгүй бол хэн хэдийг төлсөн дээр дахин маргана.",
      advice: "Тооцоогоо нийлж, үлдсэн дүнг тоо, үсгээр бичүүлээрэй.",
      text: "Талууд тооцоогоо нийлж, үлдэгдэл төлбөрийг нийт ____________________ төгрөг гэж тогтоов.",
    },
    {
      id: "open",
      level: "care",
      when: (f) => f.is("state", "owe") && f.theirs() && !f.mine() && !f.is("when", "date"),
      title: "Үлдсэн мөнгөө хэзээ авах өдөр тодорхойгүй",
      explain: "Өдөр заагаагүй бол таныг шаардсанаас хойш 10 хоногийн дотор төлөхөөр хуульд заасан. Өдрийг нь бичвэл хоцорсон эсэх дээр маргахгүй.",
      advice: "Төлөх өдөр, дансны дугаарыг бичүүлээрэй.",
      text: (_, c) => `${c.You.N} үлдсэн төлбөрийг 20___ оны ___ сарын ___-ны өдрийн дотор ${c.Me.G} ____________________ дансанд шилжүүлнэ.`,
      law: ["208.3"],
    },
    {
      id: "none",
      level: "care",
      when: (f) => f.is("state", "none"),
      title: "Хоёр тал бие биедээ өргүй гэж баталж байна",
      explain: "Энэ бичиг тооцоо дууссаны баримт болно. Барьцаа мөнгө, урьдчилгаа, дутуу хөлс, ашиглалтын төлбөрөө орхигдуулсан бол дараа нь нэхэхэд хэцүү.",
      advice: "Гарын үсэг зурахаасаа өмнө авах, өгөх мөнгөө нэг бүрчлэн жагсаагаарай. Үлдсэн зүйл байвал нэрлэж бичүүлнэ.",
      text: "Дараах төлбөр төлөгдөөгүй үлдсэн бөгөөд энэ заалтад хамаарахгүй: ____________________, ____________________ төгрөг.",
    },
  ],
  missing: {
    title: "Хэн хэнд хэдэн төгрөг төлөхөөр үлдсэн нь бичигдээгүй",
    why: "Гэрээ дуусахад урьдчилгаа, дутуу хөлс, ашиглалтын төлбөр ихэвчлэн үлддэг. Тооцоогоо бичээгүй бол дараа нь хоёр тал хэдийг төлөх дээр маргана.",
    text: "Талууд тооцоогоо нийлэв. ____________________ нь ____________________ -д нийт ____________________ төгрөгийг 20___ оны ___ сарын ___-ны өдрийн дотор төлнө. Өөр өр төлбөр байхгүй.",
    words: ["тооцоо", "үлдэгдэл", "төгрөг", "төлбөр"],
    when: (c) => ends(c) && !job(c),
  },
};

const DEPOSIT: Topic = {
  id: "deposit",
  label: "Барьцаа мөнгө, урьдчилгаа",
  find: "What happens with a deposit (барьцаа мөнгө, дэнчин) or a prepayment (урьдчилгаа) that was given under the earlier contract.",
  fields: [
    { id: "who", kind: "who", label: "Хэн өгсөн", ask: "the party that gave the deposit or prepayment" },
    {
      id: "how",
      kind: "choice",
      label: "Яах",
      ask: "what happens with it",
      options: [
        { id: "back", label: "Буцааж өгнө", ask: "it is given back in full, or after named deductions" },
        { id: "count", label: "Төлбөрт тооцно", ask: "it is counted towards a named debt or future payments" },
        { id: "kept", label: "Буцааж өгөхгүй", ask: "the other party keeps it" },
      ],
    },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ",
      ask: "when it is given back; empty if it is not given back",
      options: [
        { id: "date", label: "Өдөр, хугацаа нь бичигдсэн", ask: "on signing, at the hand-over, by a named day or event, or within a number of days" },
        { id: "open", label: "Хугацаагүй", ask: "no time is named, or only words such as soon or when possible" },
      ],
    },
  ],
  also: "барьцаа дэнчин урьдчилгаа буцаах",
  rules: [
    {
      id: "kept",
      level: "care",
      when: (f) => f.mine() && f.is("how", "kept"),
      title: "Өгсөн барьцаа, урьдчилгаагаа буцааж авахгүйгээр байна",
      explain: "Та энд гарын үсэг зурвал мөнгөө нөгөө талд үлдээхийг зөвшөөрсөн болно. Ямар хохирол, өрийн төлөө хэдэн төгрөг үлдээж байгааг бичээгүй бол дараа нь маргахад хэцүү.",
      advice: "Нөгөө талаас хохирол, өрийн баримт гаргуулж, зөвхөн тэр дүнг суутгахаар засуулаарай.",
      text: (_, c) => `${c.You.N} барьцаа, урьдчилгаанаас баримтаар нотолсон ____________________ төгрөгийг суутгаж, үлдсэн ____________________ төгрөгийг ____ хоногийн дотор ${c.Me.d} буцааж өгнө.`,
    },
    {
      id: "noDays",
      level: "care",
      when: (f) => f.mine() && f.is("how", "back") && (f.none("when") || f.is("when", "open")),
      title: "Барьцаа, урьдчилгааг хэзээ буцааж өгөх нь бичигдээгүй",
      explain: "Өдөр заагаагүй бол таныг шаардсанаас хойш 10 хоногийн дотор буцаахаар хуульд заасан. Өдрийг нь бичвэл маргахгүй.",
      advice: "Буцаах өдөр, дүн, дансны дугаарыг бичүүлээрэй.",
      text: (_, c) => `${c.You.N} барьцаа, урьдчилгааны ____________________ төгрөгийг ____ хоногийн дотор ${c.Me.G} ____________________ дансанд буцааж шилжүүлнэ.`,
      law: ["208.3"],
    },
  ],
  missing: {
    title: "Барьцаа мөнгийг яах нь бичигдээгүй",
    why: "Түрээс, хөлсний гэрээ дуусахад хамгийн их маргаан барьцаа мөнгөнөөс гардаг. Барьцаа авч, өгсөн бол хэдийг, хэзээ буцаахыг бичнэ. Барьцаагүй байсан бол энэ танд хамаарахгүй.",
    text: "Барьцаа мөнгө ____________________ төгрөгийг эд зүйлийг хүлээлцсэнээс хойш ____ хоногийн дотор буцааж өгнө. Суутгал хийх бол шалтгаан, дүнг баримтаар нотолно.",
    words: ["барьцаа", "дэнчин", "урьдчилгаа"],
    when: (c) => ends(c) && kind(c, "rent", "lease"),
  },
};

const GIVE_BACK: Topic = {
  id: "handback",
  label: "Эд зүйл буцаах, хүлээлцэх",
  find: "A thing, place, key, goods or papers that a party must give back or hand over because of this agreement: what, when and in what state. Money does not belong here.",
  fields: [
    { id: "who", kind: "who", label: "Хэн буцаах", ask: "the party that gives it back or hands it over" },
    {
      id: "what",
      kind: "choice",
      label: "Юу",
      ask: "what is given back",
      options: [
        { id: "used", label: "Хэрэглэж байсан байр, зүйл", ask: "the flat, building, land, vehicle or thing that this party rented or leased" },
        { id: "other", label: "Бараа, бичиг баримт, бусад", ask: "goods, unfinished work, papers, tools or something else" },
      ],
    },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ",
      ask: "when it is given back",
      options: [
        { id: "date", label: "Өдөр, хугацаа нь бичигдсэн", ask: "on signing, at the hand-over, by a named day or event, or within a number of days" },
        { id: "open", label: "Хугацаагүй", ask: "no time is named, or only words such as soon or when possible" },
      ],
    },
  ],
  also: "хүлээлгэн өгөх түлхүүр акт",
  rules: [
    {
      id: "late",
      level: "care",
      when: (f) => f.mine() && f.is("what", "used"),
      title: "Хугацаанд нь буцааж өгөхгүй бол хөлс нэмэгдэнэ",
      explain: "Гэрээ дууссаны дараа байр, зүйлийг буцаахаа хойшлуулбал хожимдсон хугацааны хөлсийг нэхэж болно гэж хуульд заасан.",
      advice: "Суллах өдрөө бодитоор тогтоогоорой. Хүлээлгэж өгөхдөө зураг авч, тоолуурын заалтыг актад бичүүлнэ.",
      text: "Эд зүйлийг хүлээлцэхдээ талууд акт үйлдэж, байдал, тоолуурын заалт, гэмтлийг тэмдэглэнэ. Актад бичээгүй гэмтлийг дараа нь нэхэхгүй.",
      law: ["295.4", "326.2"],
    },
    {
      id: "noDays",
      level: "care",
      when: (f) => f.theirs() && !f.mine() && (f.none("when") || f.is("when", "open")),
      title: "Эд зүйлээ хэзээ буцааж авах нь бичигдээгүй",
      explain: "Өдөр заагаагүй бол таныг шаардсанаас хойш 10 хоногийн дотор өгөхөөр хуульд заасан. Өдрийг нь бичвэл хоцорсон эсэх дээр маргахгүй.",
      advice: "Буцааж өгөх өдөр, ямар байдалтай байхыг бичүүлээрэй.",
      text: (_, c) => `${c.You.N} эд зүйлийг 20___ оны ___ сарын ___-ны өдрийн дотор ${c.Me.d} актаар хүлээлгэж өгнө. Ердийн элэгдлээс бусад гэмтлийг нөхөн төлнө.`,
      law: ["208.3"],
    },
  ],
  missing: {
    title: "Байр, зүйлийг хэзээ, яаж хүлээлцэх нь бичигдээгүй",
    why: "Хүлээлгэж өгөөгүй хугацааны хөлсийг нэхэж болно гэж хуульд заасан. Өдөр, байдлыг нь тэмдэглээгүй бол гэмтлийг хэн хариуцах дээр маргаан гарна.",
    text: "Түрээсэлсэн, хөлсөлсөн эд зүйлийг 20___ оны ___ сарын ___-ны өдөр актаар хүлээлцэнэ. Актад байдал, тоолуурын заалт, гэмтлийг бичиж, хоёр тал гарын үсэг зурна.",
    law: ["295.4", "326.2"],
    words: ["хүлээлгэ", "хүлээлц", "түлхүүр", "суллах"],
    when: (c) => ends(c) && kind(c, "rent", "lease"),
  },
};

const RELEASE: Topic = {
  id: "release",
  label: "Дахин нэхэхгүй, гомдолгүй",
  find: "A party gives up claims under the earlier contract or says that it has no further complaint: 'цаашид ямар нэгэн гомдол, шаардлагагүй'. Old penalties alone belong to the topic past.",
  fields: [
    { id: "who", kind: "who", label: "Хэн татгалзах", ask: "the party that gives up its claims; both if it is mutual" },
    {
      id: "scope",
      kind: "choice",
      label: "Юунаас татгалзах",
      ask: "how far it goes",
      options: [
        { id: "all", label: "Бүх зүйлээс, мэдээгүй нь ч орно", ask: "every claim or any claim whatever, without an exception for what is unknown or still owed" },
        { id: "named", label: "Зөвхөн нэрлэсэн, мэдэж байснаас", ask: "only named claims, claims known at signing, or everything except named claims" },
      ],
    },
    {
      id: "from",
      kind: "choice",
      label: "Хэзээнээс",
      ask: "from when the claims are given up",
      options: [
        { id: "sign", label: "Гарын үсэг зурмагц", ask: "on signing" },
        { id: "paid", label: "Бүх үүрэг биелсний дараа", ask: "only after the payments and duties of this agreement are fulfilled" },
      ],
    },
  ],
  note: "Талууд тохиролцож өр, шаардлагаас чөлөөлбөл тэр үүрэг дуусгавар болно гэж хуульд заасан.",
  law: ["239.1"],
  also: "гомдолгүй шаардлагагүй нэхэмжлэхгүй",
  rules: [
    {
      id: "early",
      level: "care",
      when: (f, c) => f.mine() && f.is("from", "sign") && owedMe(c),
      title: "Мөнгөө авахаасаа өмнө та шаардлагаа хаахаар байна",
      explain: "Нөгөө тал танд төлөх өртэй үлдэж байхад гомдолгүй гэж бичвэл тэр мөнгө ч хамт хаагдсан гэж маргагдаж болзошгүй. Талууд тохиролцож шаардлагаас чөлөөлбөл тэр үүрэг дуусгавар болно гэж хуульд заасан.",
      advice: "«Энд заасан мөнгө бүрэн төлөгдсөний дараа» гэж засуулаарай.",
      text: (_, c) => `${c.You.N} энэ тохиролцоонд заасан төлбөрийг бүрэн төлснөөр ${c.Me.N} Үндсэн гэрээний талаар нэмж шаардлага гаргахгүй.`,
      law: ["239.1"],
    },
    {
      id: "wages",
      level: "care",
      when: (f, c) => f.mine() && f.is("scope", "all") && staff(c),
      title: "Цалин, амралтын мөнгөө ч нэхэхгүй гэж ойлгогдохоор байна",
      explain: "Ажил дууссан нь ажилласан хугацааны цалин, алданги, олговроос ажил олгогчийг чөлөөлөх үндэслэл болохгүй гэж хуульд заасан. Гэхдээ ийм үг маргааныг хүндрүүлнэ.",
      advice: "Мөнгөө бүрэн авах хүртлээ энэ заалтыг хасуулаарай.",
      text: "Энэ заалт ажилтны хуульд заасны дагуу авах цалин хөлс, эдлээгүй амралтын цалин, олговор, нөхөн төлбөрт хамаарахгүй.",
      law: ["HT-128.1", "HT-12.3"],
    },
    {
      id: "unknown",
      level: "care",
      when: (f, c) => f.mine() && f.is("scope", "all") && !staff(c),
      title: "Одоо мэдэхгүй байгаа шаардлагаа ч хамт хаахаар байна",
      explain: "Далд гэмтэл, доголдол, тооцоонд ороогүй төлбөр дараа нь гарч ирвэл нэхэхэд хэцүү болно. Талууд тохиролцож шаардлагаас чөлөөлбөл тэр үүрэг дуусгавар болно гэж хуульд заасан.",
      advice: "Мэдэж байгаа шаардлагаар нь хязгаарлуулж, үлдэх зүйлээ нэрлэж бичүүлээрэй.",
      text: "Энэ заалт зөвхөн гарын үсэг зурах үед талуудын мэдэж байсан шаардлагад хамаарна. Дараах үүрэг хэвээр үлдэнэ: ____________________.",
      law: ["239.1"],
    },
  ],
  missing: {
    title: "Цаашид нэхэх зүйл үлдсэн эсэх нь бичигдээгүй",
    why: "Бичээгүй бол нөгөө тал хожим алданги, хохирол нэхэж болно. Талууд тохиролцож шаардлагаас чөлөөлбөл тэр үүрэг дуусгавар болно гэж хуульд заасан.",
    text: "Энэ тохиролцоонд заасан үүрэг бүрэн биелснээр талууд Үндсэн гэрээнээс үүссэн, гарын үсэг зурах үед мэдэж байсан шаардлагыг бие биеэсээ гаргахгүй.",
    law: ["239.1"],
    words: ["гомдол", "шаардлага", "нэхэмжлэл"],
    when: (c) => ends(c) && !job(c),
  },
};

const PAST: Topic = {
  id: "past",
  label: "Өмнө хуримтлагдсан алданги",
  find: "What happens with penalties, fines or late fees that built up under the earlier contract before this agreement: given up, or still to be paid.",
  fields: [
    { id: "who", kind: "who", label: "Хэний төлөх алданги", ask: "the party that owes these penalties; both if each owes the other" },
    {
      id: "how",
      kind: "choice",
      label: "Яах",
      ask: "what happens with them",
      options: [
        { id: "drop", label: "Нэхэхгүй", ask: "they are given up or reduced to nothing" },
        { id: "keep", label: "Төлнө", ask: "they are still to be paid, in full or in part" },
      ],
    },
  ],
  note: "Алданги, торгуулийн нийт дүн гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй гэж хуульд заасан.",
  law: ["232.4"],
  also: "алданги торгууль өршөөх",
  rules: [
    {
      id: "keep",
      level: "care",
      when: (f) => f.mine() && f.is("how", "keep"),
      title: "Өмнөх алдангийг та төлөхөөр байна",
      explain: "Алданги, торгуулийн нийт дүн гүйцэтгээгүй үүргийн дүнгийн 50 хувиас хэтэрч болохгүй. Илт их бол шүүх багасгаж болно гэж хуульд заасан.",
      advice: "Хэдэн хоног, ямар дүнгээс бодсоныг гаргуулж шалгаарай. Тохирч байгаагийн хувьд багасгах, хүчингүй болгохыг санал болгож болно.",
      text: "Энэ тохиролцоонд гарын үсэг зурахаас өмнө үүссэн алданги, торгуулийг талууд хүчингүй болгож, цаашид шаардахгүй.",
      law: ["232.4", "232.8"],
    },
    {
      id: "drop",
      level: "care",
      when: (f) => f.theirs() && f.is("how", "drop"),
      title: "Та хуримтлагдсан алдангиа нэхэхээ болихоор байна",
      explain: "Нөгөө тал шинэ хуваариа дахин зөрчсөн ч энэ алдангийг буцааж нэхэх боломжгүй болж болзошгүй. Талууд тохиролцож өрийг хүчингүй болговол тэр үүрэг дуусгавар болно гэж хуульд заасан.",
      advice: "Шинэ нөхцөлийг биелүүлсэн үед л алдангиас чөлөөлөхөөр засуулаарай.",
      text: (_, c) => `${c.You.N} энэ тохиролцоонд заасан үүргээ хугацаанд нь бүрэн биелүүлснээр өмнө хуримтлагдсан алданги, торгууль хүчингүй болно.`,
      law: ["239.1"],
    },
  ],
  missing: {
    title: "Өмнө хуримтлагдсан алдангийг яах нь бичигдээгүй",
    why: "Өмнө нь хоцорсон төлбөр, ажил байсан бол алданги нь үлдсэн эсэх тодорхойгүй. Хоцролт байгаагүй бол энэ танд хамаарахгүй.",
    text: "Энэ тохиролцоонд гарын үсэг зурахаас өмнө үүссэн алданги, торгуулийн дүн ____________________ төгрөг байна. Үүнийг талууд ____________________ -аар тохиролцов (хүчингүй болгох, эсхүл 20___ оны ___ сарын ___-ны өдөр төлөх).",
    words: ["алданг", "торгуул", "анз"],
    when: (c) => changes(c) && !job(c),
  },
};

const FEE: Topic = {
  id: "fee",
  label: "Эрт дуусгасны төлбөр",
  find: "Money that a party pays because the contract ends early: compensation, a fine, lost profit, money for training or unused months.",
  fields: [
    { id: "who", kind: "who", label: "Хэн төлөх", ask: "the party that pays it" },
    { id: "sum", kind: "money", label: "Дүн", ask: "the sum in төгрөг" },
  ],
  also: "нөхөн төлбөр торгууль хугацаанаас өмнө",
  rules: [
    {
      id: "mine",
      level: "care",
      when: (f, c) => f.mine() && !f.theirs() && !staff(c),
      title: "Гэрээг дуусгасны төлөө та мөнгө төлөхөөр байна",
      explain: "Үндсэн гэрээнд ийм төлбөр байхгүй бол та энд гарын үсэг зурснаар шинэ өр үүсгэж болзошгүй. Хоёр тал харилцан тохирч дуусгаж байгаа тул төлбөргүй дуусгахаар ч тохирч болно.",
      advice: "Үндсэн гэрээний аль заалтаар, хэрхэн бодсоныг асуугаарай. Үндэслэлгүй бол хасуулахыг санал болгоно.",
      text: "Талууд гэрээг хугацаанаас нь өмнө дуусгасны төлөө бие биедээ нөхөн төлбөр, торгууль төлөхгүй.",
    },
    {
      id: "staff",
      level: "care",
      when: (f, c) => f.mine() && !f.theirs() && staff(c),
      title: "Ажлаас гарсны төлөө та мөнгө төлөхөөр байна",
      explain: "Ажилтан 30 хоногийн өмнө мэдэгдээд ажлаасаа гарах эрхтэй. Ажил олгогчийн зардлаар сурсан ажилтан өөрийн санаачилгаар гарвал ажиллаагүй хугацаанд ногдох сургалтын зардлыг хувь тэнцүүлж төлнө гэж хуульд заасан.",
      advice: "Юуны төлөө, ямар баримтаар нэхэж байгааг асуугаарай. Сургалтын зардал бол сургалтын гэрээ, ажилласан хугацаагаа тулгаж дахин бодуулна. Зөвхөн гарснаас болсон торгууль бол хасуулахыг хүснэ.",
      text: "Ажилтан хөдөлмөр эрхлэлтийн харилцаа дуусгавар болсны төлөө торгууль төлөхгүй. Сургалтын зардал нөхөн төлөх бол зөвхөн ажиллаагүй хугацаанд ногдох хэсгийг баримтаар тооцно.",
      law: ["HT-79.2", "HT-73.4"],
    },
  ],
};

const SECURITY: Topic = {
  id: "security",
  label: "Батлан даагч, барьцаа",
  find: "A guarantor (батлан даагч) or a pledge, mortgage or collateral (барьцаа: a flat, land, vehicle) that secures the earlier contract. One entry for each. A money deposit belongs to the topic deposit.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу",
      ask: "what secures the contract",
      options: [
        { id: "surety", label: "Батлан даагч", ask: "a guarantor" },
        { id: "pledge", label: "Барьцаа хөрөнгө", ask: "a pledged flat, land, vehicle or other property" },
      ],
    },
    {
      id: "settled",
      kind: "choice",
      label: "Шийдсэн эсэх",
      ask: "whether this agreement deals with it",
      options: [
        { id: "yes", label: "Зөвшөөрсөн, өөрчилсөн, чөлөөлсөн", ask: "the guarantor signs or agrees; or the pledge contract is changed or the pledge is released by a named time" },
        { id: "no", label: "Зөвхөн дурдсан", ask: "it is only mentioned or said to stay as it is" },
      ],
    },
  ],
  note: "Батлан даалтын гэрээний дараа хийсэн хэлцлээс үүсэх үр дагаврыг батлан даагч хариуцахгүй гэж хуульд заасан.",
  law: ["458.5"],
  also: "батлан даалт барьцаа чөлөөлөх",
  rules: [
    {
      id: "surety",
      level: "care",
      when: (f) => f.is("what", "surety") && !f.is("settled", "yes"),
      title: "Батлан даагч зөвшөөрсөн эсэх нь бичигдээгүй",
      explain: "Батлан даагч шинээр тохирсон дүн, хугацааны үр дагаврыг хариуцахгүй гэж хуульд заасан. Тиймээс мөнгө авах тал баталгаагаа хэсэгчлэн алдаж, батлан даагчтай маргаан үүсэж болзошгүй.",
      advice: "Батлан даагчийг оролцуулж, хариуцах дээд дүнг бичээд, хамт гарын үсэг зуруулаарай.",
      text: "Батлан даагч ____________________ энэ тохиролцоотой танилцаж, үүргийн гүйцэтгэлийг өөрчлөгдсөн нөхцөлөөр нь батлан даахыг зөвшөөрөв. Батлан даагчийн хариуцлагын дээд хэмжээ ____________________ төгрөг байна.",
      law: ["458.5", "459.1", "459.3"],
    },
    {
      id: "pledge",
      level: "care",
      when: (f, c) => f.is("what", "pledge") && !f.is("settled", "yes") && !ends(c),
      title: "Барьцааны гэрээг хамт өөрчлөх эсэх нь бичигдээгүй",
      explain: "Барьцаагаар хангагдах дүн, хугацаа өөрчлөгдвөл барьцааны гэрээтэйгээ зөрнө. Үл хөдлөх хөрөнгийн барьцааны гэрээнд дүн, хугацааг бичиж, улсын бүртгэлд бүртгүүлнэ, өөрчлөгдвөл бүртгэлд тусгана гэж хуульд заасан.",
      advice: "Дүн, хугацаа өөрчлөгдсөн бол барьцааны гэрээгээ хамт өөрчилж, бүртгэлтэй бол өөрчлөлтийг бүртгүүлээрэй.",
      text: "Барьцаагаар хангагдах шаардлагын хэмжээ, хугацаа өөрчлөгдсөн тул талууд барьцааны гэрээнд тохирох өөрчлөлтийг ____ хоногийн дотор бичгээр хийж, бүртгэлтэй бол бүртгүүлнэ.",
      law: ["156.2", "L13589-15.5"],
    },
    {
      id: "free",
      level: "care",
      when: (f, c) => f.is("what", "pledge") && !f.is("settled", "yes") && ends(c),
      title: "Барьцааг хэзээ чөлөөлөх нь бичигдээгүй",
      explain: "Барьцаагаар хангагдсан өр дуусгавар болмогц барьцааны эрх дуусгавар болж, барьцаалагч зүйлийг нь буцааж өгөх үүрэгтэй гэж хуульд заасан. Бүртгэлээс хасуулаагүй бол өмчөө зарах, дахин барьцаалахад саад болно.",
      advice: "Өр төлөгдсөнөөс хойш хэд хоногийн дотор бичиг баримтыг буцааж, бүртгэлээс хасуулахыг бичүүлээрэй.",
      text: "Барьцаагаар хангагдсан төлбөр бүрэн төлөгдсөнөөс хойш ____ хоногийн дотор барьцаалагч барьцааны зүйл, баримт бичгийг буцааж өгч, барьцааг бүртгэлээс хасуулах хүсэлт гаргана.",
      law: ["160.1.1", "160.3"],
    },
  ],
};

const SWAP: Topic = {
  id: "swap",
  label: "Тал солигдох",
  find: "A new person or company takes the place of a party, takes over its debt or duties, or gets its right to collect the money. One entry.",
  fields: [
    { id: "who", kind: "who", label: "Хэний оронд", ask: "the party that leaves, or whose debt or right passes to the new person" },
    {
      id: "what",
      kind: "choice",
      label: "Юу шилжих",
      ask: "what passes to the new person",
      options: [
        { id: "duty", label: "Өр, үүрэг, эсвэл бүх гэрээ", ask: "the debt, the duties, or the whole contract" },
        { id: "claim", label: "Зөвхөн мөнгө авах эрх", ask: "only the right to receive money" },
      ],
    },
  ],
  note: "Өрийг өөр хүнд шилжүүлэхэд мөнгө авах тал зөвшөөрсөн байна. Мөнгө авах эрхийг төлөх талын зөвшөөрөлгүй шилжүүлж болно, харин хууль, гэрээ хориглосон бол болохгүй.",
  law: ["124.1", "123.2"],
  also: "шинэ хүн шилжүүлэх оронд",
  rules: [
    {
      id: "newcomer",
      level: "care",
      when: (f) => f.theirs() && !f.mine() && !f.is("what", "claim"),
      title: "Нөгөө талын оронд өөр хүн үүргийг нь хүлээхээр байна",
      explain: "Зөвшөөрвөл та цаашид шинэ хүнээс л шаардах болж болзошгүй. Хуучин батлан даагч, барьцаалуулагч үргэлжлүүлэхээс татгалзвал баталгаа ч дуусгавар болно гэж хуульд заасан.",
      advice: "Шинэ хүний төлбөрийн чадварыг шалгаарай. Хуучин тал хамтран хариуцахаар бичүүлбэл найдвартай.",
      text: (_, c) => `Шинэ тал үүргээ биелүүлэх хүртэл ${c.You.N} түүнтэй хамтран хариуцна.`,
      law: ["124.1", "124.3"],
    },
    {
      id: "leaver",
      level: "care",
      when: (f) => f.mine() && !f.theirs() && !f.is("what", "claim"),
      title: "Таны үүрэг өөр хүнд шилжих ч та чөлөөлөгдсөн эсэхийг шалгаарай",
      explain: "Өрийг өөр хүнд шилжүүлэхэд мөнгө авах тал зөвшөөрсөн байна гэж хуульд заасан. Таныг чөлөөлнө гэж бичээгүй бол шинэ хүн төлөхгүй үед таниас нэхэж болзошгүй.",
      advice: "Гурван тал хамт гарын үсэг зураарай. Чөлөөлөгдсөн өдрөө бичүүлнэ.",
      text: (_, c) => `Энэ тохиролцоонд гарын үсэг зурснаар ${c.Me.N} шилжүүлсэн үүргээсээ бүрэн чөлөөлөгдөнө.`,
      law: ["124.1"],
    },
    {
      id: "payTo",
      level: "care",
      when: (f) => f.theirs() && !f.mine() && f.is("what", "claim"),
      title: "Мөнгөө өөр хүнд төлөх болж байна",
      explain: "Шилжүүлсэн тухай мэдэгдэх хүртэл өрөө анхны талдаа төлнө. Мэдэгдсэнээс хойш буруу хүнд төлвөл дахин нэхэгдэж болзошгүй.",
      advice: "Шинэ хүний нэр, данс, хэдний өдрөөс түүнд төлөхийг бичгээр аваарай.",
      text: "Энэ тохиролцоонд гарын үсэг зурсан өдрөөс хойш төлбөрийг ____________________ -ийн ____________________ дансанд төлнө. Өмнө төлсөн төлбөр хүчинтэй.",
      law: ["123.1", "123.2"],
    },
  ],
};

const ALIVE: Topic = {
  id: "alive",
  label: "Дууссаны дараа ч үргэлжлэх үүрэг",
  find: "A duty that goes on after the contract ends: secrecy, warranty for work done, giving information. A ban on working for competitors belongs to the topic compete.",
  fields: [
    { id: "who", kind: "who", label: "Хэн үүрэгтэй", ask: "the party that has the duty" },
    { id: "months", kind: "count", unit: "сар", label: "Хэдэн сар", ask: "how many months it goes on (a year is 12); empty if no time is named" },
  ],
  also: "нууц баталгаа үргэлжлэх",
  rules: [
    {
      id: "noEnd",
      level: "care",
      when: (f) => f.mine() && f.none("months"),
      title: "Гэрээ дууссаны дараа танд үлдэх үүрэг хугацаагүй байна",
      explain: "Хэдий хүртэл, юуг хийх, хийхгүй байхыг бичээгүй бол олон жилийн дараа ч нэхэгдэж болзошгүй.",
      advice: "Үүргийн хугацаа, хамрах зүйлийг нэрлэж бичүүлээрэй.",
      text: "Энэ үүрэг Үндсэн гэрээ дуусгавар болсноос хойш ____ сар үргэлжилж, дараах зүйлд хамаарна: ____________________.",
    },
  ],
};

const JOB: Topic = {
  id: "job",
  label: "Хөдөлмөрийн гэрээ",
  find: "The earlier contract is an employment contract (хөдөлмөрийн гэрээ): the words that name the employer and the employee, or say that the employment is changed or ends by agreement. One entry.",
  fields: [{ id: "who", kind: "who", label: "Ажилтан аль нь", ask: "the party that is the employee" }],
  note: "Хөдөлмөрийн гэрээг талууд харилцан тохиролцож өөрчилнө. Хөдөлмөр эрхлэлтийн харилцаа ч талууд тохирсноор дуусгавар болж болно гэж хуульд заасан.",
  law: ["HT-52.1", "HT-78.1.1"],
  also: "ажилтан ажил олгогч ажлаас чөлөөлөх",
  rules: [
    {
      id: "leave",
      level: "care",
      when: (_, c) => staff(c) && ends(c),
      title: "Та ажлаасаа харилцан тохирч гарахаар байна",
      explain: "Гарахыг хүсэхгүй бол гарын үсэг зурахгүй байж болно. Ажил олгогч өөрөө цуцлах бол хуульд заасан үндэслэл хэрэгтэй. Орон тоо цөөрсөн зэргээр халахад олгодог тэтгэмжийг харилцан тохирч гарахад олгохоор хуульд заагаагүй. Харин өндөр насны тэтгэвэрт гарч байгаа бол олгоно.",
      advice: "Нэмж авах мөнгөө энд бичүүлээрэй. Ажилгүйдлийн тэтгэмж авах эрхтэй эсэхээ нийгмийн даатгалаас асуугаарай: өргөдлийг ажлаас чөлөөлсөн шийдвэр гарснаас хойш 4 долоо хоногийн дотор өгдөг.",
      text: "Ажил олгогч ажилтанд хөдөлмөр эрхлэлтийн харилцаа дуусгавар болсонтой холбогдуулан нэг удаа ____________________ төгрөг нэмж олгоно.",
      law: ["HT-78.1.1", "HT-80.2", "HT-82.1", "HT-82.5", "L16760148705641-14.1.3"],
    },
    {
      id: "worse",
      level: "care",
      when: (_, c) => staff(c) && changes(c),
      title: "Хөдөлмөрийн гэрээгээ өөрчлөхийг зөвшөөрөхгүй байж болно",
      explain: "Хөдөлмөрийн гэрээг талууд харилцан тохиролцож өөрчилнө, харин сул зогсолт зэрэг хуульд заасан үед өөр ажилд түр шилжүүлж болно. Ажилтны эрхийг хуульд зааснаас дордуулсан нөхцөл хүчин төгөлдөр бус гэж хуульд заасан.",
      advice: "Цалин, ажлын цаг, байршил тань яаж өөрчлөгдөхийг тоогоор бичүүлээрэй. Тохирохгүй бол гарын үсэг зурахгүй байж болно.",
      text: "Энэ тохиролцоонд нэрлэснээс бусад нөхцөл, түүний дотор ажлын цаг, амралт, нэмэгдэл өөрчлөгдөхгүй.",
      law: ["HT-52.1", "HT-58.1", "HT-12.3"],
    },
    {
      id: "employerEnd",
      level: "care",
      when: (f, c) => f.theirs() && !f.mine() && ends(c),
      title: "Харилцан тохирсон ч ажилтанд төлөх мөнгө, өгөх бичиг хэвээр",
      explain: "Ажилласан хугацааны цалин, эдлээгүй амралтын цалинг олгож, шийдвэр, бичиг баримтыг нь ажил дууссан өдөр өгөх үүрэгтэй гэж хуульд заасан. Хүч хэрэглэж, эсвэл хэрэглэхээр заналхийлж гарын үсэг зуруулсан бол ажилтан тохиролцоог хүчингүйд тооцуулахаар шаардаж болно.",
      advice: "Тооцоо, шийдвэрээ урьдчилж бэлдээрэй. Ажилтанд уншиж бодох хугацаа өгнө.",
      text: "Ажил олгогч ажилтны ажилласан хугацааны цалин хөлс, эдлээгүй амралтын цалинг 20___ оны ___ сарын ___-ны өдөр олгож, шийдвэр, бусад баримт бичгийг ажлын сүүлийн өдөр хүлээлгэн өгнө.",
      law: ["HT-83.6", "HT-110.3", "HT-128.1", "60.1"],
    },
    {
      id: "employerChange",
      level: "care",
      when: (f, c) => f.theirs() && !f.mine() && changes(c),
      title: "Ажилтны эрхийг хуулиас дордуулсан өөрчлөлт хүчингүй байдаг",
      explain: "Үндсэн цалинг хөдөлмөрийн хөлсний доод хэмжээнээс доогуур тогтоохыг хориглосон. Хөдөлмөрийн гэрээний нэг хувийг ажилтанд өгөх үүрэгтэй гэж хуульд заасан.",
      advice: "Шинэ цалин, цагийг хуулийн хэмжээтэй тулгаарай. Гарын үсэгтэй нэг хувийг ажилтанд өгнө.",
      text: "Ажил олгогч энэ тохиролцооны нэг хувийг ажилтанд өгнө. Ажилтны эрхийг хуульд зааснаас дордуулахгүй.",
      law: ["HT-12.3", "HT-48.1", "HT-107.4"],
    },
  ],
};

const JOB_PAY: Topic = {
  id: "jobPay",
  label: "Сүүлийн цалин, амралтын мөнгө",
  find: "The last wages, unpaid wages, pay for unused leave, or a bonus or benefit that an employee gets when the employment ends. One entry.",
  fields: [
    {
      id: "pay",
      kind: "choice",
      label: "Юу олгох",
      ask: "what the clause says",
      options: [
        { id: "full", label: "Цалин, амралтын мөнгийг олгоно", ask: "wages and pay for unused leave are both paid, or it says that no unused leave is left" },
        { id: "part", label: "Зөвхөн цалин, эсвэл нэг хэсэг нь", ask: "only the wages or only a part is named; pay for unused leave is not mentioned" },
        { id: "none", label: "Олгохгүй", ask: "wages for work done or pay for leave that is still unused are refused or given up; not for the statement that no unused leave is left" },
      ],
    },
  ],
  note: "Ажил нь дуусгавар болж байгаа ажилтанд ажилласан хугацаанд ногдох амралтын цалинг олгоно гэж хуульд заасан.",
  law: ["HT-110.3"],
  also: "цалин амралт тэтгэмж урамшуулал",
  rules: [
    {
      id: "none",
      level: "limit",
      when: (f) => f.is("pay", "none"),
      title: "Ажил дууссан ч цалин, амралтын мөнгийг олгох үүрэг хэвээр",
      explain: "Хөдөлмөр эрхлэлтийн харилцаа дуусгавар болсон нь ажилласан хугацааны цалин, олговроос чөлөөлөх үндэслэл болохгүй. Эдлээгүй амралтын тооцоог хийж, цалинг олгоно гэж хуульд заасан.",
      advice: "Энэ заалтыг хасуулж, дүн, өдрийг бичүүлээрэй.",
      text: "Ажил олгогч ажилтны ажилласан хугацааны цалин хөлс ____________________ төгрөг, эдлээгүй амралтын цалин ____________________ төгрөгийг 20___ оны ___ сарын ___-ны өдөр олгоно.",
      law: ["HT-128.1", "HT-110.3", "HT-12.3"],
    },
    {
      id: "leave",
      level: "care",
      when: (f) => f.is("pay", "part"),
      title: "Эдлээгүй амралтын мөнгийг дурдаагүй",
      explain: "Ажил нь дуусгавар болж байгаа ажилтанд ажилласан хугацаанд ногдох ээлжийн амралтын тооцоо хийж, цалинг олгоно гэж хуульд заасан.",
      advice: "Хэдэн хоногийн амралт эдлээгүйг тооцож, дүнг нь бичүүлээрэй.",
      text: "Ажил олгогч ажилтны эдлээгүй ээлжийн амралтын ____ хоногийн цалинг сүүлийн цалингийн хамт олгоно.",
      law: ["HT-110.3"],
    },
  ],
  missing: {
    title: "Сүүлийн цалин, амралтын мөнгийг бичээгүй",
    why: "Ажилласан хугацааны цалин, эдлээгүй амралтын цалинг олгох үүрэг харилцан тохирч гарахад ч хэвээр гэж хуульд заасан. Дүн, өдрийг нь бичвэл маргаангүй.",
    text: "Ажил олгогч ажилтны ажилласан хугацааны цалин хөлс, эдлээгүй амралтын цалин нийт ____________________ төгрөгийг 20___ оны ___ сарын ___-ны өдөр олгоно.",
    law: ["HT-110.3", "HT-128.1"],
    words: ["цалин", "амралт", "олговор"],
    when: (c) => ends(c) && job(c),
  },
};

const COMPETE: Topic = {
  id: "compete",
  label: "Өрсөлдөгчид ажиллахгүй байх",
  find: "After an employment ends, the employee may not work for a competitor or run a competing business.",
  fields: [
    { id: "months", kind: "count", unit: "сар", label: "Хэдэн сар", ask: "how many months the ban lasts (a year is 12)" },
    {
      id: "pay",
      kind: "choice",
      label: "Олговор",
      ask: "whether the employer pays the employee for this time",
      options: [
        { id: "yes", label: "Сар бүр олгоно", ask: "the employer pays compensation for the time of the ban" },
        { id: "no", label: "Олгохгүй", ask: "it says that nothing is paid" },
      ],
    },
  ],
  note: "Ийм үүргийг зөвхөн удирдлагын зэрэг онцгой нөхцөлтэй хөдөлмөрийн гэрээтэй ажилтантай тохирно гэж хуульд заасан.",
  law: ["HT-72.1"],
  also: "өрсөлдөх өрсөлдөгч",
  rules: [
    {
      id: "only",
      level: "care",
      when: () => true,
      title: "Өрсөлдөхгүй байх үүргийг ажилтан бүртэй тохирдоггүй",
      explain:
        "Ийм үүргийг удирдлагын түвшний ажил хийдэг, эсвэл өмчлөгчийн эрхийн хэсгийг хэрэгжүүлдэг ажилтны онцгой нөхцөлтэй гэрээнд л тохирохоор хуульд заасан. Насанд хүрээгүй, туршилтаар, дагалднаар ажиллаж байгаа ажилтанд хүлээлгэхийг хориглосон. Гадаадад ажиллахад ч хамаарахгүй.",
      advice: "Үндсэн гэрээ онцгой нөхцөлтэй эсэхийг хараарай. Тийм биш бол энэ заалтыг бүхэлд нь хасахаар тохироорой.",
      text: "Ажилтан хөдөлмөр эрхлэлтийн харилцаа дуусгавар болсны дараа хаана ажиллахаа чөлөөтэй сонгоно.",
      law: ["HT-65.1", "HT-72.1", "HT-72.5", "HT-72.6"],
    },
    {
      id: "year",
      level: "limit",
      when: (f) => (f.num("months") ?? 0) > 12,
      title: "Өрсөлдөхгүй байх хугацаа нэг жилээс урт байна",
      explain: "Ажил дууссанаас хойш өрсөлдөхгүй байх үүрэг нэг жилээс илүүгүй байна гэж хуульд заасан.",
      advice: "Хугацааг 12 сар, эсвэл түүнээс бага болгуулаарай.",
      text: "Өрсөлдөхгүй байх үүрэг хөдөлмөр эрхлэлтийн харилцаа дуусгавар болсноос хойш ____ сар (12 сараас илүүгүй) үйлчилнэ.",
      law: ["HT-72.3"],
    },
    {
      id: "pay",
      level: "limit",
      when: (f) => f.is("pay", "no"),
      title: "Өрсөлдөхгүй байх хугацаанд олговор олгохгүй гэж бичжээ",
      explain: "Энэ хугацаанд ажил олгогч ажилтанд сүүлийн сарын цалингийнх нь 50-аас доошгүй хувийг сар бүр олгоно гэж хуульд заасан.",
      advice: "Олговрын дүн, өдрийг бичих, эсвэл энэ үүргийг бүхэлд нь хасахаар тохироорой.",
      text: "Өрсөлдөхгүй байх хугацаанд ажил олгогч ажилтанд сүүлийн сарын цалин хөлсний ____ хувийг (50-аас доошгүй) сар бүр олгоно.",
      law: ["HT-72.4"],
    },
    {
      id: "silent",
      level: "care",
      when: (f) => f.none("pay"),
      title: "Өрсөлдөхгүй байх хугацааны олговрыг дурдаагүй",
      explain: "Энэ хугацаанд ажил олгогч ажилтанд сүүлийн сарын цалингийнх нь 50-аас доошгүй хувийг сар бүр олгоно гэж хуульд заасан. Нөхөн төлбөр, нутаг дэвсгэр, хориглох ажлын төрлийг мөн бичсэн байна.",
      advice: "Олговрын дүн, хориглох ажил, нутаг дэвсгэрийг нэрлэж бичүүлээрэй.",
      text: "Өрсөлдөхгүй байх хугацаанд ажил олгогч ажилтанд сүүлийн сарын цалин хөлсний ____ хувийг (50-аас доошгүй) сар бүр олгоно. Хориглох ажил: ____________________. Нутаг дэвсгэр: ____________________.",
      law: ["HT-72.2", "HT-72.4"],
    },
  ],
};

/** Ажилтны торгууль: Иргэний хуулийн анз (232) биш, Хөдөлмөрийн хуулийн сахилгын шийтгэлийн жагсаалт үйлчилнэ */
const STAFF_FINE: Rule = {
  id: "staff",
  level: "care",
  when: (f, c) => onStaff(f, c),
  title: "Ажилтнаас торгууль, алданги авахаар бичжээ",
  explain:
    "Хуульд заасан сахилгын шийтгэлд мөнгөн торгууль байхгүй: сануулах, үндсэн цалинг 3 хүртэл сар 20 хүртэл хувиар бууруулах, албан тушаал бууруулах, хөдөлмөр эрхлэлтийн харилцааг цуцлах. Ажилтны эрхийг хуульд зааснаас дордуулсан нөхцөл хүчин төгөлдөр бус гэж хуульд заасан.",
  advice: "Торгуулийг хасахаар тохироорой. Ажилтан хохирол учруулсан бол түүнийг тусад нь, баримтаар тооцно.",
  text: "Ажилтан үүргээ зөрчвөл зөвхөн Хөдөлмөрийн тухай хуульд заасан сахилгын шийтгэл хэрэглэнэ. Мөнгөн торгууль, алданги авахгүй.",
  law: ["HT-123.2", "HT-12.3"],
};

/** Ажлын гэрээг цуцлах эрх: ажил олгогчид үндэслэл хэрэгтэй (80, 65.4), ажилтан 30 хоногийн өмнө мэдэгдээд гарна (79) */
const JOB_END: Rule[] = [
  {
    id: "staff",
    level: "limit",
    when: (f, c) => onBoss(f, c) && f.is("ground", "free"),
    title: "Ажил олгогч ажилтныг шалтгаангүйгээр чөлөөлж болохоор бичжээ",
    explain: "Ажил олгогч хөдөлмөр эрхлэлтийн харилцааг зөвхөн хуульд заасан үндэслэлээр цуцална. Ажлын байр нь хэвээр байгаа ажилтныг өөр үндэслэлээр чөлөөлөхийг хориглосон. Урьдчилж мэдэгдсэн нь дангаараа үндэслэл болохгүй.",
    advice: "Шалтгаангүй цуцлах заалтыг хасаж, үндэслэлийг хуульд зааснаар бичүүлээрэй.",
    text: "Ажил олгогч хөдөлмөр эрхлэлтийн харилцааг зөвхөн Хөдөлмөрийн тухай хуульд заасан үндэслэл, журмаар цуцална.",
    law: ["HT-80.1", "HT-80.2", "HT-65.4"],
  },
  {
    id: "leave",
    level: "limit",
    when: (f, c) => onStaff(f, c) && f.is("ground", "free") && (f.num("notice") ?? 0) > 30,
    title: "Ажилтан гарахдаа 30 хоногоос урт хугацааны өмнө мэдэгдэхээр байна",
    explain: "Ажилтан бичгээр, эсвэл цахимаар мэдэгдсэнээс хойш 30 хоног өнгөрмөгц ажлын байраа орхих эрхтэй гэж хуульд заасан. Ажилтны эрхийг үүнээс дордуулсан нөхцөл хүчин төгөлдөр бус.",
    advice: "Хугацааг 30 хоног, эсвэл түүнээс бага болгоорой.",
    text: "Ажилтан хөдөлмөр эрхлэлтийн харилцааг цуцлах бол ажил олгогчид 30 хоногийн өмнө бичгээр мэдэгдэнэ. Талууд үүнээс эрт дуусгахаар тохиролцож болно.",
    law: ["HT-79.2", "HT-79.3", "HT-12.3"],
  },
];

/** Иргэний хуулийн ерөнхий дүрэм хөдөлмөрийн гэрээнд таарахгүй */
const civil = (rules: readonly Rule[]): Rule[] => rules.map((r) => ({ ...r, when: (f: Facts, c: CheckCtx) => !job(c) && r.when(f, c) }));

export const CHANGE: CheckDef = {
  key: "change",
  what: "An agreement between the parties of an existing contract that changes, extends or adds to that contract (гэрээнд өөрчлөлт оруулах тохиролцоо), or ends it by mutual consent (гэрээ дуусгавар болгох тохиролцоо). It may concern any contract: rent, loan, work, sale, employment.",
  topics: [
    WHICH,
    TERMS,
    FROM,
    KEEP,
    FORM,
    OWE,
    DEPOSIT,
    GIVE_BACK,
    RELEASE,
    PAST,
    FEE,
    SECURITY,
    SWAP,
    ALIVE,
    JOB,
    JOB_PAY,
    COMPETE,
    // «Хариуцлага зөвхөн танд» нь гэрээ дуусаад зөвхөн нэг тал төлөх үлдсэн үед утгагүй; өөрчлөх үед Үндсэн гэрээний алданги хэвээр тул «дутуу» гэхгүй
    {
      ...PENALTY,
      find: `${PENALTY.find} Penalties that had already built up before this agreement belong to the topic past.`,
      rules: [...civil(PENALTY.rules!), STAFF_FINE],
      whole: PENALTY.whole!.map((w) => ({ ...w, when: (all: Facts[], c: CheckCtx) => (job(c) || (ends(c) && !owedMe(c)) ? [] : w.when(all, c)) })),
      missing: { ...PENALTY.missing!, when: (c) => ends(c) && !job(c) && owedMe(c) },
    },
    {
      ...END,
      note: `${END.note} Хөдөлмөрийн гэрээг ажил олгогч зөвхөн хуульд заасан үндэслэлээр цуцална.`,
      law: [...END.law!, "HT-80.1", "HT-80.2"],
      rules: [...civil(END.rules!), ...JOB_END],
      whole: END.whole!.map((w) => ({ ...w, when: (all: Facts[], c: CheckCtx) => (job(c) ? [] : w.when(all, c)) })),
      missing: undefined,
      find: "Who may end the contract in the future (цуцлах, татгалзах), for what reason and with how much notice. The ending that this agreement itself makes belongs to the topic which. Make one entry for each party and each reason.",
    },
  ],
  without: ["refund", "locked", "liability"],
  before: [
    { text: "Хуучин гэрээ, өмнөх бүх өөрчлөлтийг дэргэдээ тавьж, заалтын дугаар, дүн, өдрийг нэг бүрчлэн тулгаарай." },
    { text: "Хуулиар бичгээр байгуулах гэрээний өөрчлөлтийг амаар бүү хийгээрэй. Бичгийн шаардлагыг хангаагүй хэлцэл хүчин төгөлдөр бус гэж хуульд заасан.", law: ["42.10"] },
    { text: "Дансны дугаар өөрчлөгдсөн бол өмнө нь мэддэг утсаар нь ярьж баталгаажуулаарай. Чат, мэйлээр ирсэн шинэ данс руу шалгахгүй мөнгө бүү шилжүүлээрэй." },
    { text: "Гэр бүлийн дундын байр, газрын гэрээг өөрчлөх бол гэр бүлийн насанд хүрсэн гишүүний нотариатаар гэрчлүүлсэн зөвшөөрөл хэрэгтэй эсэхийг нотариатаас асуугаарай.", law: ["128.2", "128.3"] },
    { text: "Нөгөө талын өмнөөс өөр хүн гарын үсэг зурж байвал гэрээ өөрчлөх, дуусгах эрх итгэмжлэлд нь бичигдсэн эсэхийг хараарай.", law: ["62.3"] },
    { text: "Хүч хэрэглэж, эсвэл хэрэглэхээр заналхийлж гарын үсэг зуруулсан бол хэлцлийг хүчингүйд тооцуулахаар шаардаж болно. Шаардлагаа гарын үсэг зурснаас хойш нэг жилийн дотор нөгөө талдаа гаргана.", law: ["60.1", "60.3"] },
  ],
};
