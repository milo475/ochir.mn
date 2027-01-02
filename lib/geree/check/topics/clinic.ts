import { mnt, percent } from "@/lib/bichuuleh/text";
import { DATA, END, LIABILITY, PRICE, STANDARD, TERM } from "@/lib/geree/check/topics/general";
import { HELD, image, reader } from "@/lib/geree/check/topics/shared-c-learn";
import type { CheckCtx, CheckDef, Topic } from "@/lib/geree/check/types";

/**
 * Эмнэлэг, шүд, гоо сайхны мэс засал, салоны гэрээ, зөвшөөрлийн маягт. `a` — үйлчлүүлэгч, `b` — эмнэлэг, салон.
 * Иргэний хуульд хөлсөөр ажиллах гэрээ (359–367), хохирол нь гэм хорын бүлгээр (497, 505). Эмнэлгийн хуулиуд (зөвшөөрөл, бичгийн
 * зөвшөөрөл) үс, хумс, массажид үйлчлэхгүй тул `kind`-аар ялгаж, эсвэл өгүүлбэрт нэрлэж хэлнэ. Гоо сайхны газарт арьс цоолох мэс
 * ажилбарыг Эрүүл ахуйн хууль хориглосон; тариа, шивээс түүнд орох эсэх нь тодорхой биш тул «care».
 * Хууль чимээгүй зүйл: багцын хугацаа, цагтаа ирээгүйн торгууль, сэтгэгдэл бичихгүй гэсэн амлалт. Тэнд «care».
 */
const kind = (c: CheckCtx, ...kinds: string[]) => c.found("service").some((f) => f.is("kind", ...kinds));
const medical = (c: CheckCtx) => kind(c, "care", "surgery");
/** Мөнгөний заалттай гэрээ. Зөвхөн зөвшөөрлийн хуудас бол цуцлах, буцаах заалт «алга» гэж гайхуулахгүй */
const paid = (c: CheckCtx) => c.found("price").length > 0 || c.found("extras").length > 0;

/** 219.4 */
const INTENT = "Санаатай зөрчсөний хариуцлагаас урьдчилж чөлөөлөхөөр тохиролцож болохгүй гэж хуульд заасан.";
/** 497.1, 497.2 */
const FAULT = "Хүний эрүүл мэндэд хууль бусаар, санаатай, эсвэл болгоомжгүй гэм хор учруулсан тал түүнийгээ арилгана, буруугүй гэдгээ нотолбол хуульд зааснаас бусад үед чөлөөлөгдөнө.";
/** 505.1 */
const COST = "Эрүүл мэндэд гэм хор учруулсан тал дутуу авсан цалин, асаргаа, сувилгаа зэрэг зайлшгүй гарсан зардлыг төлнө гэж хуульд заасан.";
/** L49-43.1.4 */
const REFUSE = "Халдварт өвчнөөс бусад үед эмчилгээ, оношилгоо, шинжилгээнээс татгалзах эрхтэй гэж хуульд заасан.";
/** L49-36.2. Хойшлуулж болохгүй үеийн тухай 36.3 нь эх бичвэрт 36.2-ын мөрөнд залгаатай тул тусад нь эшлэхгүй */
const WRITTEN = "Мэс засал, нарийн төвөгтэй оношилгоо хийхэд тухайн хүнээс, 18 нас хүрээгүй бол хууль ёсны төлөөлөгчөөс нь бичгээр зөвшөөрөл авна, харин хойшлуулбал амь насанд нь аюултай үед эмч шууд шийдэж болно гэж хуульд заасан.";
/** L11929-14.1, L49-25.1 */
const PERMIT = "Эмнэлгийн тусламжийг тусгай зөвшөөрөлтэй байгууллага, мэргэжлийн зөвшөөрөлтэй мэргэжилтэн үзүүлнэ гэж хуульд заасан.";
/** L11635-20.1.5 */
const SALON = "Гоёлын гоо заслын газарт арьс, салстыг цоолж гэмтээх мэс ажилбар хийхийг хуулиар хориглосон.";
/** L17140713569541-15.1, -33.1, -33.9.1 */
const LISTED = "Эм, мөн өндөр, дунд эрсдэлтэй эмнэлгийн хэрэгсэл хуульд зааснаас бусад үед бүртгэлтэй байна гэж хуульд заасан.";

const back = (c: CheckCtx) => `${c.A.N} үйлчилгээг хэдийд ч зогсоож болно. Энэ тохиолдолд ${c.B.n} хийсэн үйлчилгээнийхээ хөлсийг суутгаж, урьдчилж авсан мөнгөний үлдсэн хэсгийг 10 хоногийн дотор буцаан төлнө.`;
const answers = (c: CheckCtx) => `${c.B.N} үйлчилгээг аюулгүй үзүүлнэ. ${c.B.G}, эсхүл түүний эмч, ажилтны буруугаас ${c.A.G} эрүүл мэнд, эд хөрөнгөд учирсан хохирлыг ${c.B.n} нөхөн төлнө.`;
const mends = (c: CheckCtx) =>
  !reader(c)
    ? `${c.B.G} буруугаас, эсхүл хэрэглэсэн материалын чанараас гарсан хүндрэл, доголдлыг ${c.B.n} ____ сарын дотор үнэгүй засна. Энэ нь ${c.B.G} буруугаас учирсан хохирлыг төлөх үүргийг хязгаарлахгүй.`
    : `${c.B.G} буруугаас, эсхүл хэрэглэсэн материалын чанараас хүндрэл, доголдол гарсан бол ${c.B.n} түүнийг үнэгүй эмчилж, засах бөгөөд ${c.A.G} өөр газар эмчлүүлсэн баримттай зардлыг нөхөн төлнө.`;

const SERVICE: Topic = {
  id: "service",
  label: "Юу хийх",
  find: "What is done to the person: examination, treatment, operation, dental work, injection, laser, hair, nails, massage; the part of the body, the number of sessions, the place. One entry for the whole description. A package or card with a number of sessions belongs also to pack, who does it to doctor, medicines and implants to material.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Ямар үйлчилгээ",
      ask: "what kind of service it is; if there are several, the first of these that applies: surgery, inject, care, salon",
      options: [
        { id: "surgery", label: "Мэс засал, гоо сайхны хагалгаа, шүд суулгах", ask: "an operation, also a cosmetic one, pulling a tooth or a dental implant" },
        { id: "inject", label: "Арьс цоолох гоо сайхны ажилбар", ask: "a beauty procedure that pierces the skin: botox, filler, mesotherapy, threads, permanent make-up, tattoo, piercing" },
        { id: "care", label: "Үзлэг, эмчилгээ, шүдний эмчилгээ", ask: "other medical care: examination, tests, treatment, dental treatment, rehabilitation" },
        { id: "salon", label: "Арьс цоолохгүй гоо сайхны үйлчилгээ", ask: "beauty or wellness service that does not pierce the skin: hair, nails, make-up, facial, laser, massage, spa" },
      ],
    },
    {
      id: "place",
      kind: "choice",
      label: "Хаана",
      ask: "what kind of place the provider is; empty if the contract does not show it",
      options: [
        { id: "clinic", label: "Эмнэлэг, клиник", ask: "a hospital, clinic, dental clinic or cosmetic clinic (гоо сайхны эмнэлэг), or the contract speaks of its doctors or its medical permit" },
        { id: "salon", label: "Гоо сайхны салон, спа, студи", ask: "a beauty salon, spa, studio or a beautician, with no sign that it is a clinic" },
      ],
    },
    {
      id: "detail",
      kind: "choice",
      label: "Хэр тодорхой",
      ask: "how the service is described",
      options: [
        { id: "named", label: "Ажилбар, удаа нь нэрлэгдсэн", ask: "the procedure is named, with the part of the body, the number of sessions or a plan in an annex" },
        { id: "loose", label: "Зөвхөн ерөнхий үгээр", ask: "only general words such as treatment, service or beauty care" },
      ],
    },
  ],
  note: "Хувийн хэрэгцээндээ үйлчлүүлж байгаа хүнд үзүүлэх үйлчилгээ нь амь нас, эрүүл мэндэд нь гэм хор учруулахгүй, заавал мөрдөх стандартын шаардлагыг хангасан байна гэж хуульд заасан.",
  law: ["HEHT-12.1"],
  also: "эмчилгээ мэс засал хагалгаа шүд үс лазер тариа ажилбар",
  rules: [
    {
      id: "knife",
      level: "limit",
      when: (f) => f.is("place", "salon") && f.is("kind", "surgery"),
      title: "Гоо сайхны газарт мэс засал хийхээр байна",
      explain: `${SALON} ${PERMIT} Энэ хоригийг зөрчвөл учруулсан хохирлыг төлүүлж, торгоно.`,
      advice: (_, c) => (reader(c) ? "Мэс заслыг тусгай зөвшөөрөлтэй эмнэлэгт, зөвшөөрөлтэй эмчээр хийлгээрэй." : "Мэс заслыг гэрээнээс хасаж, тусгай зөвшөөрөлтэй эмнэлэгт хийлгүүлэхээр шийдээрэй."),
      text: (_, c) => `${c.B.N} арьс, салстыг цоолж гэмтээх мэс ажилбар хийхгүй.`,
      law: ["L11635-20.1.5", "L12695-6.17#9", "L11929-14.1", "L49-25.1"],
    },
    {
      id: "needle",
      level: "care",
      when: (f) => f.is("place", "salon") && f.is("kind", "inject"),
      title: "Гоо сайхны газарт арьс цоолох ажилбар хийхээр байна",
      explain: `${SALON} Тариа, дүүргэгч, утас, шивээс энэ хоригт хамаарч болзошгүй. Халдвар авах, сорвижих эрсдэл ч бий.`,
      advice: (_, c) =>
        reader(c)
          ? "Ийм ажилбарыг тусгай зөвшөөрөлтэй эмнэлэгт, зөвшөөрөлтэй эмчээр хийлгэх нь дээр. Тэдний зөвшөөрлийг гартаа авч үзээрэй."
          : "Ийм ажилбар хийж болох эсэхээ эрүүл мэндийн газраас бичгээр лавлаад шийдээрэй.",
      text: (_, c) => `Арьс цоолох ажилбарыг ${c.B.n} зөвхөн тусгай зөвшөөрөлтэй эмнэлэгт, мэргэжлийн зөвшөөрөлтэй эмчээр хийлгэнэ. Эмнэлгийн нэр, эмчийн нэр, зөвшөөрлийн дугаар: ____________________.`,
      law: ["L11635-20.1.5"],
    },
    {
      id: "loose",
      level: "care",
      when: (f, c) => reader(c) && f.is("detail", "loose"),
      title: "Яг юу, хэдэн удаа хийх нь тодорхой бичигдээгүй",
      explain: "Дутуу хийсэн, өөр юм хийсэн гэж гомдоллоход гэрээнд баримтлах зүйл байхгүй болно.",
      advice: "Ажилбарын нэр, биеийн аль хэсэгт, хэдэн удаа хийхийг бичүүлээрэй. Эмчилгээний төлөвлөгөөг хавсаргуулаарай.",
      text: (_, c) => `${c.B.N} дараах үйлчилгээг үзүүлнэ: ____________________ (ажилбарын нэр, биеийн хэсэг), нийт ____ удаа. Төлөвлөгөөг хавсралтад заасан бөгөөд хавсралт нь энэ гэрээний салшгүй хэсэг болно.`,
    },
  ],
  missing: {
    title: "Ямар үйлчилгээ, хэдэн удаа хийх нь бичигдээгүй",
    why: "Юу хийхээр тохирсноо бичээгүй бол дутуу, буруу хийснийг нотлох хэцүү.",
    text: (c) => `${c.B.N} дараах үйлчилгээг үзүүлнэ: ____________________ (ажилбарын нэр, биеийн хэсэг), нийт ____ удаа.`,
    words: ["эмчилгээ", "засал", "ажилбар", "үйлчилгээ"],
  },
};

const CONSENT: Topic = {
  id: "consent",
  label: "Хийлгэхийг зөвшөөрөх, эрсдэл",
  find: "Consent of the person to the treatment or procedure, and statements that the person was told about risks, side effects and other methods (зөвшөөрч байна, танилцсан, ойлгосон). One entry for each separate consent. Permission for photos belongs to image, for personal information to data; a promise to make no claim belongs to waive.",
  fields: [
    {
      id: "scope",
      kind: "choice",
      label: "Юуг зөвшөөрөх",
      ask: "what the person agrees to; empty if the clause only speaks of the risks",
      options: [
        { id: "this", label: "Зөвхөн нэрлэсэн ажилбар", ask: "only the named procedure" },
        { id: "any", label: "Эмч шаардлагатай гэж үзсэн бүхэн", ask: "also other or further procedures, a change of the method or extra treatment that the provider finds necessary, without asking again; not if this is allowed only when waiting would endanger life" },
      ],
    },
    {
      id: "risk",
      kind: "choice",
      label: "Эрсдэл",
      ask: "how the clause or its annex speaks of the risks",
      options: [
        { id: "listed", label: "Эрсдэлийг нэрлэж бичсэн", ask: "the risks or side effects are named" },
        { id: "bare", label: "Танилцуулсан гэж л бичсэн", ask: "it only says that the person was told of the risks or accepts all risks, and names none" },
      ],
    },
  ],
  note: `${WRITTEN} ${REFUSE}`,
  law: ["L49-36.2", "L49-43.1.4"],
  also: "зөвшөөрөл эрсдэл хүндрэл гаж нөлөө танилцсан татгалзах",
  rules: [
    {
      id: "any",
      level: "care",
      when: (f) => f.is("scope", "any"),
      title: "Гэрээнд нэрлээгүй ажилбарыг ч урьдчилж зөвшөөрүүлж байна",
      explain: `${WRITTEN} ${REFUSE}`,
      advice: (_, c) =>
        reader(c)
          ? "Зөвхөн нэрлэсэн ажилбарыг зөвшөөрч, өөр зүйл хийх бол танаас дахин асуухаар засуулаарай."
          : "Нэрлээгүй ажилбар хийх бол үйлчлүүлэгчээс тусад нь бичгээр зөвшөөрөл аваарай.",
      text: (_, c) => `Энэ гэрээнд нэрлэснээс өөр ажилбар хийх бол ${c.B.n} ${c.A.abl} тухай бүр бичгээр зөвшөөрөл авна. Хойшлуулбал амь насанд аюул учруулж болзошгүй үед эмч шууд шийдвэрлэж болно.`,
      law: ["L49-36.2", "L49-43.1.4"],
    },
    {
      id: "bare",
      level: "care",
      when: (f, c) => f.is("risk", "bare") && !c.found("consent").some((x) => x.is("risk", "listed")),
      title: "Эрсдэлийг танилцуулсан гэсэн ч ямар эрсдэл болохыг бичээгүй",
      explain: (_, c) =>
        reader(c)
          ? "Гарын үсэг зурснаар та бүх эрсдэлийг мэдээд зөвшөөрсөн мэт болно. Танд юу хэлснийг дараа нь нотлох хэцүү. Өөрийн эрүүл мэндийн тухай мэдээллийг эмч, эмнэлгээс авах эрхтэй гэж хуульд заасан."
          : "Маргаан гарвал та ямар эрсдэлийг хэлснээ нотлох хэрэг гарч болзошгүй. Үйлчлүүлэгч өөрийн эрүүл мэндийн тухай мэдээллийг эмч, эмнэлгээс авах эрхтэй гэж хуульд заасан.",
      advice: (_, c) =>
        reader(c)
          ? "Ямар хүндрэл гардаг, хэр элбэг, өөр ямар арга байдаг, хийлгэхгүй бол яахыг асуугаад, хариуг нь бичүүлээрэй."
          : "Гарч болзошгүй хүндрэл, өөр аргыг нэрлэж бичээд, нэг хувийг нь үйлчлүүлэгчид өгөөрэй.",
      text: (_, c) => `${c.B.N} ${c.A.d} дараах зүйлийг тайлбарласан. Гарч болзошгүй эрсдэл, хүндрэл: ____________________. Өөр боломжит арга: ____________________. Хийлгэхгүй бол гарах үр дагавар: ____________________.`,
      law: ["L49-43.1.3"],
    },
  ],
  missing: {
    title: "Мэс заслын эрсдэл, бичгийн зөвшөөрөл энд алга",
    why: (c) =>
      reader(c)
        ? `${WRITTEN} Зөвшөөрөл тусдаа маягт дээр байж болно. Эрсдэл, өөр аргыг нь бичсэн эсэхийг уншаад гарын үсэг зураарай.`
        : `${WRITTEN} Зөвшөөрөлгүй мэс засал хийвэл учруулсан хохирлыг төлүүлж, торгохоор байдаг.`,
    text: (c) => `${c.A.N} дараах мэс ажилбарыг хийлгэхийг зөвшөөрч байна: ____________________. ${c.B.N} дараах эрсдэл, хүндрэл гарч болзошгүйг тайлбарласан: ____________________. Өөр боломжит арга: ____________________.`,
    law: ["L49-36.2", "L12695-6.7#5"],
    words: ["зөвшөөр", "эрсдэл", "хүндрэл"],
    when: (c) => kind(c, "surgery"),
  },
};

const LICENCE: Topic = {
  id: "licence",
  label: "Эмнэлгийн зөвшөөрөл",
  find: "The permit (тусгай зөвшөөрөл, лиценз) or accreditation of the clinic, or the professional permit of the doctor: its number or date, or a statement that it is missing, expired or applied for. The company name and its state registration number belong to parties. One entry.",
  fields: [
    {
      id: "state",
      kind: "choice",
      label: "Байдал",
      ask: "what the clause says about the permit",
      options: [
        { id: "has", label: "Зөвшөөрөлтэй", ask: "there is a permit, with or without a number" },
        { id: "none", label: "Байхгүй, хүлээгдэж байгаа", ask: "there is no permit, it has expired, or it has only been applied for" },
      ],
    },
  ],
  note: PERMIT,
  law: ["L11929-14.1", "L49-25.1"],
  also: "зөвшөөрөл лиценз эмчийн эрх диплом",
  rules: [
    {
      id: "none",
      level: "care",
      when: (f, c) => medical(c) && f.is("state", "none"),
      title: "Эмнэлгийн зөвшөөрөл нь байхгүй, эсвэл хүлээгдэж байгаа гэжээ",
      explain: `${PERMIT} Эмчлэх, сувилах, сэргээн засах ажлыг зөвшөөрөлгүй явуулбал учруулсан хохирлыг төлүүлж, торгоно.`,
      advice: (_, c) => (reader(c) ? "Зөвшөөрлийг нь гартаа авч үзэх хүртлээ мөнгө төлөхгүй, эмчилгээ хийлгэхгүй байх нь дээр." : "Зөвшөөрлөө авсны дараа үйлчлүүлэгч, төлбөр аваарай."),
      law: ["L11929-14.1", "L49-25.1", "L12695-6.7#1"],
    },
  ],
  missing: {
    title: "Эмнэлэг, эмчийн зөвшөөрөл бичигдээгүй",
    why: (c) => (reader(c) ? `${PERMIT} Эхлэхээс өмнө хоёр зөвшөөрлийг нь үзүүлэхийг хүсээрэй.` : `${PERMIT} Дугаараа бичвэл нөгөө тал эргэлзэхгүй.`),
    text: (c) => `${c.B.N} нь ____________________ дугаартай тусгай зөвшөөрөлтэй. Үйлчилгээг үзүүлэх эмч ____________________ нь ____________________ дугаартай мэргэжлийн үйл ажиллагаа эрхлэх зөвшөөрөлтэй.`,
    law: ["L11929-14.1", "L49-25.1"],
    words: ["зөвшөөрөлтэй", "зөвшөөрлийн", "лиценз"],
    when: medical,
  },
};

const DOCTOR: Topic = {
  id: "doctor",
  label: "Хэн хийх",
  find: "Who does the treatment or procedure: the doctor, dentist, nurse or beautician by name, or that the provider decides or may replace the person. One entry.",
  fields: [
    {
      id: "who",
      kind: "choice",
      label: "Хэн",
      ask: "who does it",
      options: [
        { id: "named", label: "Нэрээр нь бичсэн", ask: "a person is named, and nothing says that another may do it" },
        { id: "any", label: "Үйлчилгээ үзүүлэгч сонгоно, сольж болно", ask: "no name, the provider decides, or another person may take over without asking" },
      ],
    },
  ],
  note: "Эмнэлгийн тусламжийг мэргэжлийн зөвшөөрөлтэй мэргэжилтэн, зөвхөн зөвшөөрөл олгосон төрлөөр үзүүлнэ гэж хуульд заасан.",
  law: ["L49-25.1"],
  also: "эмч мастер үсчин хэн хийх солих",
  rules: [
    {
      id: "any",
      level: "care",
      when: (f, c) => reader(c) && f.is("who", "any"),
      title: "Хэн хийх нь нэргүй, эсвэл өөр хүнээр сольж болохоор байна",
      explain: "Та тодорхой хүнийг сонгож ирсэн ч өөр хүн хийж болзошгүй. Эмнэлгийн тусламжийг мэргэжлийн зөвшөөрөлтэй мэргэжилтэн, зөвхөн зөвшөөрөл олгосон төрлөөр үзүүлнэ гэж хуульд заасан.",
      advice: "Хэн хийхийг нэрээр нь бичүүлж, солих бол танаас асуухаар тохироорой. Эмч бол зөвшөөрлийг нь үзээрэй.",
      text: (_, c) => `Үйлчилгээг ____________________ (овог нэр, мэргэжил) үзүүлнэ. Өөр хүн үзүүлэх бол ${c.B.n} ${c.A.abl} урьдчилан зөвшөөрөл авна. ${c.A.N} зөвшөөрөөгүй бол хийгээгүй үйлчилгээний төлбөрийг буцаан авч болно.`,
      law: ["L49-25.1"],
    },
  ],
  missing: {
    title: "Хэн хийх нь бичигдээгүй",
    why: "Тодорхой хүнийг сонгосон бол нэр нь гэрээнд байх хэрэгтэй. Үгүй бол өөр хүн хийхэд гомдоллох үндэс сул байна.",
    text: (c) => `Үйлчилгээг ____________________ (овог нэр, мэргэжил) үзүүлнэ. Өөр хүн үзүүлэх бол ${c.B.n} ${c.A.abl} урьдчилан зөвшөөрөл авна.`,
    words: ["эмч", "мастер", "үсчин", "мэргэжилтэн"],
    when: (c) => reader(c),
  },
};

const MATERIAL: Topic = {
  id: "material",
  label: "Эм, имплант, бэлдмэл",
  find: "Which medicine, anaesthetic, implant, filler, prosthesis, filling or cosmetic product is used: its name, maker or registration, or that the provider chooses or may replace it. One entry. Their cost belongs to extras.",
  fields: [
    {
      id: "how",
      kind: "choice",
      label: "Хэр тодорхой",
      ask: "how the product is described",
      options: [
        { id: "named", label: "Нэр, үйлдвэрлэгч нь бичигдсэн", ask: "the product is given by its name, brand or maker" },
        { id: "loose", label: "Нэргүй, эсвэл сольж болно", ask: "only general words, the provider chooses, or it may be replaced by another product without asking" },
      ],
    },
  ],
  note: LISTED,
  law: ["L17140713569541-15.1", "L17140713569541-33.1", "L17140713569541-33.9.1"],
  also: "эм имплант дүүргэгч ботокс бэлдмэл материал ломбо",
  rules: [
    {
      id: "loose",
      level: "care",
      when: (f, c) => reader(c) && f.is("how", "loose"),
      title: "Ямар эм, материал хэрэглэх нь тодорхойгүй",
      explain: `Хямд, өөр төрлийн бүтээгдэхүүн хэрэглэснийг та мэдэхгүй өнгөрч болзошгүй. ${LISTED}`,
      advice: "Нэр, үйлдвэрлэгч, улс, хүчинтэй хугацааг бичүүлээрэй. Савыг нь нээхээс өмнө үзэж, шошгоных нь зургийг аваарай.",
      text: (_, c) => `${c.B.N} дараах эм, материалыг хэрэглэнэ: ____________________ (нэр, үйлдвэрлэгч, улс, бүртгэлийн дугаар). Өөр зүйлээр солих бол ${c.A.abl} урьдчилан зөвшөөрөл авна.`,
      law: ["L17140713569541-15.1", "L17140713569541-33.1", "L17140713569541-33.9.1"],
    },
  ],
  missing: {
    title: "Ямар эм, материал хэрэглэх нь бичигдээгүй",
    why: `Имплант, дүүргэгч, тарианы нэрийг бичээгүй бол дараа нь ямар бүтээгдэхүүн биед орсныг мэдэхэд хэцүү. ${LISTED}`,
    text: (c) => `${c.B.N} дараах эм, материалыг хэрэглэнэ: ____________________ (нэр, үйлдвэрлэгч, улс, бүртгэлийн дугаар). Өөр зүйлээр солих бол ${c.A.abl} урьдчилан зөвшөөрөл авна.`,
    law: ["L17140713569541-15.1", "L17140713569541-33.1", "L17140713569541-33.9.1"],
    words: ["материал", "имплант", "дүүргэгч", "бэлдмэл", "протез"],
    when: (c) => kind(c, "surgery", "inject"),
  },
};

const FEE: Topic = {
  ...PRICE,
  find: "The price of the treatment or service and when it is paid. One entry. What it covers and costs on top of it belong to extras, a deposit that is lost to refund or missed.",
  fields: [
    { id: "sum", kind: "money", label: "Дүн", ask: "the price in төгрөг" },
    {
      id: "when",
      kind: "choice",
      label: "Хэзээ төлөх",
      ask: "when it is paid",
      options: [
        { id: "now", label: "Бүгдийг эхлэхээс өмнө", ask: "the whole price at once, before the service begins or at signing" },
        { id: "parts", label: "Хэсэгчлэн, удаа бүрд", ask: "in two or more parts, or at each visit" },
        { id: "later", label: "Дараа нь", ask: "after the service" },
      ],
    },
  ],
  note: "Гэрээнд өөрөөр заагаагүй бол хөлсийг үйлчилгээ үзүүлсний дараа төлнө, харин хэсэгчлэн төлөхөөр тохирч болно гэж хуульд заасан.",
  law: ["360.1", "360.2"],
  also: "төлбөр үнэ хөлс урьдчилгаа",
  rules: [
    {
      id: "now",
      level: "care",
      when: (f, c) => reader(c) && f.is("when", "now"),
      title: "Бүх төлбөрийг эхлэхээс өмнө төлөхөөр байна",
      explain: "Болих, хүндрэл гарах, газар нь хаагдахад мөнгөө эргүүлж авах гэж хөөцөлдөхөд хүрч болзошгүй. Хэсэгчлэн төлбөл эрсдэл бага. Хуульд хөлсийг хэсэгчлэн төлөхөөр тохирч болно гэж заасан.",
      advice: "Урьдчилгаа бага өгч, үлдсэнийг дууссаны дараа, эсвэл удаа бүрд төлөхийг хүсээрэй. Болохгүй бол болих үед хэдийг буцаахыг заавал бичүүлээрэй.",
      text: (_, c) => `${c.A.N} ____________________ төгрөгийг эхлэхээс өмнө, үлдсэн ____________________ төгрөгийг үйлчилгээ дууссан өдөр төлнө.`,
      law: ["360.2"],
    },
  ],
};

const EXTRAS: Topic = {
  id: "extras",
  label: "Үнэд багтсан, нэмж төлөх зүйл",
  find: "What the price covers, and costs on top of it: tests, anaesthesia, medicine, implant, hospital bed, check-ups, extra procedures. One entry for the list of what is covered, one for each further cost. Costs of complications or repeat treatment belong to repair, costs for a missed appointment to missed.",
  fields: [
    {
      id: "kind",
      kind: "choice",
      label: "Юу гэсэн",
      ask: "what the clause is",
      options: [
        { id: "in", label: "Үнэд багтсан зүйлс", ask: "a list of what the price covers" },
        { id: "sum", label: "Дүн нь бичигдсэн нэмэлт төлбөр", ask: "a further cost with its amount or rate" },
        { id: "open", label: "Дүн нь бичигдээгүй нэмэлт төлбөр", ask: "further costs without an amount, or to be told later, or the price may still rise" },
        { id: "add", label: "Асуухгүйгээр нэмж хийгээд төлүүлнэ", ask: "the provider may do further procedures without asking and charge for them" },
      ],
    },
  ],
  also: "багтсан нэмэлт шинжилгээ мэдээгүйжүүлэлт эм ор хоног",
  rules: [
    {
      id: "open",
      level: "care",
      when: (f, c) => reader(c) && f.is("kind", "open"),
      title: "Хэдэн төгрөг болох нь бичигдээгүй нэмэлт төлбөр байна",
      explain: "Нийт зардал гэрээнд бичсэн үнээс их гарч болзошгүй.",
      advice: "Шинжилгээ, мэдээгүйжүүлэлт, эм, ор хоног, давтан үзлэг тус бүрийн үнийг жагсаалгаарай. Нийт дүнд дээд хязгаар тавиулаарай.",
      text: (_, c) => `Гэрээнд заасан үнээс гадна ${c.A.n} зөвхөн дараах зардлыг төлнө: ____________________, нийт ____________________ төгрөгөөс хэтрэхгүй.`,
    },
    {
      id: "add",
      level: "care",
      when: (f, c) => reader(c) && f.is("kind", "add"),
      title: "Танаас асуухгүйгээр нэмэлт ажилбар хийж, төлбөр авахаар байна",
      explain: `Хүсээгүй, мэдээгүй зүйлийнхээ мөнгийг төлөхөд хүрч болзошгүй. ${REFUSE}`,
      advice: "Нэмэлт ажилбар бүрийн үнийг урьдчилж хэлж, таны зөвшөөрлийг авахаар засуулаарай.",
      text: (_, c) => `Нэмэлт ажилбар хийх бол ${c.B.n} үнийг нь урьдчилж хэлж, ${c.A.abl} бичгээр зөвшөөрөл авна. Зөвшөөрөл аваагүй ажилбарын төлбөрийг ${c.A.n} төлөхгүй.`,
      law: ["L49-43.1.4"],
    },
  ],
  missing: {
    title: "Үнэд юу багтсан нь бичигдээгүй",
    why: "Шинжилгээ, мэдээгүйжүүлэлт, эм, материал, давтан үзлэгийн аль нь орсон нь тодорхойгүй бол дундаас нь нэмэлт төлбөр гарч ирдэг.",
    text: (c) => `Үнэд дараах зүйл багтсан: ____________________. ${c.A.N} дараах зардлыг тусад нь төлнө: ____________________, нийт ____________________ төгрөг.`,
    words: ["багт", "нэмэлт", "орсон", "тусад"],
    when: paid,
  },
};

const LEAVE: Topic = {
  id: "refund",
  label: "Болих, зогсоох үед мөнгө",
  find: "What happens to the money paid if the service does not take place or stops before the end: nothing, a part or the rest is given back. One entry per case. Sessions of a package that run out belong to pack, one missed appointment to missed, money back because of a bad result to result or repair.",
  fields: [
    {
      id: "back",
      kind: "choice",
      label: "Мөнгө",
      ask: "what happens to the money for the service not given",
      options: [
        { id: "never", label: "Буцаахгүй", ask: "nothing is given back, or the full price must still be paid" },
        { id: "part", label: "Хэсгийг нь суутгана", ask: "a fixed percentage or sum is kept or has to be paid, or the part that is kept grows in steps the later the person calls it off" },
        { id: "cause", label: "Хүндэтгэх шалтгаантай бол л буцаана", ask: "nothing is given back in general, but the same clause or the next one gives the money for the service not given back for good reasons such as illness, the advice of a doctor or a fault of the provider" },
        { id: "rest", label: "Хийгээгүй үйлчилгээнийхийг буцаана", ask: "only what was done is paid, the rest is given back" },
        { id: "all", label: "Бүгдийг буцаана", ask: "everything is given back, also for what was done" },
      ],
    },
    { id: "keep", kind: "percent", max: 100, label: "Суутгах хувь", ask: "the percentage that is kept or has to be paid; empty if no percentage is written, only the percentage given back is written, or several percentages are named for different days" },
    {
      id: "case",
      kind: "choice",
      label: "Хэн болих",
      ask: "who calls it off",
      options: [
        { id: "leave", label: "Үйлчлүүлэгч", ask: "the person, or the clause does not say who" },
        { id: "them", label: "Үйлчилгээ үзүүлэгч", ask: "only when the provider cancels or cannot do it" },
      ],
    },
  ],
  note: "Гэрээ цуцлагдвал урьдчилж авсан хөлсийг буцаана гэж хуульд заасан.",
  law: ["367.3"],
  also: "буцаах болих цуцлах урьдчилгаа суутгах",
  rules: [
    {
      id: "never",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "never") && !f.is("case", "them"),
      title: "Та болих, зогсоох үед мөнгийг буцаахгүй гэжээ",
      explain: `Хуулиар гэрээ цуцлагдвал урьдчилж авсан хөлсийг буцаана. Гэхдээ захиалсан хүн үйлчилгээг авахаас татгалзвал үйлчилгээ үзүүлэгч тохирсон хөлсөө шаардаж болно гэсэн заалт ч бий. Тиймээс буцаах дүнгээ одоо тохирсон нь дээр. ${STANDARD}`,
      advice: "Зөвхөн хийсэн үйлчилгээний мөнгийг суутгаж, үлдсэнийг буцаахаар засуулаарай. Ядаж өвдсөн, эмчийн зөвлөснөөр болих үед буцаана гэж бичүүлээрэй.",
      text: (_, c) => back(c),
      law: ["367.3", "362.1", "202.2.10"],
    },
    {
      id: "part",
      level: "care",
      when: (f, c) => reader(c) && f.is("back", "part") && !f.is("case", "them"),
      title: (f) => (f.num("keep") ? `Та болих үед төлбөрийн ${percent(String(f.num("keep")))} хувийг алдахаар байна` : "Та болих үед төлбөрөөс тогтсон хэмжээгээр суутгахаар байна"),
      explain: (f) => `${f.num("keep") ? `Жишээ нь 1 000 000 төгрөгөөс ${mnt(Math.round(f.num("keep")! * 10_000))} буцахгүй. ` : ""}Хуулиар гэрээ цуцлагдвал урьдчилж авсан хөлсийг буцаана. Гэхдээ захиалсан хүн үйлчилгээг авахаас татгалзвал үйлчилгээ үзүүлэгч тохирсон хөлсөө шаардаж болно гэсэн заалт ч бий.`,
      advice: "Өвдсөн, эмчийн зөвлөснөөр болих үед суутгахгүй гэж бичүүлээрэй. Хэдэн хоногийн өмнө хэлбэл суутгахгүйг ч тохироорой.",
      text: (_, c) => `${c.A.N} өвдсөн, эмчийн зөвлөснөөр татгалзсан, эсхүл ____ хоногийн өмнө мэдэгдсэн бол ${c.B.n} зөвхөн хийсэн үйлчилгээнийхээ хөлсийг суутгана. Бусад тохиолдолд үүн дээр баримтаар нотолсон зардлаа нэмж суутгаж болно.`,
      law: ["367.3", "362.1"],
    },
    {
      id: "them",
      level: "care",
      when: (f, c) => reader(c) && f.is("case", "them") && f.is("back", "never", "part"),
      title: "Үйлчилгээ үзүүлэгч өөрөө болсон ч мөнгийг бүтэн буцаахгүй гэжээ",
      explain: `Таны буруугүй байхад мөнгөө алдаж болзошгүй. Хуулиар гэрээ цуцлагдвал урьдчилж авсан хөлсийг буцаана. ${STANDARD}`,
      advice: "Тэдний талаас болсон бол хийгээгүй үйлчилгээний мөнгийг суутгалгүй буцаахаар засуулаарай.",
      text: (_, c) => `${c.B.N} үйлчилгээг үзүүлж чадахгүй, эсхүл үзүүлэхээс татгалзсан бол хийгээгүй үйлчилгээний төлбөрийг 10 хоногийн дотор бүтнээр нь буцаан төлнө.`,
      law: ["367.3", "202.2.4"],
    },
    {
      id: "all",
      level: "care",
      when: (f, c) => !reader(c) && f.is("back", "all"),
      title: "Хийсэн үйлчилгээний мөнгийг ч буцаахаар байна",
      explain: "Хуулиар гэрээг хүндэтгэх шалтгаанаар цуцалсан ч үйлчилгээ үзүүлэгч тэр хүртэл хийснийхээ хөлсийг шаардаж болно.",
      advice: "Зөвхөн хийгээгүй үйлчилгээний мөнгийг буцаахаар засаарай.",
      text: (_, c) => back(c),
      law: ["367.1"],
    },
  ],
  missing: {
    title: "Болих, зогсоох үед мөнгө яах нь бичигдээгүй",
    why: "Хуулиар гэрээ цуцлагдвал урьдчилж авсан хөлсийг буцаана. Гэхдээ захиалсан хүн үйлчилгээг авахаас татгалзвал үйлчилгээ үзүүлэгч тохирсон хөлсөө шаардаж болно гэсэн заалт ч бий. Буцаах дүн, хугацааг бичвэл маргаангүй.",
    text: back,
    law: ["367.3", "362.1"],
    words: ["буцаа", "суутга", "цуцл", "болих"],
    when: paid,
  },
};

const PACK: Topic = {
  id: "pack",
  label: "Багц, карт, олон удаагийн эрх",
  find: "A package, card, membership or prepaid number of sessions: how long it may be used, what happens to sessions not used, whether another person may use them. One entry.",
  fields: [
    { id: "months", kind: "count", unit: "сар", label: "Хэдэн сар хүчинтэй", ask: "how many months it may be used (a year is 12)" },
    {
      id: "after",
      kind: "choice",
      label: "Дуусахад үлдсэн удаа",
      ask: "what happens to sessions that are not used in time",
      options: [
        { id: "lost", label: "Хүчингүй болно", ask: "they are lost" },
        { id: "more", label: "Сунгаж болно", ask: "the time can be extended" },
        { id: "money", label: "Мөнгийг нь буцаана", ask: "their price is given back" },
      ],
    },
  ],
  also: "багц карт эрх гишүүнчлэл удаа хүчинтэй",
  rules: [
    {
      id: "lost",
      level: "care",
      when: (f, c) => reader(c) && f.is("after", "lost"),
      title: (f) => (f.num("months") ? `Багцыг ${f.num("months")} сарын дотор ашиглахгүй бол үлдсэн удаа нь алга болохоор байна` : "Хугацаандаа ашиглаагүй үлдсэн удаа нь хүчингүй болохоор байна"),
      explain: "Өвдөх, жирэмслэх, цаг олдохгүй байхад урьдчилж төлсөн мөнгө ашиглагдалгүй үлдэж болзошгүй.",
      advice: "Хэдэн удаа, хэдий хугацаанд амжихаа тооцоорой. Өвдсөн, сул цаг байгаагүй хугацаагаар сунгахаар бичүүлээрэй.",
      text: (_, c) => `${c.A.N} өвдсөн, жирэмсэн болсон, эсхүл ${c.B.n} сул цаг өгч чадаагүй бол багцын хугацааг тэр хэмжээгээр сунгана. Ашиглаагүй үлдсэн удааг ${c.A.n} өөр хүнд шилжүүлж болно.`,
    },
  ],
};

const MISSED: Topic = {
  id: "missed",
  label: "Цагтаа ирээгүй, хоцорсон үед",
  find: "What happens if the person comes late, does not come or moves an appointment: a payment, a lost session or deposit, or a new appointment. One entry per separate rule. Calling off the whole service belongs to refund.",
  fields: [
    {
      id: "then",
      kind: "choice",
      label: "Юу болох",
      ask: "what follows",
      options: [
        { id: "lose", label: "Мөнгө, эсвэл нэг удаагаа алдана", ask: "a payment is due, the deposit is kept, or the session counts as used" },
        { id: "move", label: "Цагийг шилжүүлнэ", ask: "a new appointment is given without a loss" },
      ],
    },
  ],
  note: "Захиалсан хүн үйлчилгээг авах хугацааг хойшлуулбал үйлчилгээ үзүүлэгч цаашид үзүүлэхээс татгалзаж, тохирсон хөлсөө шаардах эрхтэй гэж хуульд заасан.",
  law: ["362.1"],
  also: "цаг хоцрох ирэхгүй захиалга хойшлуулах",
  rules: [
    {
      id: "lose",
      level: "care",
      when: (f, c) => reader(c) && f.is("then", "lose"),
      title: "Цагтаа ирээгүй бол мөнгө, эсвэл нэг удаагаа алдахаар байна",
      explain: "Захиалсан хүн үйлчилгээг авах хугацааг хойшлуулбал үйлчилгээ үзүүлэгч тохирсон хөлсөө шаардаж болно гэж хуульд заасан. Тиймээс цаг солих болзлоо одоо тохирохгүй бол дараа нь маргахад хэцүү.",
      advice: "Хэдэн цагийн өмнө хэлбэл алдахгүй болохыг тодруулж, гэнэт өвдсөн бол цагийг үнэгүй шилжүүлэхээр бичүүлээрэй. Тэд цаг хойшлуулбал яахыг ч асуугаарай.",
      text: (_, c) => `${c.A.N} өмнөх өдөр нь мэдэгдсэн, эсхүл гэнэт өвдсөн бол цагийг нэмэлт төлбөргүй шилжүүлнэ. ${c.B.N} цагийг хойшлуулбал ${c.A.d} ойрын сул цагийг санал болгоно.`,
      law: ["362.1"],
    },
  ],
};

const RESULT: Topic = {
  id: "result",
  label: "Амласан үр дүн, үнэгүй засах хугацаа",
  find: "What outcome is promised: a certain result, a guarantee period for a crown, implant, colour or other work, or a statement that no result is promised. One entry per promise. Complications, harm and who pays for them belong to repair.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу амласан",
      ask: "what is promised",
      options: [
        { id: "sure", label: "Тодорхой үр дүн гарна гэсэн", ask: "a certain result is promised, for example a 100 percent cure or a look" },
        { id: "period", label: "Засах хугацаа өгсөн", ask: "a guarantee or free correction for a period of time" },
        { id: "none", label: "Үр дүн амлаагүй", ask: "it says that the result differs from person to person or is not promised" },
      ],
    },
    {
      id: "fail",
      kind: "choice",
      label: "Гарахгүй бол",
      ask: "what the provider does if the promised result is not reached or the work fails in that period",
      options: [
        { id: "again", label: "Үнэгүй дахин хийнэ", ask: "it is done again or corrected without a fee" },
        { id: "money", label: "Мөнгө буцаана", ask: "money is given back" },
      ],
    },
  ],
  note: "Хувийн хэрэгцээндээ үйлчлүүлж байгаа хүнд үйлчилгээний талаар худал мэдээлэл өгөхийг хориглоно гэж хуульд заасан.",
  law: ["HEHT-12.8"],
  also: "үр дүн амлалт баталгаат хугацаа засах эдгэх",
  rules: [
    {
      id: "empty",
      level: "care",
      when: (f, c) => reader(c) && f.is("what", "sure", "period") && f.none("fail"),
      title: "Үр дүн амласан ч гарахгүй бол яах нь бичигдээгүй",
      explain: "Амлалт зар төдий үлдэж болзошгүй. Үнэгүй засах, мөнгө буцаах эсэхийг бичээгүй бол нэхэхэд хэцүү.",
      advice: "Амласан үр дүн гарахгүй, эвдэрвэл юу хийж өгөхийг, хэдэн хоногт гэдгийг бичүүлээрэй. Өмнөх байдлаа зургаар баримтжуулаарай.",
      text: (_, c) => `Дараах үр дүн гараагүй, эсхүл ____ сарын дотор алдагдсан бол ${c.B.n} 14 хоногийн дотор нэмэлт төлбөргүй дахин хийх, эсхүл төлбөрийн ____ хувийг буцаан төлнө: ____________________.`,
    },
    {
      id: "promise",
      level: "care",
      when: (f, c) => !reader(c) && f.is("what", "sure"),
      title: "Тодорхой үр дүн гарна гэж амлажээ",
      explain: "Хүний бие харилцан адилгүй тул үр дүн нь таны амласнаас өөр гарч болзошгүй. Тэгвэл та гэрээгээ зөрчсөн мэт болно. Хувийн хэрэгцээндээ үйлчлүүлж байгаа хүнд үйлчилгээний талаар худал мэдээлэл өгөхийг ч хориглоно гэж хуульд заасан.",
      advice: "Юу хийж өгөхөө амлаарай. Үр дүн хүн бүрд өөр гардгийг, юунаас хамаардгийг бичээрэй.",
      text: (_, c) => `Үр дүн хүний биеийн онцлогоос хамаарч харилцан адилгүй гарна. ${c.B.N} үйлчилгээг мэргэжлийн стандарт, зааврын дагуу хийх үүрэг хүлээнэ.`,
      law: ["HEHT-12.8"],
    },
  ],
};

const REPAIR: Topic = {
  id: "repair",
  label: "Хүндрэл гарах, дахин эмчлүүлэх",
  find: "What happens if there is a complication, side effect, infection, damage or bad work: who pays for further treatment or correction, and within how many days the person must complain. One entry per separate rule. A promise of a result or a guarantee period belongs to result; a clause that frees the provider from all responsibility to liability.",
  fields: [
    {
      id: "pays",
      kind: "choice",
      label: "Хэн төлөх",
      ask: "who pays for further treatment or correction",
      options: [
        { id: "own", label: "Үйлчлүүлэгч өөрөө", ask: "the person pays, and no exception is made for a fault of the provider" },
        { id: "fault", label: "Буруутай бол үйлчилгээ үзүүлэгч", ask: "the provider pays or corrects it only if it was at fault or the material was bad" },
        { id: "free", label: "Ямар ч тохиолдолд үйлчилгээ үзүүлэгч", ask: "the provider treats, corrects or pays for it, whatever the cause" },
      ],
    },
    { id: "days", kind: "count", unit: "хоног", label: "Хэдэн хоногт гомдоллох", ask: "the number of days within which the person must complain or come back (a month is 30); 0 if only on the spot, on the same day or if later complaints are not accepted" },
  ],
  note: `${FAULT} ${COST}`,
  law: ["497.1", "497.2", "505.1"],
  also: "хүндрэл халдвар гаж нөлөө дахин засах гомдол",
  rules: [
    {
      id: "own",
      level: "care",
      when: (f, c) => reader(c) && f.is("pays", "own"),
      title: "Хүндрэл гарвал эмчилгээний зардлыг та өөрөө төлөхөөр байна",
      explain: `${FAULT} ${COST} Энэ заалт тэдний буруугаас гарсан хүндрэлийг ялгаагүй байна.`,
      advice: "Тэдний буруу, материалын чанараас болсон хүндрэлийг тэд төлөхөөр ялгаж бичүүлээрэй. Хүндрэл гарвал зураг, баримтаа хадгалж, өөр эмчид үзүүлээрэй.",
      text: (_, c) => mends(c),
      law: ["497.1", "497.2", "505.1"],
    },
    {
      id: "short",
      level: "care",
      when: (f, c) => reader(c) && f.num("days") !== null && f.num("days")! < 180,
      title: (f) => (f.num("days") ? `Муу хийснийг ${f.num("days")} хоногийн дотор л хэлэхээр байна` : "Үйлчилгээний дараа гаргасан гомдлыг хүлээж авахгүй гэжээ"),
      explain: "Хувийн хэрэгцээндээ байгууллагаар үйлчлүүлсэн хүн гэрээнд өөрөөр заагаагүй бол доголдлын талаарх гомдлоо 6 сарын дотор, хүлээж авахдаа мэдэх боломжгүй байсан доголдлынхыг 1 жилийн дотор гаргаж болно гэж хуульд заасан. Гэрээнд богино хугацаа бичвэл тэр нь танд саад болж болзошгүй.",
      advice: "Хугацааг уртасгуулаарай. Үйлчилгээний дараа байдлаа зургаар баримтжуулж, гомдлоо бичгээр өгөөрэй.",
      text: (_, c) => `${c.A.N} үйлчилгээний доголдлын талаарх гомдлыг 6 сарын дотор, хүлээн авах үед илрүүлэх боломжгүй байсан доголдлын талаарх гомдлыг 1 жилийн дотор гаргаж болно.`,
      law: ["HEHT-10.1", "349.1"],
    },
    {
      id: "free",
      level: "care",
      when: (f, c) => !reader(c) && f.is("pays", "free") && f.none("days"),
      title: "Хүндрэл бүрийг хугацаагүйгээр үнэгүй засахаар байна",
      explain: "Үйлчлүүлэгчийн өөрийнх нь шалтгаанаас гарсан хүндрэлийг ч та хариуцахад хүрч болзошгүй.",
      advice: "Таны буруу, материалын чанараас гарсан хүндрэл гэж ялгаад, хугацаа тавиарай.",
      text: (_, c) => mends(c),
    },
  ],
  missing: {
    title: "Хүндрэл гарвал хэн хариуцах нь бичигдээгүй",
    why: (c) => (reader(c) ? `${FAULT} ${COST} Гэрээнд бичүүлчихвэл маргахгүй.` : `${FAULT} Юуг үнэгүй засах, юуг засахгүйгээ бичвэл маргаангүй.`),
    text: mends,
    law: ["497.1", "497.2", "505.1"],
    words: ["хүндрэл", "гаж нөлөө", "хохирол", "гэм хор"],
    when: (c) => kind(c, "care", "surgery", "inject") && !c.found("liability").some((f) => !f.is("scope", "things")),
  },
};

const DUTY: Topic = {
  id: "duty",
  label: "Өвчнөө хэлэх, зааврыг дагах",
  find: "What the person has to do for safety: tell about illnesses, allergies, pregnancy and medicines, follow the instructions before and after, come to check-ups; and what follows if not. One entry per separate rule.",
  fields: [
    {
      id: "then",
      kind: "choice",
      label: "Биелүүлээгүй бол",
      ask: "what follows if the person does not do it",
      options: [
        { id: "free", label: "Үйлчилгээ үзүүлэгч юу ч хариуцахгүй", ask: "the provider answers for nothing any more" },
        { id: "share", label: "Нөлөөлсөн хэмжээгээр л", ask: "the provider is free only as far as this caused the harm" },
      ],
    },
  ],
  note: "Хохирол гарахад хохирогчийн хэтэрхий болгоомжгүй үйлдэл нөлөөлсөн бол төлөх хэмжээг багасгаж болно гэж хуульд заасан.",
  law: ["514.1"],
  also: "харшил өвчин эм жирэмсэн заавар зөвлөгөө дараах арчилгаа",
  rules: [
    {
      id: "free",
      level: "care",
      when: (f, c) => reader(c) && f.is("then", "free"),
      title: "Өвчнөө хэлээгүй, зааврыг зөрчсөн бол юу ч хариуцахгүй гэжээ",
      explain: "Хуулиар хохирогчийн хэтэрхий болгоомжгүй үйлдэл нөлөөлсөн бол төлөх хэмжээг багасгаж болно. Гэхдээ энэ нь буруутай тал заавал бүрэн чөлөөлөгдөнө гэсэн үг биш. Жижиг зөрчлийг шалтаг болгож болзошгүй.",
      advice: "Зөвхөн тэр нь хохиролд нөлөөлсөн хэмжээгээр гэж засуулаарай. Өвчин, харшил, уудаг эмээ бичгээр өгч, хуулбарыг нь авч үлдээрэй. Дараах арчилгааны зааврыг бичгээр аваарай.",
      text: (_, c) => `${c.A.N} өөрийн мэдэж байгаа өвчин, харшил, хэрэглэж байгаа эмээ ${c.B.d} хэлж, бичгээр өгсөн зааврыг дагана. Үүнийг зөрчсөн нь хохиролд нөлөөлсөн бол зөвхөн тэр хэмжээгээр ${c.B.G} хариуцлагыг багасгана.`,
      law: ["514.1", "497.1"],
    },
  ],
};

const HARM: Topic = {
  ...LIABILITY,
  label: "Хохирлын хариуцлага",
  find: "Whether and how far the provider answers for harm to the person's health or things: excluded, limited or accepted. Who pays for complications or corrections belongs to repair, a promise not to complain or sue to waive, the effect of not telling an illness or not following instructions to duty.",
  fields: [
    { id: "who", kind: "who", label: "Хэнийг чөлөөлсөн", ask: "the party that is freed or protected; for \"yes\" the party that answers" },
    {
      id: "scope",
      kind: "choice",
      label: "Ямар хэмжээнд",
      ask: "how far it goes",
      options: [
        { id: "all", label: "Юу ч хариуцахгүй", ask: "that party does not answer for harm, complications or the outcome, and no exception is made for its own fault" },
        { id: "things", label: "Зөвхөн алдагдсан эд зүйлийг хариуцахгүй", ask: "that party does not answer for lost or broken things: telephone, jewellery, clothes" },
        { id: "cap", label: "Дээд дүнгээр хязгаарласан", ask: "that party pays only up to a limit, for example the price paid" },
        { id: "some", label: "Буруугүй үедээ хариуцахгүй", ask: "that party is free only when it is not at fault, or in named cases outside its control" },
        { id: "yes", label: "Хариуцна", ask: "that party answers for the harm" },
      ],
    },
  ],
  note: `${FAULT} ${COST}`,
  law: ["497.1", "497.2", "505.1"],
  also: "хариуцахгүй хохирол осол гэмтэл нөхөн төлбөр",
  rules: [
    {
      id: "all",
      level: "limit",
      when: (f) => f.is("who", "b") && f.is("scope", "all"),
      title: "Үйлчилгээ үзүүлэгч ямар ч хохирлыг хариуцахгүй гэжээ",
      explain: (_, c) => `Ийм өргөн заалт санаатай учруулсан хохирлыг ч хамарна. ${INTENT} ${FAULT}${reader(c) ? ` ${STANDARD}` : ""}`,
      advice: (_, c) => (reader(c) ? "Энэ заалтыг хасуулах, эсвэл тэдний буруугүй үед л хамаарахаар засуулаарай." : "Энэ заалтыг хасах, эсвэл зөвхөн буруугүй үедээ хариуцахгүй гэж засаарай."),
      text: (_, c) => answers(c),
      law: ["219.4", "497.1", "497.2", "202.2.11"],
    },
    {
      id: "cap",
      level: "care",
      when: (f, c) => reader(c) && f.is("who", "b") && f.is("scope", "cap"),
      title: "Төлөх хохирлыг нь тодорхой дүнгээр хязгаарлажээ",
      explain: `Эрүүл мэндэд илүү их хохирол учирсан ч тэр дүнгээс хэтрэхгүй мэт бичигджээ. ${COST} ${INTENT} ${STANDARD}`,
      advice: "Хязгаарыг хасуулаарай. Ядаж эрүүл мэндэд учирсан хохиролд хамаарахгүй гэж бичүүлээрэй.",
      text: (_, c) => answers(c),
      law: ["505.1", "219.4", "202.2.11", "202.2.12"],
    },
    {
      id: "things",
      level: "care",
      when: (f, c) => reader(c) && f.is("who", "b") && f.is("scope", "things"),
      title: "Алдагдсан, эвдэрсэн эд зүйлийг хариуцахгүй гэжээ",
      explain: "Бусдын эд хөрөнгөд хууль бусаар, санаатай, эсвэл болгоомжгүй гэм хор учруулсан тал түүнийгээ арилгана гэж хуульд заасан. Тиймээс таны хүлээлгэж өгсөн зүйл тэдний буруугаас алдагдсан бол энэ заалт хангалттай шалтаг болохгүй байж болно.",
      advice: "Үнэт эдлэл, мөнгөө гэртээ үлдээгээрэй. Хадгалуулах бол хаана, хэнд өгөхөө асуугаарай.",
      text: (_, c) => `${c.B.N} өөрт нь хүлээлгэн өгсөн эд зүйлийг хадгалах бөгөөд ${c.B.G} буруугаас алдагдсан, гэмтсэн бол хохирлыг нөхөн төлнө.`,
      law: ["497.1"],
    },
  ],
};

const WAIVE: Topic = {
  id: "waive",
  label: "Гомдол гаргахгүй гэсэн амлалт",
  find: "A promise made in advance that the person will make no complaint, claim or court case against the provider or its staff, or will not write or speak badly about it. One entry. A settlement of harm that has already happened, and a promise only not to spread false information, do not belong here. How disputes are settled belongs to dispute.",
  fields: [
    {
      id: "what",
      kind: "choice",
      label: "Юу хийхгүй гэсэн",
      ask: "what the person promises not to do",
      options: [
        { id: "claim", label: "Гомдол, нэхэмжлэл гаргахгүй", ask: "make a complaint or claim, or go to court, and no exception is made for a fault of the provider" },
        { id: "told", label: "Тайлбарласан эрсдэлд гомдол гаргахгүй", ask: "make a complaint or claim only about side effects or risks that were explained beforehand, or only if the provider was not at fault" },
        { id: "quiet", label: "Муу сэтгэгдэл бичихгүй", ask: "write reviews or speak about the service in public" },
      ],
    },
  ],
  note: INTENT,
  law: ["219.4"],
  also: "гомдол гаргахгүй шүүх нэхэмжлэх сэтгэгдэл фэйсбүүк",
  rules: [
    {
      id: "claim",
      level: "limit",
      when: (f) => f.is("what", "claim"),
      title: "Гомдол, нэхэмжлэл гаргахгүй гэж урьдчилж амлуулж байна",
      explain: (_, c) =>
        `Ийм өргөн амлалт санаатай учруулсан хохирлыг ч хамарна. ${INTENT}${reader(c) ? " Хүний эрүүл мэндэд харш үйл ажиллагаа явуулсан байгууллага, хүний талаар иргэн гомдол гаргах эрхтэй гэж ч хуульд заасан." : ` ${FAULT}`}`,
      advice: (_, c) => (reader(c) ? "Энэ заалтыг хасуулаарай. Хасахгүй бол өөр газар сонгох нь дээр." : "Энэ заалтыг хасаад, гомдлыг яаж хүлээн авч, хэдэн хоногт хариулахаа бичээрэй."),
      text: (_, c) => `${c.A.N} үйлчилгээний талаар ${c.B.d} гомдол гаргаж болно. ${c.B.N} 10 хоногийн дотор бичгээр хариу өгнө. Энэ нь эрх бүхий байгууллага, шүүхэд хандахад саад болохгүй.`,
      law: ["219.4", "497.1", "497.2", "L49-43.1.5"],
    },
    {
      id: "told",
      level: "care",
      when: (f, c) => reader(c) && f.is("what", "told"),
      title: "Тайлбарласан эрсдэлийн талаар гомдол гаргахгүй гэж амлуулж байна",
      explain: `Хүндрэл ердийн эрсдэлээс гарсан уу, буруу хийснээс болсон уу гэдэг дээр маргаан гарч болзошгүй. ${FAULT}`,
      advice: "Тэдний буруугаас гарсан хүндрэлд энэ амлалт хамаарахгүй гэж нэмүүлээрэй. Ямар эрсдэлийг тайлбарласныг нэрээр нь бичүүлээрэй.",
      text: (_, c) => `Энэ заалт ${c.B.G}, эсхүл түүний эмч, ажилтны буруугаас учирсан хохиролд хамаарахгүй.`,
      law: ["497.1", "497.2"],
    },
    {
      id: "quiet",
      level: "care",
      when: (f, c) => reader(c) && f.is("what", "quiet"),
      title: "Үйлчилгээний талаар муу сэтгэгдэл бичихгүй гэж амлуулж байна",
      explain: "Болсон явдлаа үнэнээр нь ярьсан ч амлалтаа биелүүлээгүй гэж мөнгө нэхэх шалтаг болж болзошгүй.",
      advice: "Хасуулах, эсвэл зөвхөн худал зүйл тараахгүй гэж засуулаарай.",
      text: (_, c) => `${c.A.N} ${c.B.G} талаар худал мэдээлэл тараахгүй. Энэ нь үнэн зөв сэтгэгдэл бичих, эрх бүхий байгууллагад гомдол гаргахад хамаарахгүй.`,
    },
  ],
};

const CHART: Topic = {
  ...DATA,
  label: "Эрүүл мэндийн мэдээлэл, картын хуулбар",
  find: "Personal and health information: consent to collect, use or pass it on, keeping it secret, and whether the person gets copies of the medical card, pictures and test results. One entry per separate rule. Photos for advertising belong to image.",
  fields: [
    ...DATA.fields!,
    {
      id: "copy",
      kind: "choice",
      label: "Картын хуулбар",
      ask: "whether the person gets a copy of the card, pictures or test results",
      options: [
        { id: "give", label: "Өгнө", ask: "copies are given" },
        { id: "refuse", label: "Өгөхгүй", ask: "copies are refused or given only if the provider agrees" },
      ],
    },
  ],
  note: "Эрүүл мэндийн мэдээлэл нь хувь хүний нууцад хамаарна. Өөрийн мэдээллийн хуулбарыг цаасаар, эсвэл цахимаар авах эрхтэй гэж хуульд заасан.",
  law: ["L16390288615991-9.1", "L16390288615991-16.1.8"],
  also: "карт шинжилгээний хариу рентген зураг нууц мэдээлэл",
  rules: [
    ...DATA.rules!,
    {
      id: "refuse",
      level: "care",
      when: (f, c) => reader(c) && f.is("copy", "refuse"),
      title: "Карт, зураг, шинжилгээний хуулбарыг өгөхгүй гэжээ",
      explain: "Хуулиар та өөрийн мэдээллийн хуулбарыг цаасаар, эсвэл цахимаар авах эрхтэй. Өөр эмчид үзүүлэх, маргаан гарахад энэ хуулбар хэрэгтэй.",
      advice: "Хуулбар өгнө гэж засуулаарай. Карт, зураг, шинжилгээний хариугаа үйлчлүүлэх бүрдээ авч байгаарай.",
      text: (_, c) => `${c.B.N} ${c.A.G} хүсэлтээр түүний карт, зураг, шинжилгээний хариуны хуулбарыг 3 хоногийн дотор өгнө.`,
      law: ["L16390288615991-16.1.8"],
    },
  ],
};

const IMAGE = image("таны", {
  find: "Permission to take or publish photos, video or recordings of the person: before and after pictures, advertising, a website, social media or teaching. One entry. Pictures in the medical card belong to data.",
  also: "зураг өмнө дараа бичлэг сурталчилгаа фэйсбүүк",
});

const PHOTO: Topic = {
  ...IMAGE,
  rules: [
    ...IMAGE.rules!,
    {
      id: "clinic",
      level: "care",
      when: (f, c) => !reader(c) && f.is("how", "free"),
      title: "Зураг ашиглах зөвшөөрлийг гэрээнд ерөнхийд нь авчээ",
      explain: "Эмчилгээний өмнөх, дараах зураг эрүүл мэндийн мэдээлэлд тооцогдож болзошгүй. Эрүүл мэндийн мэдээлэл хувь хүний нууцад хамаарна. Зөвшөөрөл авахдаа зорилго, хугацаа, нийтэд ил болгох эсэхээ танилцуулна, хүн зөвшөөрлөө хэдийд ч цуцалж болно гэж хуульд заасан.",
      advice: "Хаана, ямар зорилгоор, хэр удаан ашиглахаа бичсэн тусдаа зөвшөөрөл аваарай.",
      text: (_, c) => `${c.B.N} ${c.A.G} зураг, бичлэгийг зөвхөн тухай бүр бичгээр авсан зөвшөөрлийн дагуу ашиглана. ${c.A.N} зөвшөөрлөө цуцалбал цаашид ашиглахгүй.`,
      law: ["L16390288615991-4.1.15", "L16390288615991-9.1", "L16390288615991-8.2.1", "L16390288615991-8.2.4", "L16390288615991-8.2.5", "L16390288615991-8.7"],
    },
  ],
};

const WHEN: Topic = {
  ...TERM,
  label: "Хэзээ хийх, хугацаа",
  find: "The day of the operation or service, the dates of the course of treatment, or the dates on which the contract starts and ends.",
  missing: {
    ...TERM.missing!,
    title: "Хэзээ хийх нь бичигдээгүй",
    text: "Үйлчилгээг 20___ оны ___ сарын ___-ны өдөр эхэлж, 20___ оны ___ сарын ___-ны өдөр дуусгана.",
  },
};

const STOP: Topic = {
  ...END,
  label: "Гэрээг цуцлах, зогсоох",
  find: "Who may end the contract or stop the treatment before the end, for what reason and with how much notice. Make one entry for each party and each reason. A clause that only says what happens to the money after somebody calls it off belongs to refund alone; if one clause gives the right to end the contract and also settles the money, enter it under both.",
  rules: END.rules!.map((r) => (r.id === "free" ? { ...r, text: "Гэрээг цуцлах тал энэ тухайгаа нөгөө талдаа ____ хоногийн өмнө бичгээр мэдэгдэж, шалтгаанаа тайлбарлана." } : r)),
  missing: {
    ...END.missing!,
    why: "Хэн, ямар үед зогсоож болох нь тодорхойгүй бол маргаан гарна. Бичээгүй ч нөгөө тал үүргээ зөрчөөд, нэмэлт хугацаанд засаагүй бол хуулиар гэрээнээс татгалзаж болно. Татгалзах тухайгаа нөгөө талдаа мэдэгдэнэ.",
    text: (c) => `${c.A.N} үйлчилгээг хэдийд ч зогсоож болно. ${c.B.N} зогсоох бол шалтгаанаа бичгээр тайлбарлаж, ____ хоногийн өмнө мэдэгдэнэ. Нэг тал үүргээ зөрчиж, бичгээр өгсөн 10 хоногийн хугацаанд арилгаагүй бол нөгөө тал гэрээнээс татгалзаж болно.`,
    when: paid,
  },
};

export const CLINIC: CheckDef = {
  key: "clinic",
  what: "A private hospital, clinic, dentist, cosmetic surgeon, beauty salon, medical spa or massage studio treats or serves a person for a fee; also a consent form (зөвшөөрлийн хуудас, таниулсан зөвшөөрөл) that a patient signs before a treatment.",
  topics: [SERVICE, CONSENT, LICENCE, DOCTOR, MATERIAL, FEE, EXTRAS, LEAVE, PACK, MISSED, RESULT, REPAIR, DUTY, HARM, WAIVE, CHART, PHOTO, WHEN, STOP, HELD],
  without: ["locked", "assign"],
  before: [
    { text: "Эмнэлэг бол тусгай зөвшөөрлийг нь, эмч бол мэргэжлийн зөвшөөрлийг нь үзээрэй. Эмчилгээ хийхэд энэ хоёр хэрэгтэй.", law: ["L11929-14.1", "L49-25.1"], only: "a" },
    { text: "Яаралтай биш бол маягтыг гэртээ авч уншаад, өөр эмчээс асуугаарай. Халдварт өвчнөөс бусад үед эмчилгээ, шинжилгээнээс татгалзаж болно.", law: ["L49-43.1.4"], only: "a" },
    { text: "Өвчин, харшил, уудаг эм, жирэмсэн эсэхээ бичгээр өгөөд, хуулбарыг нь авч үлдээрэй.", only: "a" },
    { text: "Төлбөрийн баримт, карт, зураг, шинжилгээний хариугаа хадгалаарай. Өөрийн мэдээллийн хуулбарыг авах эрхтэй.", law: ["L16390288615991-16.1.8"], only: "a" },
    { text: "Эрүүл мэндийн даатгалаар хөнгөлөгдөх эсэхийг эмнэлгээс болон даатгалын байгууллагаас асуугаарай.", only: "a" },
    { text: "18 нас хүрээгүй хүнд мэс засал, нарийн төвөгтэй оношилгоо хийх бол эцэг, эх, асран хамгаалагч, харгалзан дэмжигчээс нь бичгээр зөвшөөрөл авна.", law: ["L49-36.2"] },
  ],
};
