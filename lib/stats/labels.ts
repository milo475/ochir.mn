import type { StatPage, StatService } from "@/lib/stats/stats";
import type { ContactKind, StatDevice, StatSource } from "@/lib/stats/visitor";

export const PAGE_LABEL: Record<StatPage, string> = {
  "/": "Нүүр",
  "/services/geree": "Гэрээ шалгах: танилцуулга",
  "/geree": "Гэрээ шалгах: маягт",
  "/geree/*": "Гэрээ шалгах: төлбөр, тайлан",
  "/services/gomdol": "Гомдол бичих: танилцуулга",
  "/gomdol": "Гэрээ хийгээгүй: маягт",
  "/margaan": "Гэрээ хийсэн: маягт",
  "/gomdol/*": "Гомдол: төлбөр, бичиг",
  "/services/geree-bichuuleh": "Гэрээ бичүүлэх: танилцуулга",
  "/geree-bichuuleh": "Гэрээ бичүүлэх: маягт",
  "/geree-bichuuleh/*": "Гэрээ бичүүлэх: төлбөр, гэрээ",
  "/zaalt": "Нэг заалт үнэгүй шалгах",
  "/chat": "AI чат",
  "/faq": "Асуулт, хариулт",
  "/minii-bichig": "Миний бичгүүд",
  "/terms": "Үйлчилгээний нөхцөл",
  "/privacy": "Нууцлалын бодлого",
};
export const SERVICE_LABEL: Record<StatService, string> = { geree: "Гэрээ шалгах", margaan: "Гэрээ хийсэн", gomdol: "Гэрээ хийгээгүй", bichuuleh: "Гэрээ бичүүлэх" };
/** Мөнгө төлдөг бүх зүйл: маягттай үйлчилгээнүүд, бэлэн бичигт нэмж авдаг хуульчийн хяналт, AI чатын эрх */
export type PaidService = StatService | "huulch" | "pass";
export const PAID_LABEL: Record<PaidService, string> = { ...SERVICE_LABEL, huulch: "Хуульчийн хяналт", pass: "AI чатын эрх" };
export const SOURCE_LABEL: Record<StatSource, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  messenger: "Messenger",
  google: "Google",
  search: "Бусад хайлт",
  ai: "AI чат (ChatGPT г.м.)",
  tiktok: "TikTok",
  youtube: "YouTube",
  other: "Бусад сайт",
  direct: "Шууд, тодорхойгүй",
};
export const DEVICE_LABEL: Record<StatDevice, string> = { mobile: "Утас", desktop: "Компьютер", tablet: "Таблет" };
export const CONTACT_LABEL: Record<ContactKind, string> = { messenger: "Messenger", instagram: "Instagram", phone: "Утас" };
