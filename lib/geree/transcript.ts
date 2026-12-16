import type { TranscribeResult } from "@/lib/geree/ai";

/**
 * Гэрээний уншилтын шалгалт — гэрээ шалгагч (lib/geree/service.ts) ба «Гэрээ хийсэн» хаалга (lib/gomdol/service.ts)
 * хоёуланд: монгол хэл, гэрээ мөн эсэх, уншигдахгүй хэсгийн хувь.
 */

const MAX_UNREADABLE = 0.15;
const MIN_WORDS = 20;

export type Problem = "language" | "notContract" | "unreadable" | "filesGone";
export const PROBLEM: Record<Problem, { ask: string; short: string }> = {
  language: {
    ask: "Гэрээний текст монгол хэл дээр биш байна. Одоогоор зөвхөн монгол хэлээрх гэрээ шалгана — монгол хувилбарыг нь оруулна уу.",
    short: "монгол хэл дээр биш",
  },
  notContract: {
    ask: "Оруулсан хуудсууд гэрээ биш юм шиг байна. Гэрээний хуудсуудаа дахин оруулна уу.",
    short: "гэрээ биш",
  },
  unreadable: {
    ask: "Зарим хэсэг тод уншигдсангүй. Гэрэлтэй газар, хуудсыг бүтнээр нь, тод зураг авч дахин оруулна уу.",
    short: "тод уншигдахгүй",
  },
  filesGone: {
    ask: "Файл хадгалах хугацаа дууссан тул гэрээгээ дахин оруулна уу.",
    short: "файл устсан",
  },
};
export const failedAfterReupload = (p: Problem) =>
  `Дахин оруулсан хуудсуудыг ч шалгаж чадсангүй (${PROBLEM[p].short}). Төлбөрөө буцаалгахын тулд бидэнтэй холбогдоно уу.`;

export function transcriptProblem(t: TranscribeResult): Problem | null {
  if (t.language !== "mn") return "language";
  if (!t.isContract) return "notContract";
  const words = t.pages.reduce((n, p) => n + p.text.split(/\s+/).filter(Boolean).length, 0);
  const unreadable = t.pages.reduce((n, p) => n + p.unreadable, 0);
  if (words < MIN_WORDS || unreadable / words > MAX_UNREADABLE) return "unreadable";
  return null;
}
