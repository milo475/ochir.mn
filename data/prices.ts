/**
 * Хүргэлтийн үнэ — НЭГ ЭХ СУРВАЛЖ. Багцын карт, /pricing хүснэгт,
 * FAQ (JSON-LD), /terms бүгд эндээс уншина. Үнэ өөрчлөгдвөл зөвхөн
 * энд засна (Ochir систем: Тохиргоо → Хүргэлтийн үнэ-тэй тааруулна).
 */
export const DELIVERY_PRICE = {
  plus: 7000,
  pro: 9000,
  /** Max — хамгийн бага үнэ; бодит үнэ хэмжээ, давхраас хамаарна */
  maxFrom: 50000,
} as const;

/** 7000 → "7 000₮" */
export function tg(n: number): string {
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}₮`;
}

/** Бэлэн мөрүүд */
export const PRICE = {
  plus: tg(DELIVERY_PRICE.plus),
  pro: tg(DELIVERY_PRICE.pro),
  maxFrom: `${tg(DELIVERY_PRICE.maxFrom)}-с`,
  /** Хамгийн бага хүргэлтийн үнэ — "7 000₮-с" */
  deliveryFrom: `${tg(Math.min(DELIVERY_PRICE.plus, DELIVERY_PRICE.pro))}-с`,
} as const;
