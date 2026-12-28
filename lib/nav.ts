/** Header, footer, гар утасны цэсийн нийтлэг навигац */

export interface NavLink {
  href: string;
  label: string;
  /** Утасны цэсэнд нэрийн доорх нэг мөр: хэзээ хэрэгтэй */
  hint?: string;
}

/**
 * 2026-12-19: сайт зөвхөн «Хувь хүнд» — Хүргэлт тусдаа сайт руу шилжиж, Вэб & AI хасагдсан
 * (lib/moved.ts). Нүүр = «Танд юу тохиолдов?».
 * `drafting` — «Гэрээ бичүүлэх» нээлттэй эсэх (BICHUULEH_ENABLED). Хаалттай үед цэсэнд гарахгүй.
 */
const services = (drafting: boolean): NavLink[] => [
  { href: "/services/geree", label: "Гэрээ шалгах", hint: "Гарын үсэг зурахаас өмнө" },
  ...(drafting ? [{ href: "/services/geree-bichuuleh", label: "Гэрээ бичүүлэх", hint: "Бэлэн гэрээ байхгүй үед" }] : []),
  { href: "/services/gomdol", label: "Гомдол бичих", hint: "Асуудал гарсны дараа" },
];

/** `chat` — «AI-аас асуух» нээлттэй эсэх (CHAT_ENABLED) */
export const mainNav = (drafting: boolean, chat = false): NavLink[] => [
  { href: "/", label: "Нүүр" },
  ...services(drafting),
  ...(chat ? [{ href: "/chat", label: "AI-аас асуух", hint: "Хуулийн асуултдаа үнэгүй хариу авах" }] : []),
  { href: "/minii-bichig", label: "Миний бичгүүд" },
  { href: "/faq", label: "Асуулт" },
];

/** Хөлийн «Үйлчилгээ» багана */
export const serviceLinks = (drafting: boolean): NavLink[] => [{ href: "/", label: "Танд юу тохиолдов?" }, ...services(drafting)];

export function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
