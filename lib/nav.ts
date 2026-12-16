/** Header, footer, гар утасны цэсийн нийтлэг навигац */

export interface NavLink {
  href: string;
  label: string;
}

/**
 * Үйлчилгээний 2 бүлэг (12/12) — цэсэнд бүлэг нь нэг зүйл, бүлгийн хуудсуудын
 * дээд талд 3 таб (ServiceGroupNav). Таб бүр өөрийн хаягтай тул хуучин линк,
 * FB пост, системийн линк эвдрэхгүй. Дараа нь «Хувь хүнд» бүлэг нэмэгдэнэ.
 */
export interface ServiceGroup {
  id: "delivery" | "digital" | "personal";
  label: string;
  items: NavLink[];
}

export const serviceGroups: ServiceGroup[] = [
  {
    id: "delivery",
    label: "Хүргэлт",
    items: [
      { href: "/services/delivery", label: "Хүргэлт" },
      { href: "/services/fleet", label: "Хүргэлтийн апп" },
      { href: "/services/subscription", label: "Давтан хүргэлт" },
    ],
  },
  {
    id: "digital",
    label: "Вэб & AI",
    items: [
      { href: "/services/web", label: "Вэб сайт" },
      { href: "/services/system", label: "Систем" },
      { href: "/services/automation", label: "AI автоматжуулалт" },
    ],
  },
  {
    id: "personal",
    label: "Хувь хүнд",
    items: [
      { href: "/services/huvi-hund", label: "Танд юу тохиолдов?" },
      { href: "/services/geree", label: "Гэрээ шалгах" },
      { href: "/services/gomdol", label: "Гомдол бичих" },
    ],
  },
];

export interface MainNavItem extends NavLink {
  /** Бүлгийн цэс — эдгээр хуудсуудын аль нэг дээр идэвхтэй */
  group?: ServiceGroup;
}

export const mainNav: MainNavItem[] = [
  { href: "/", label: "Нүүр" },
  ...serviceGroups.map((g) => ({ href: g.items[0]!.href, label: g.label, group: g })),
  { href: "/pricing", label: "Үнэ" },
  { href: "/faq", label: "Асуулт" },
];

export function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Цэсийн зүйл идэвхтэй эсэх — бүлэг бол бүлгийн аль ч хуудас дээр */
export function isNavActive(pathname: string | null, item: MainNavItem): boolean {
  return item.group ? item.group.items.some((i) => isActive(pathname, i.href)) : isActive(pathname, item.href);
}

/** Энэ хаяг аль бүлгийнх вэ */
export function groupOf(pathname: string | null): ServiceGroup | undefined {
  return serviceGroups.find((g) => g.items.some((i) => isActive(pathname, i.href)));
}
