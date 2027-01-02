/** Header, footer, гар утасны цэсийн нийтлэг навигац */
import { tg } from "@/data/prices";
import { PLAN_IDS, PLANS } from "@/lib/pass/plans";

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

/** `chat` — «AI чат» нээлттэй эсэх (CHAT_ENABLED). `pack` — багц зарж байгаа эсэх (passOpen) */
export const mainNav = (drafting: boolean, chat = false, pack = false): NavLink[] => [
  { href: "/", label: "Нүүр" },
  ...services(drafting),
  ...(chat ? [{ href: "/chat", label: "AI чат", hint: "Хуулийн асуултдаа үнэгүй хариу авах" }] : []),
  ...(pack ? [{ href: "/#bagts", label: "Багц", hint: `Бичиг, AI чат хамтдаа: ${tg(Math.min(...PLAN_IDS.map((id) => PLANS[id].priceMnt)))}-өөс` }] : []),
  { href: "/huuli", label: "Хууль", hint: "Бүх хуулийг үнэгүй уншиж, хайх" },
  { href: "/zaavar", label: "Заавар", hint: "Үнэгүй тооцоолуур, алхмууд" },
  { href: "/minii-bichig", label: "Миний бичгүүд" },
  { href: "/faq", label: "Асуулт" },
];

/** Хөлийн «Үйлчилгээ» багана */
export const serviceLinks = (drafting: boolean): NavLink[] => [{ href: "/", label: "Танд юу тохиолдов?" }, ...services(drafting)];

/** Булангийн багцын товч гарах хуудас. Чатад бичих хэсэг доод талд тогтдог бөгөөд тэнд «Багц авах» нь өөрөө бий */
export const cornerShown = (pathname: string | null): boolean => !!pathname && !/^\/(admin|huulch|chat)(\/|$)/.test(pathname);

export function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
