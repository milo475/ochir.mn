import type { VerifiedLawRef } from "@/lib/geree/types";
import type { Me } from "@/lib/gomdol/v2/docs";
import type { ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";

/**
 * Танилцуулгын жишээ нэхэмжлэл — зохиомол хүн (Б.Сарангэрэл), дэлгүүр (Гэрэлт Электроникс ХХК). 2026-12-16-нд
 * production-д бодит AI-аар бичүүлсэн туршилтын үр дүнгээс авсан; ишлэлүүд legalinfo.mn-ийн тексттэй тулгагдсан.
 */

const law = (lawTitle: string, articleNumber: string, num: string, text: string, lawId: string): VerifiedLawRef => ({
  articleId: `${lawTitle === "Иргэний хууль" ? "IH" : "HEHT"}-${articleNumber}`,
  lawTitle,
  articleNumber,
  articleTitle: "",
  paragraphs: [{ num, text, notes: [] }],
  sourceUrl: `https://legalinfo.mn/mn/detail?lawId=${lawId}`,
});

const Q1 = "хэрэв баталгаат хугацааны дотор гол доголдлыг илрүүлсэн бол худалдан авагчид эрсдэл шилжих үед уг доголдол байсан гэж үзнэ";
const Q2 = "Чанарын шаардлага хангаагүй бараа борлуулсан тохиолдолд хэрэглэгчийн шаардлагаар түүнийг буцаан авч үнийг хэрэглэгчид олгоно";

export const SAMPLE_V2_INPUT: ComplaintInputV2 = {
  v: 2,
  door: "none",
  type: "shop",
  party: { name: "Гэрэлт Электроникс ХХК", kind: "org", district: "Баянзүрх", address: "Баянзүрх дүүрэг, 26-р хороо, Энхтайвны өргөн чөлөө 50", regNo: "", phone: "" },
  answers: {},
  evidence: ["Төлбөрийн баримт (е-баримт)", "Баталгаат хуудас", "Барааны зураг, видео"],
  evidenceOther: "",
  demands: [{ id: "refund", amount: 450000 }],
  demandOther: "",
  extra: "",
  followUps: [],
};

export const SAMPLE_V2_ME: Me = {
  surname: "Боржигин",
  parentName: "Бат",
  givenName: "Сарангэрэл",
  rd: "",
  address: "Сүхбаатар дүүрэг, 1-р хороо, 15-р байр, 42 тоот",
  phone: "9911-XXXX",
  email: "",
};

export const SAMPLE_V2_COURT = "Баянзүрх, Сүхбаатар, Чингэлтэй дүүргийн Иргэний хэргийн анхан шатны тойргийн шүүх";

export const SAMPLE_V2_RESULT: ComplaintResultV2 = {
  version: 2,
  kind: "court",
  summary: "",
  keyPoints: [],
  timeline: [],
  facts: [
    "Би 2026 оны 11 дүгээр сарын 3-нд Гэрэлт Электроникс ХХК-ийн Төв салбараас 7 кг-ын угаалгын машин худалдан авч, 450 000 төгрөгийг картаар төлсөн. Уг бараа 2027 оны 11 дүгээр сарын 3 хүртэл баталгаат хугацаатай.",
    "Худалдан авснаас хоёр долоо хоногийн дараа угаалга хийх үед машины доороос ус гоожиж эхэлсэн бөгөөд шал норсон. Энэ доголдлыг би 2026 оны 11 дүгээр сарын 17-нд анзаарсан.",
    "Би 2026 оны 11 дүгээр сарын 18-нд дэлгүүрт биечлэн хандсан. Дэлгүүрээс засварт өгөхийг хэлж, мөнгө буцаахгүй гэж хариулсан.",
  ],
  legal: [
    {
      claim: "Ус гоожиж байгаа нь гол доголдол гэж үзэгдвэл түүнийг бараа надад шилжих үед аль хэдийн байсан гэж үзнэ.",
      quote: Q1,
      paragraph: "254.7",
      law: law("Иргэний хууль", "254", "254.7", Q1, "299"),
    },
    {
      claim: "Худалдсан угаалгын машин чанарын шаардлага хангаагүй нь тогтоогдвол худалдагч барааг буцаан авч, төлсөн үнийг олгох үүрэгтэй.",
      quote: Q2,
      paragraph: "12.5",
      law: law("Хэрэглэгчийн эрхийг хамгаалах тухай хууль", "12", "12.5", Q2, "551"),
    },
  ],
  procedure: [],
  letter: { docTitle: "ШААРДЛАГА", addressee: "Гэрэлт Электроникс ХХК-д", subject: "Угаалгын машины төлсөн үнийг буцаан олгох тухай", demands: ["Угаалгын машины үнэ 450 000 төгрөгийг буцаан олгох"], deadlineDays: 10 },
  claim: {
    subject: "Барааны үнэ гаргуулах тухай",
    demands: ["Хариуцагч «Гэрэлт Электроникс ХХК»-аас угаалгын машины үнэ 450 000 төгрөг гаргуулах"],
    valueMnt: 450000,
    feeMnt: 14150,
    nonMoney: false,
  },
  district: "Баянзүрх",
  courts: null,
  evidence: {
    have: [
      { item: "Төлбөрийн баримт (е-баримт)", proves: "Угаалгын машиныг 2026 оны 11 дүгээр сарын 3-нд 450 000 төгрөгөөр худалдан авсныг харуулна." },
      { item: "Баталгаат хуудас", proves: "Бараа 2027 оны 11 дүгээр сарын 3 хүртэл баталгаат хугацаатай болохыг харуулна." },
      { item: "Барааны зураг, видео", proves: "Машины доороос ус гоожиж, шал норсон байдлыг харуулна." },
    ],
    missing: [],
  },
  attachments: ["Төлбөрийн баримт (е-баримт)", "Баталгаат хуудас", "Барааны зураг, видео", "Шаардлага хүргүүлсэн бичгийн хуулбар", "Улсын тэмдэгтийн хураамж төлсөн баримт"],
  escalation: [],
  followUps: [],
  missingInfo: [],
  dropped: { lawRefs: 0, legal: 0, escalation: 0, numbers: 0, sentences: 0, followUps: 0, evidence: 0 },
};
