import { tg } from "./prices";

/**
 * Нэмэлт үйлчилгээ — НЭГ ЭХ СУРВАЛЖ (үнэ, нөхцөл).
 * Багц биш: тус бүрийг дангаар нь эсвэл хүргэлтийн аль ч багцтай хослуулж авна.
 * Үнэ өөрчлөгдвөл зөвхөн ADDON_PRICE-ийг засна (сайт, /pricing, FAQ, /terms бүгд эндээс уншина).
 */
export const ADDON_PRICE = {
  cargo: {
    small: 10000,
    medium: 15000,
    large: 25000,
    /** Маш том — хамгийн бага үнэ, ачааны машин */
    xlFrom: 50000,
    /** Нэг хүсэлтэд өөр карго цэгээс нэмж авах бол цэг бүрт */
    extraPoint: 5000,
  },
  returns: { pickup: 7000, exchange: 10000 },
  packing: { standard: 1000, gift: 3000 },
  province: { handling: 8000 },
} as const;

export const addonIds = ["cargo", "returns", "packing", "province"] as const;
export type AddonId = (typeof addonIds)[number];

export interface AddonPriceRow {
  label: string;
  detail?: string;
  price: string;
}

export interface Addon {
  id: AddonId;
  title: string;
  tagline: string;
  description: string;
  /** Үнийн хүснэгтийн дээрх жижиг тайлбар */
  pricesNote?: string;
  prices: AddonPriceRow[];
  terms: string[];
  /** Захиалгын маягт, хураангуйд харагдах товч үнэ */
  priceFrom: string;
}

const P = ADDON_PRICE;

export const addons: Addon[] = [
  {
    id: "cargo",
    title: "Карго татах",
    tagline: "Карго цэгээс барааг тань татаж ирнэ",
    description:
      "Улаанбаатар доторх бүх карго цэгээс барааг тань авч, дэлгүүр эсвэл манай агуулах руу хүргэнэ. Дараалалд зогсох, зөөх ажлыг бид хариуцна.",
    pricesNote: "Жин эсвэл хэмжээний аль ихээр нь тооцно",
    prices: [
      { label: "Жижиг", detail: "20 кг хүртэл · 1–3 хайрцаг", price: tg(P.cargo.small) },
      { label: "Дунд", detail: "20–50 кг · 4–10 хайрцаг", price: tg(P.cargo.medium) },
      { label: "Том", detail: "50–100 кг · 1 м³ хүртэл", price: tg(P.cargo.large) },
      { label: "Маш том", detail: "100 кг эсвэл 1 м³-ээс их · ачааны машин", price: `${tg(P.cargo.xlFrom)}-с` },
      { label: "Нэмэлт карго цэг", detail: "нэг хүсэлтээр өөр цэгээс нэмж авбал", price: `+${tg(P.cargo.extraPoint)}` },
    ],
    terms: [
      "12:00-оос өмнө хүсвэл өдөртөө хүргэнэ",
      "Улаанбаатар доторх бүх карго цэгээс",
      "Карго компанийн тээврийн төлбөрийг дэлгүүр урьдчилан төлнө",
      "Манай хөлсийг бараа хүргэгдсэний дараа шууд төлнө",
    ],
    priceFrom: `${tg(P.cargo.small)}-с`,
  },
  {
    id: "returns",
    title: "Буцаалт, солилт",
    tagline: "Буцаалт авна, размер солино",
    description:
      "Худалдан авагчийн буцаасан барааг авч дэлгүүрт тань хүргэнэ. Солилтын үед шинэ барааг нь аваачиж өгөөд, хуучныг нь нэг дор буцааж авчирна.",
    prices: [
      { label: "Буцаалт", detail: "худалдан авагчаас авч дэлгүүрт хүргэнэ", price: tg(P.returns.pickup) },
      { label: "Солилт", detail: "шинийг нь өгч, хуучныг нь авчирна", price: tg(P.returns.exchange) },
    ],
    terms: ["Төлбөрийг дэлгүүр төлнө", "Долоо хоногийн нэхэмжлэхэд нэмэгдэнэ"],
    priceFrom: `${tg(P.returns.pickup)}-с`,
  },
  {
    id: "packing",
    title: "Савлагаа, бэлэг баглаа",
    tagline: "Захиалга бүрийг цэвэрхэн савлана",
    description: "Захиалгыг тань брэндийн уут, хайрцагт нь савлаж, хүсвэл бэлгийн баглаа хийнэ.",
    prices: [
      { label: "Энгийн савлагаа", detail: "уут, хайрцагт савлана", price: `${tg(P.packing.standard)} / захиалга` },
      { label: "Бэлэг баглаа", detail: "цаас, туузаар баглана", price: `${tg(P.packing.gift)} / захиалга` },
    ],
    terms: ["Бүх харилцагчид нээлттэй", "Савлагааны материалыг (уут, хайрцаг, цаас, тууз) дэлгүүр өгнө"],
    priceFrom: `${tg(P.packing.standard)}-с`,
  },
  {
    id: "province",
    title: "Орон нутаг руу илгээх",
    tagline: "21 аймаг руу автобус, галт тэргээр",
    description:
      "Илгээмжийг тань Улаанбаатараас авч, автобус эсвэл галт тэргээр 21 аймаг руу явуулна. Илгээсэн мэдээллийг tracking-д оруулна.",
    prices: [
      { label: "Илгээх хөлс", detail: "авч, вокзалд хүлээлгэн өгнө", price: `${tg(P.province.handling)} / илгээмж` },
      { label: "Тээврийн мөнгө", detail: "автобус, галт тэрэгний", price: "Хүлээн авагч төлнө" },
    ],
    terms: [
      "Драгон, Баянзүрх авто вокзалаас автобусаар, мөн галт тэргээр",
      "Ачааны баримтын зураг, автобусны дугаар, жолоочийн утсыг tracking-д оруулна",
      "Тээврийн мөнгийг хүлээн авагч очсон газраа төлнө",
    ],
    priceFrom: `${tg(P.province.handling)} / илгээмж`,
  },
];

export const ADDONS_FOOTNOTE =
  "Тус бүрийг дангаар нь эсвэл хүргэлтийн аль ч багцтай хослуулж авна · урьдчилгаагүй · 7 хоног бүр, Баасан гарагт нэхэмжлэх (карго татах — хүргэсний дараа шууд)";

export function getAddon(id: string): Addon | undefined {
  return addons.find((a) => a.id === id);
}
