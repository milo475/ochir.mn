import { percent } from "@/lib/bichuuleh/text";
import { CURRENCY, LIABILITY, STANDARD } from "@/lib/geree/check/topics/general";
import type { Field, Rule, Topic } from "@/lib/geree/check/types";

/** Бараа худалдах, нийлүүлэх, бэлэглэх, солилцох дөрвөн багцын нийтлэг хэсэг */

/**
 * Хэрэглэгчийн эрхийг хамгаалах хууль зөвхөн хувийн хэрэгцээндээ авсан хүнд үйлчилнэ (3.1.1). Нөгөө тал дэлгүүр эсэхийг мэдэхгүй
 * байж болох тул нөхцөлийг нь үргэлж хамт хэлнэ. Эшлэл: HEHT-11.2
 */
export const SHOP = "Та дэлгүүр, компаниас хувийн хэрэгцээндээ худалдаж авч байгаа бол хэрэглэгчийн эрхийг хуульд зааснаас дордуулсан нөхцөл хүчин төгөлдөр бус.";

/** Чанаргүй барааг дэлгүүр буцааж авна. Гологдолгүй бараанд хамаарахгүй. Эшлэл: HEHT-12.5, HEHT-11.2 */
export const BAD_GOODS =
  "Дэлгүүр, компаниас хувийн хэрэгцээндээ авсан бараа чанарын шаардлага хангаагүй бол таны шаардлагаар буцаан авч, үнийг нь өгнө гэж хуульд заасан. Хэрэглэгчийн эрхийг үүнээс дордуулсан нөхцөл хүчин төгөлдөр бус.";

/**
 * Ерөнхий «liability.all» дүрэм «хуулийн хэмжээнээс гарсан» гэж хэлдэг. Харин барааны доголдлын хариуцлагаас чөлөөлөхөөр тохирохыг хууль
 * зөвшөөрдөг (257.1) тул доголдол, тээврийн эрсдэлийг тусдаа сэдвээр уншуулж, энд оруулахгүй.
 */
export const FREED: Topic = {
  ...LIABILITY,
  find: "A clause that frees a party from paying for the damage it causes or for breaking the contract, or limits how much it pays. Clauses only about defects or quality of the thing itself belong to warranty, clauses about loss or damage by accident or in transport belong to risk: do not enter those here.",
  fields: [
    LIABILITY.fields![0]!,
    {
      id: "scope",
      kind: "choice",
      label: "Ямар хэмжээнд",
      ask: "how far it goes",
      options: [
        { id: "all", label: "Ямар ч хохирлыг хариуцахгүй", ask: "that party is never responsible, or no exception is made for damage it causes itself" },
        { id: "cap", label: "Дээд дүнгээр хязгаарласан", ask: "that party pays only up to a limit" },
        { id: "chain", label: "Үйлдвэр, тээвэр, гааль саатвал", ask: "it is not responsible when its own supplier, the factory, a carrier (карго) or customs is late or fails" },
        { id: "some", label: "Тодорхой тохиолдолд л", ask: "only in other named cases: outside its control, for example a natural disaster, or damage caused by the other party" },
      ],
    },
  ],
  rules: [
    ...LIABILITY.rules!,
    {
      id: "chain",
      level: "care",
      when: (f, c) => c.me === "a" && f.is("who", "b") && f.is("scope", "chain"),
      title: "Үйлдвэр, тээврээс болсон саатлыг нөгөө тал хариуцахгүй гэжээ",
      explain: `Бараа хоцорч, эсвэл огт ирэхгүй бол учирсан хохирлоо нэхэхэд хэцүү болно. Хуулиар бол өөрөөр тохироогүй үед барааг өөр газраас авч өгөх тал түүнийгээ авч чадаагүйгийн хариуцлагыг өөрөө хүлээнэ. ${STANDARD}`,
      advice: "Хамгийн ихдээ хэдэн хоног саатаж болохыг, түүнээс хэтэрвэл та болиод мөнгөө бүтнээр нь буцааж авахыг бичүүлээрэй.",
      text: (_, c) => `Үйлдвэр, тээвэр, гаалиас болж бараа хоцрох бол ${c.B.n} ${c.A.d} нэн даруй мэдэгдэнэ. Саатал 30 хоногоос хэтэрвэл ${c.A.n} гэрээнээс татгалзаж болох бөгөөд ${c.B.n} төлсөн мөнгийг 10 хоногийн дотор бүтнээр нь буцаана.`,
      law: ["219.6", "202.2.12"],
    },
  ],
};

/** Ерөнхий дүрэм «таны төлөх дүн өснө» гэж хоёр талд адилхан хэлдэг; худалдагч төлдөггүй тул талаар нь салгав */
export const FOREIGN: Topic = {
  ...CURRENCY,
  rules: CURRENCY.rules!.map((r) => ({
    ...r,
    explain: (_, c) =>
      `Монголбанкны зөвшөөрөлгүйгээр бараа, ажил, үйлчилгээний үнийг гадаад валютаар тогтоох, төлөхийг хуулиар хориглосон. ${c.me === "a" ? "Ханш өсвөл таны төлөх дүн ч өснө." : "Ханшаас болж хэдэн төгрөг авах дээр маргаан ч гарч болзошгүй."}`,
  })),
};

/** Болих, цуцлах үед төлөх мөнгө. Ийм заалт `penalty` биш, `locked`-д ордог тул 50 хувийн хязгаарыг энд шалгана */
export const LEAVE_RATE: Field = { id: "rate", kind: "percent", label: "Хэдэн хувь", ask: "the fee or fine for giving up or leaving as a percentage; empty if none is stated" };
export const COSTLY: Rule = {
  id: "over",
  level: "care",
  when: (f) => f.is("how", "pay") && (f.num("rate") ?? 0) > 50,
  title: "Болих үеийн төлбөр 50 хувиас их байна",
  explain: (f) =>
    `Гэрээнд ${percent(String(f.num("rate")))} хувь гэж бичсэн. Хэрэв энэ нь торгууль бол нийт дүн нь гүйцэтгээгүй үүргийн үнийн дүнгийн 50 хувиас хэтэрч болохгүй, илт их бол шүүх багасгаж болно гэж хуульд заасан.`,
  advice: (f) => (f.mine() ? "Хувийг нь багасгуулаарай, эсвэл зөвхөн баримттай зардлыг төлөхөөр солиулаарай." : "Ийм их төлбөрийг нэхэхэд маргаан гарна. Хувийг нь багасгаарай."),
  text: (f, c) =>
    `${f.is("who", "both") ? "Аль нэг тал" : f.is("who", "b") ? c.B.N : c.A.N} нөгөө талынхаа буруугүйгээр гэрээнээс татгалзсан бол нөгөө талын баримтаар нотолсон зардлыг төлнө.`,
  law: ["232.4", "232.8"],
};
