/** Header, footer, гар утасны цэсийн нийтлэг навигац */

export interface NavLink {
  href: string;
  label: string;
  /** Утасны цэсэнд нэрийн доорх нэг мөр: хэзээ хэрэгтэй */
  hint?: string;
}

/**
 * 2026-12-19: сайт зөвхөн «Хувь хүнд» — Хүргэлт тусдаа сайт руу шилжиж, Вэб & AI хасагдсан
 * (lib/moved.ts). Нүүр = «Танд юу тохиолдов?» (3 хаалга).
 */
export const mainNav: NavLink[] = [
  { href: "/", label: "Нүүр" },
  { href: "/services/geree", label: "Гэрээ шалгах", hint: "Гарын үсэг зурахаас өмнө" },
  { href: "/services/gomdol", label: "Гомдол бичих", hint: "Асуудал гарсны дараа" },
  { href: "/minii-bichig", label: "Миний бичгүүд" },
  { href: "/faq", label: "Асуулт" },
];

/** Хөлийн «Үйлчилгээ» багана */
export const serviceLinks: NavLink[] = [
  { href: "/", label: "Танд юу тохиолдов?" },
  { href: "/services/geree", label: "Гэрээ шалгах" },
  { href: "/services/gomdol", label: "Гомдол бичих" },
];

export function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
