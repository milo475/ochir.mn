/**
 * Хүргэлтийн үнэ — НЭГ ЭХ СУРВАЛЖ. Хүргэлтийн карт, /pricing, FAQ (JSON-LD),
 * /terms бүгд эндээс уншина. Үнэ өөрчлөгдвөл зөвхөн энд засна
 * (Ochir систем: Тохиргоо → Хүргэлтийн үнэ-тэй тааруулна).
 * 2026-12-03: Plus / Pro / Max гэсэн багцыг болиулж, нэг хүргэлтийн нэг үнэ болгосон.
 */
export const DELIVERY_PRICE = 7000;

/** 7000 → "7 000₮" */
export function tg(n: number): string {
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}₮`;
}

/** Бэлэн мөрүүд */
export const PRICE = {
  /** Нэг хүргэлтийн үнэ — "7 000₮" */
  delivery: tg(DELIVERY_PRICE),
} as const;
