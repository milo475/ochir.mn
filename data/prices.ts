/**
 * Үнэ — НЭГ ЭХ СУРВАЛЖ. Хүргэлт, вэбийн картууд, /pricing, FAQ (JSON-LD),
 * /terms бүгд эндээс уншина. Үнэ өөрчлөгдвөл зөвхөн энд засна
 * (хүргэлт: Ochir систем — Тохиргоо → Хүргэлтийн үнэ-тэй тааруулна).
 * 2026-12-03: Plus / Pro / Max гэсэн багцыг болиулж, нэг хүргэлтийн нэг үнэ болгосон.
 * 2026-12-03: вэб сайт & систем — зөвхөн сарын төлбөр (хийлгэх нэг удаагийн үнийг харуулахгүй).
 */
export const DELIVERY_PRICE = 7000;

/** Вэб сайт & систем — сар бүр авах төлбөр */
export const WEB_MONTHLY = {
  landing: 50000,
  shop: 200000,
  system: 400000,
} as const;

/** Давтан хүргэлт — дэлгүүрийн сарын төлбөр (2026-12-04) */
export const SUBSCRIPTION_MONTHLY = 69900;

/** Хүргэлтийн апп — жолоочийн тоогоор сарын төлбөр (2026-12-11; Ochir систем — fleet-plans.ts-тэй тааруулна) */
export const FLEET_MONTHLY = {
  upTo5: 200000,
  upTo15: 350000,
} as const;

/** 7000 → "7 000₮" — мянгатын зай нь тасрахгүй зай (U+00A0): үнэ хоёр мөрөнд хуваагдахгүй */
export function tg(n: number): string {
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}₮`;
}

/** Бэлэн мөрүүд */
export const PRICE = {
  /** Нэг хүргэлтийн үнэ — "7 000₮" */
  delivery: tg(DELIVERY_PRICE),
  /** Вэбийн сарын төлбөр — "50 000₮" (нэгжгүй; "/ сар"-ыг хэрэглэх газар нь нэмнэ) */
  web: {
    landing: tg(WEB_MONTHLY.landing),
    shop: tg(WEB_MONTHLY.shop),
    system: tg(WEB_MONTHLY.system),
  },
  /** Давтан хүргэлтийн сарын төлбөр — "69 900₮" (нэгжгүй) */
  subscription: tg(SUBSCRIPTION_MONTHLY),
  /** Хүргэлтийн аппын сарын төлбөр — "200 000₮" (нэгжгүй) */
  fleet: {
    upTo5: tg(FLEET_MONTHLY.upTo5),
    upTo15: tg(FLEET_MONTHLY.upTo15),
  },
} as const;
