/**
 * Шүүхийн шийдвэрийн сан (shuukh.mn, иргэний хэргийн анхан шатны шүүх). Шийдвэрийн ТЕКСТ хадгалахгүй: зарим
 * шийдвэрт хүмүүсийн нэр, хаяг нуугдаагүй үлдсэн байдаг. Зөвхөн үр дүн, дүн, баримталсан хуулийн дугаар, сэдвийн
 * тэмдэг, албан линк — хүн дэлгэрэнгүйг shuukh.mn-ээс өөрөө уншина.
 */

/**
 * granted — нэхэмжлэлийг хангасан; partial — хэсэгчлэн; dismissed — бүхэлд нь хэрэгсэхгүй болгосон;
 * settled — талууд эвлэрсэн; admitted — хариуцагч зөвшөөрсөн; withdrawn — нэхэмжлэгч татгалзсан;
 * other — программ баттай ялгаж чадаагүй (хүнд харуулахгүй, тоонд оруулахгүй)
 */
export const OUTCOMES = ["granted", "partial", "dismissed", "settled", "admitted", "withdrawn", "other"] as const;
export type Outcome = (typeof OUTCOMES)[number];

/** Сэдвийн тэмдэг — шийдвэр, гомдол хоёрыг нэг дүрмээр тэмдэглэж харьцуулна (tags.ts) */
export type CaseTag = string;

/** Жагсаалтаас олдсон, эсвэл уншсан шийдвэр */
export interface CourtDecision {
  /** shuukh.mn-ийн дугаар: /single_case/{id} */
  id: number;
  /** Маргааны төрлийн дугаарууд (shuukh.mn) */
  types: number[];
  court: string;
  number: string;
  /** 2026-05-14 */
  date: string;
  outcome: Outcome | null;
  /** Гаргуулахаар шийдсэн дүн — зөвхөн баттай уншигдсан үед */
  awardedMnt: number | null;
  /** Хэрэгсэхгүй болгосон дүн (хэсэгчлэн хангасан үед) */
  rejectedMnt: number | null;
  /** «IH-318.1», «HT-127.1» */
  laws: string[];
  tags: CaseTag[];
  /** Дээд шатны шүүхээр хянагдсан */
  appealed: boolean;
}

export const caseUrl = (id: number) => `https://shuukh.mn/single_case/${id}?id=1&court_cat=1&bb=1`;
