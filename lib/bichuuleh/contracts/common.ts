import { addMonths } from "@/lib/bichuuleh/text";
import type { BuildContext, DraftQuestion, SectionSource } from "@/lib/bichuuleh/types";

/** Бүх гэрээнд ижил асуулт, заалт, жагсаалт — нэг газраас засна */

export const YES = "Тийм";
export const NO = "Үгүй";
export const YES_NO = [YES, NO] as const;

export const num = (c: BuildContext, id: string) => Number(c.get(id));

/** Алданги: хуулийн дээд хэмжээ хоногт 0,5 хувь (232.6) */
export const penaltyQuestions = (label: string, help: string): DraftQuestion[] => [
  { id: "penalty", label, short: "Алданги", kind: "yesno", options: YES_NO, blankAllowed: false, help: "Алданги бол хоцорсон хоног бүрд нэмж төлөх мөнгө. Гэрээнд бичээгүй бол дараа нь шаардах эрхгүй." },
  { id: "penaltyRate", label: "Алданги хоногт хэдэн хувь вэ?", short: "Хоногийн алданги", kind: "percent", min: 0.01, max: 0.5, example: "0,1", blankAllowed: false, showIf: [{ id: "penalty", is: [YES] }], help },
];

/** Гэрээний сүүлийн бүлэг. Сүүлийн хоёр заалт нь гарын үсэгтэй нэг хуудсанд хамт байна */
export const other = (): SectionSource => ({
  key: "other",
  heading: "Бусад зүйл",
  clauses: [
    { key: "change", text: "Гэрээнд нэмэлт, өөрчлөлтийг талууд бичгээр хийж, гарын үсэг зурна." },
    { key: "dispute", text: "Талууд маргаанаа эхлээд харилцан ярилцаж шийдвэрлэнэ. Тохиролцож чадахгүй бол шүүхээр шийдвэрлүүлнэ." },
    { key: "copies", text: "Энэ гэрээг хоёр хувь үйлдэж, хувь бүрд нь талууд гарын үсэг зурж, тал тус бүр нэг хувийг хадгална. Хоёр хувь адил хүчинтэй.", law: ["42.7"] },
    { key: "attachments", text: "Хавсралт нь энэ гэрээний салшгүй хэсэг байна." },
  ],
});

/** Гарын үсэг зурахаас өмнөх жагсаалтын эхлэл */
export const SIGNING = [
  "Гэрээг хоёулаа эхнээс нь дуустал уншаарай. Ойлгомжгүй зүйл байвал гарын үсэг зурахаасаа өмнө тодруулна.",
  "Хоосон зураас бүрийг бөглөөрэй. Хоосон үлдвэл дараа нь өөр тоо, нэр бичигдэх эрсдэлтэй.",
  "Нөгөө талын иргэний үнэмлэхийг үзэж, нэр, регистрийн дугаарыг нь гэрээтэй тулгаарай.",
  "Хоёр хувь хэвлээд, хувь бүрд нь хоёулаа гарын үсэг зураарай. Тус бүр нэг хувийг хадгална.",
];

/** Хүний төхөөрөмж дээр мөр мөрөөр бичсэн жагсаалт; хоосон бол гараар бөглөх мөрүүд */
export const rows = (c: BuildContext, key: string, blank: string[]): string[] => {
  const lines = (c.details.extra[key] ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  return lines.length ? lines : blank;
};

/** Дүнг n тэнцүү хуваана; үлдэгдэл сүүлийн төлөлтөд. Эхний өдөр хоосон бол өдрүүд хоосон */
export const equalParts = (total: number, n: number, first: string): { date: string; amount: number }[] => {
  const part = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => ({ date: first ? addMonths(first, i) : "", amount: i === n - 1 ? total - part * i : part }));
};
