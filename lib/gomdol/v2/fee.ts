import { parseMoney } from "@/lib/gomdol/v2/money";

/**
 * Улсын тэмдэгтийн хураамж — шүүхэд нэхэмжлэл гаргах (Улсын тэмдэгтийн хураамжийн тухай хуулийн 7.1.1, 7.1.2).
 * legalinfo.mn (lawId 515, «Эрх зүйн акт»)-ээс 2026-12-16-нд уншиж шалгасан. Хууль өөрчлөгдвөл энд шинэчилнэ.
 * Тайланд «тооцоо» гэж, эх сурвалж, шалгасан огноотой нь харуулна — шүүх 58.1, 41.2-оор өөрөөр тогтоож болно.
 */

export const FEE_SOURCE = {
  law: "Улсын тэмдэгтийн хураамжийн тухай хууль",
  paragraph: "7.1.1",
  url: "https://legalinfo.mn/mn/detail?lawId=515",
  checked: "2026-12-16",
} as const;

/** 7.1.2 — эд хөрөнгийн бус, түүнчлэн үнэлэх боломжгүй нэхэмжлэл */
export const NON_PROPERTY_FEE_MNT = 70200;

/** [дээд хязгаар, суурь дүн, давсан хэсгийн хувь, доод хязгаар] */
const TABLE: [number, number, number, number][] = [
  [130000, 4550, 0, 0],
  [650000, 4550, 0.03, 130000],
  [1300000, 20150, 0.024, 650000],
  [13000000, 35750, 0.016, 1300000],
  [Infinity, 222950, 0.005, 13000000],
];

/** Эд хөрөнгийн чанартай нэхэмжлэлийн хураамж (бүхэл төгрөгөөр тойруулна) */
export function courtFeeMnt(valueMnt: number): number {
  if (!Number.isInteger(valueMnt) || valueMnt < 0) throw new RangeError("value");
  const [, base, rate, from] = TABLE.find(([max]) => valueMnt <= max)!;
  return Math.round(base + (valueMnt - from) * rate);
}

/** Их наядаас дээш бол бичихдээ алдсан гэж үзнэ */
const MAX_VALUE = 1_000_000_000_000;

/** Нүүрний тооцоолуур: бичсэн дүнгээс хураамж; дүн биш, тэг, хэт том бол null */
export function feeEstimate(raw: string): { valueMnt: number; feeMnt: number } | null {
  const valueMnt = parseMoney(raw);
  if (!valueMnt || valueMnt > MAX_VALUE) return null;
  return { valueMnt, feeMnt: courtFeeMnt(valueMnt) };
}
