import { subscriptionJoinUrl } from "@/lib/site";
import { PRICE } from "./prices";

/**
 * Үйлчилгээ, багцын мэдээлэл. Үнийг `priceFrom` талбарт "дүн / нэгж" хэлбэрээр бичнэ
 * (жишээ: "7 000₮ / 1 хүргэлт", "50 000₮ / сар"). `null` үед "Үнийн санал" гэж харагдана.
 */

export type ServiceSlug = "delivery" | "subscription" | "web" | "automation";

export interface Package {
  id: string;
  service: ServiceSlug;
  name: string;
  tagline: string;
  features: string[];
  /** Дээд багцын жагсаалтын эхний мөр — "Чат ботын бүх боломж, дээр нь:" */
  includes?: string;
  /** Үнэ ("дүн / нэгж"); null бол үнийн санал авна */
  priceFrom: string | null;
  /** Үнийн доорх жижиг тайлбар */
  priceNote?: string;
  highlight?: boolean;
  /** Картын товч: захиалгын хүсэлтийн оронд өөр газар (жишээ нь өөрөө бүртгүүлэх) */
  cta?: { href: string; label: string };
}

export interface Service {
  slug: ServiceSlug;
  title: string;
  short: string;
  description: string;
  seoDescription: string;
  benefits: { title: string; text: string }[];
  steps: string[];
  /** Алхмуудын хэсгийн гарчиг (анхдагч: "Хэрхэн хэрэгжүүлэх вэ") */
  stepsTitle?: string;
  /** Алхмуудын доорх жижиг тэмдэглэл */
  stepsNote?: string;
}

export const services: Service[] = [
  {
    slug: "delivery",
    title: "Хүргэлт",
    short: "Захиалгыг тань хот дотор хурдан, найдвартай хүргэж, хүргэлт бүрийн статус, тайланг тань өгнө.",
    description:
      "Онлайн дэлгүүр, жижиг бизнест зориулсан хүргэлтийн үйлчилгээ. Төлбөр нь баталгаажсан захиалгаа бидэнд дамжуулахад л хангалттай — дэлгүүрээс авах, хот дотор хүргэх, статусыг шинэчлэх, тайлан өгөхийг бид хариуцна.",
    seoDescription:
      "Улаанбаатар хот доторх онлайн дэлгүүрийн хүргэлт: Ochir систем, хүргэлт бүрийн статус, тайлан, SMS мэдэгдэл.",
    benefits: [
      { title: "Хот дотор хүргэлт", text: "Улаанбаатарын бүх дүүрэгт мотоциклтэй хүргэлтийн ажилтнууд." },
      { title: "Хүргэлт бүрийн тайлан", text: "Хүргэгдсэн, хойшилсон захиалга бүрийг 7 хоног бүр — Баасан гарагт тайлагнана." },
      { title: "Ил тод хяналт", text: "Захиалга бүрийн явцыг Ochir системээс харж, харилцагчдаа мэдэгдэнэ." },
    ],
    steps: [
      "Харилцагч тань танаас захиалж, төлбөрөө төлнө",
      "Та захиалгыг манай системд оруулна (эсвэл чатаар илгээнэ)",
      "Бид хот дотор хүргэж, статусыг нь шинэчилнэ",
      "Өдөр/долоо хоног бүр хүргэлтийн тайлан авна",
    ],
    stepsTitle: "Хэрхэн ажилладаг",
    stepsNote: "Бид бэлэн мөнгө цуглуулдаггүй — төлбөр таны болон харилцагчийн хооронд шууд явагдана.",
  },
  {
    slug: "subscription",
    title: "Давтан хүргэлт",
    short: "Сар бүр авдаг барааг тань худалдан авагч нэг удаа бүртгүүлээд, хүргэлт бүрийн өмнө SMS-ээр төлж авдаг болно.",
    description:
      "Муурны хоол, живх, ус гэх мэт сар бүр авдаг барааг худалдан авагч тань нэг удаа бүртгүүлнэ. Хүргэлт бүрийн өмнө түүнд SMS-ээр QPay-ийн төлбөрийн линк очно — төлсөн бол хүргэнэ, хүсэхгүй бол тэр удаагаа алгасна. Мөнгө шууд таны QPay-д орно.",
    seoDescription:
      "Онлайн дэлгүүрийн давтан хүргэлт (subscription): худалдан авагч нэг удаа бүртгүүлж, хүргэлт бүрийн өмнө SMS-ээр QPay-ээр төлнө. Мөнгө шууд дэлгүүрийн QPay-д.",
    benefits: [
      { title: "Тогтмол орлого", text: "Худалдан авагч тань сар бүр өөрөө буцаж ирнэ — дахин дахин бичиж сануулах шаардлагагүй." },
      { title: "Мөнгө шууд танд", text: "Төлбөр QPay-ээр шууд таны дансанд орно." },
      { title: "Хүргэлт сонгоно", text: "Ochir-оор хүргүүлэх эсвэл өөрийн хүргэлтээр хүргэх — та сонгоно." },
    ],
    steps: [
      "Бид дэлгүүрийн тань бүртгэлийн линкийг нээнэ",
      "Худалдан авагч нэг удаа бүртгүүлнэ",
      "Хүргэлт бүрийн өмнө SMS-ээр төлбөрийн линк очно",
      "Төлсөн захиалгыг хүргэнэ",
    ],
    stepsTitle: "Хэрхэн ажилладаг",
  },
  {
    slug: "web",
    title: "Вэб сайт & систем",
    short: "Landing хуудаснаас эхлээд QPay-тэй онлайн дэлгүүр, дотоод систем хүртэл бүтээнэ.",
    description:
      "Бизнесээ онлайнд гаргах, борлуулалтаа нэмэх, дотоод ажлаа цэгцлэх вэб шийдлүүд. Гар утсанд тохирсон, хурдан ачаалдаг, өөрөө удирдахад амар.",
    seoDescription:
      "Landing хуудас, QPay холболттой онлайн дэлгүүр, захиалга/агуулах/тайлангийн дотоод систем хийнэ.",
    benefits: [
      { title: "Гар утсанд төгс", text: "Харилцагчдын ихэнх нь утсаар орж ирдэг — бид mobile-first бүтээнэ." },
      { title: "QPay холболт", text: "Онлайн төлбөрийг шууд хүлээн авч, захиалга автоматаар баталгаажна." },
      { title: "Өөрөө удирдана", text: "Бараа, үнэ, захиалгаа админ самбараас хялбар засна." },
    ],
    steps: [
      "Бизнесийн хэрэгцээг тодорхойлно",
      "Дизайн, бүтцийг баталгаажуулна",
      "Хөгжүүлж, туршина",
      "Нээлт хийж, сургалт өгнө",
    ],
  },
  {
    slug: "automation",
    title: "AI автоматжуулалт",
    short: "FB/IG чатбот, чатаас ирсэн захиалгыг бүртгэх роботыг таны хуудсанд тохируулж хийж өгнө.",
    description:
      "Messenger, Instagram-аар ирэх асуулт, захиалгад 24/7 хариулж, захиалгыг Google Sheet эсвэл таны системд бүртгэдэг чатботыг таны бизнест тохируулж хийж өгнө. Гар ажил багасч, захиалга алдагдахгүй.",
    seoDescription:
      "Facebook, Instagram messenger чатбот ба чатаас захиалга бүртгэх AI роботыг таны хуудсанд тохируулж хийж өгнө.",
    benefits: [
      { title: "24/7 хариулт", text: "Шөнө ч бай, амралтын өдөр ч бай харилцагч хариугүй үлдэхгүй." },
      { title: "Автомат бүртгэл", text: "Чатаас нэр, утас, хаяг, барааг таньж бүртгэнэ." },
      { title: "Хүргэлттэй холбоно", text: "Бүртгэгдсэн захиалга шууд хүргэлт рүү дамжина." },
    ],
    steps: [
      "Түгээмэл асуулт, барааны мэдээллийг цуглуулна",
      "Чатбот, роботыг тохируулна",
      "Таны хуудастай холбож туршина",
      "Ажиллагааг хянаж, сайжруулна",
    ],
  },
];

export const packages: Package[] = [
  // Хүргэлт — нэг үнэ (2026-12-03: Plus/Pro/Max-ыг болиулсан). id "plus" нь хуучин захиалга, холбоостой нийцүүлэхийн тулд хэвээр
  {
    id: "plus",
    service: "delivery",
    name: "Хүргэлт",
    tagline: "Дэлгүүрээсээ хүргүүлнэ",
    features: [
      "10:00-с өмнө баталгаажсан захиалгуудаа бидэнд илгээнэ",
      "10:00–11:00-д дэлгүүрээс тань бүх барааг нэг дор авна",
      "Тухайн өдөртөө (21:00 хүртэл) хүргэнэ",
      "Нэг илгээмж 20 кг хүртэл",
      "Статус бүрийг Ochir системд шинэчилнэ",
      "7 хоног бүр тайлан",
      "Чатаар 24/7 дэмжлэг",
    ],
    priceFrom: `${PRICE.delivery} / 1 хүргэлт`,
  },
  // Давтан хүргэлт — дэлгүүрийн сарын төлбөр (2026-12-04), data/prices.ts-ийн SUBSCRIPTION_MONTHLY
  {
    id: "sub-monthly",
    service: "subscription",
    name: "Давтан хүргэлт",
    tagline: "Тогтмол худалдан авагч, тогтмол орлого",
    features: [
      "Дэлгүүрийн тань нэртэй бүртгэлийн линк",
      "Сар бүр эсвэл 14 хоног тутмын захиалга",
      "Хүргэлт бүрийн өмнө SMS-ээр төлбөрийн линк",
      "QPay — мөнгө шууд таны дансанд",
      "Алгасах, тоо өөрчлөх, зогсоохыг худалдан авагч өөрөө",
      "Ochir-оор хүргүүлэх эсвэл өөрийн хүргэлтээр хүргэх",
    ],
    priceFrom: `${PRICE.subscription} / сар`,
    priceNote: `Ochir-оор хүргүүлбэл 1 хүргэлт ${PRICE.delivery} тусдаа`,
    // Захиалгын хүсэлт биш — дэлгүүр өөрөө бүртгүүлж, QPay-ээр төлөөд шууд эхэлнэ
    cta: { href: subscriptionJoinUrl, label: "Бүртгүүлэх" },
  },
  // Вэб — зөвхөн сарын төлбөр (2026-12-03), data/prices.ts-ийн WEB_MONTHLY
  {
    id: "web-landing",
    service: "web",
    name: "Landing",
    tagline: "Хурдан эхлэх нэг хуудас",
    features: ["1 хуудастай сайт", "1–2 хоногт хүлээлгэн өгнө", "Гар утсанд тохирсон", "Хурдан ачаалдаг", "Домэйн, хостинг тохиргоо"],
    priceFrom: `${PRICE.web.landing} / сар`,
  },
  {
    id: "web-shop",
    service: "web",
    name: "Онлайн дэлгүүр",
    tagline: "Онлайнаар зарж, төлбөр авна",
    features: ["Барааны каталог, сагс, захиалга", "QPay төлбөрийн холболт", "Админ самбар", "Энгийн тайлан, статистик", "Гар утсанд тохирсон", "2–3 долоо хоногт хүлээлгэн өгнө"],
    priceFrom: `${PRICE.web.shop} / сар`,
    highlight: true,
  },
  {
    id: "web-system",
    service: "web",
    name: "Систем",
    tagline: "Дотоод ажлаа цэгцэл",
    features: ["Захиалгын систем", "Агуулахын бүртгэл", "Тайлан, статистик", "Ажилтны эрхийн тохиргоо", "QPay төлбөрийн холболт", "Админ самбар"],
    priceFrom: `${PRICE.web.system} / сар`,
  },
  // Автоматжуулалт
  {
    id: "auto-chatbot",
    service: "automation",
    name: "Чат бот",
    tagline: "Messenger-т автомат хариулт",
    features: ["FB/IG messenger автомат хариулт", "24/7 түгээмэл асуултад хариулна", "Бараа, үнийн мэдээлэл өгнө", "Оператор руу шилжүүлнэ", "Таны хуудастай холбож туршина"],
    priceFrom: null,
  },
  {
    id: "auto-robot",
    service: "automation",
    name: "Захиалгын робот",
    tagline: "Чатаас шууд бүртгэл",
    includes: "Чат ботын бүх боломж, дээр нь:",
    features: ["Чатаас захиалгыг автоматаар таньна", "Google Sheet эсвэл системд бүртгэнэ", "Хүргэлт рүү шууд дамжуулна", "Өдрийн тайлан"],
    priceFrom: null,
    highlight: true,
  },
];

export const PRICE_PLACEHOLDER = "Үнийн санал авах";

export const serviceSlugs = services.map((s) => s.slug);

export function getService(slug: string): Service | undefined {
  return services.find((s) => s.slug === slug);
}

export function packagesFor(slug: ServiceSlug): Package[] {
  return packages.filter((p) => p.service === slug);
}

/** Хуучин хүргэлтийн багцын id → шинэ (хуучин захиалга, холбоосыг дэмжинэ) */
export const LEGACY_PACKAGE_IDS: Record<string, string> = {
  "delivery-start": "plus",
};

export function getPackage(id: string): Package | undefined {
  const real = LEGACY_PACKAGE_IDS[id] ?? id;
  return packages.find((p) => p.id === real);
}

/* ------------------------------------------------------------------ */
/* /pricing — харьцуулах хүснэгт ба "Аль нь надад тохирох вэ?" сонгогч   */
/* ------------------------------------------------------------------ */

/** true = ✓, false = —, string = тухайн утга */
export type CompareCell = boolean | string;

export interface CompareRow {
  label: string;
  /** packagesFor(service)-ийн дарааллаар */
  values: CompareCell[];
}

export const compareRows: Record<ServiceSlug, CompareRow[]> = {
  // Хүргэлт нэг үнэтэй тул харьцуулах хүснэгт, сонгогч байхгүй (/pricing-д DeliveryOffer харагдана)
  delivery: [],
  // Давтан хүргэлт нэг багцтай — харьцуулах зүйлгүй
  subscription: [],
  web: [
    { label: "Хуудасны тоо", values: ["1", "Хязгааргүй", "Хэрэгцээгээр"] },
    { label: "Хүлээлгэн өгөх хугацаа", values: ["1–2 хоног", "2–3 долоо хоног", "Тохиролцоно"] },
    { label: "Гар утсанд тохирсон", values: [true, true, true] },
    { label: "Домэйн, хостинг тохиргоо", values: [true, true, true] },
    { label: "Барааны каталог, сагс", values: [false, true, false] },
    { label: "QPay төлбөрийн холболт", values: [false, true, true] },
    { label: "Админ самбар", values: [false, true, true] },
    { label: "Агуулахын бүртгэл", values: [false, false, true] },
    { label: "Тайлан, статистик", values: [false, "Энгийн", true] },
    { label: "Ажилтны эрхийн тохиргоо", values: [false, false, true] },
  ],
  automation: [
    { label: "FB/IG messenger автомат хариулт", values: [true, true] },
    { label: "24/7 түгээмэл асуултад хариулна", values: [true, true] },
    { label: "Бараа, үнийн мэдээлэл", values: [true, true] },
    { label: "Оператор руу шилжүүлэх", values: [true, true] },
    { label: "Чатаас захиалга таних", values: [false, true] },
    { label: "Google Sheets / системд бүртгэх", values: [false, true] },
    { label: "Хүргэлт рүү шууд дамжуулах", values: [false, true] },
    { label: "Өдрийн тайлан", values: [false, true] },
  ],
};

export interface PickerQuestion {
  q: string;
  /** Хариулт бүр багц (id) руу оноо нэмнэ */
  options: { label: string; scores: Record<string, number> }[];
}

export const pickerQuestions: Record<ServiceSlug, PickerQuestion[]> = {
  delivery: [],
  subscription: [],
  web: [
    {
      q: "Сайтаар юу хиймээр байна?",
      options: [
        { label: "Бизнесээ танилцуулах", scores: { "web-landing": 2 } },
        { label: "Онлайнаар зарах", scores: { "web-shop": 2 } },
        { label: "Дотоод ажлаа цэгцлэх", scores: { "web-system": 2 } },
      ],
    },
    {
      q: "Хэдэн төрлийн бараатай вэ?",
      options: [
        { label: "Цөөн / бараагүй", scores: { "web-landing": 1 } },
        { label: "20-оос олон", scores: { "web-shop": 1, "web-system": 1 } },
      ],
    },
    {
      q: "Хэдэн хүн системд ажиллах вэ?",
      options: [
        { label: "Зөвхөн би", scores: { "web-landing": 1, "web-shop": 1 } },
        { label: "Хэд хэдэн ажилтан", scores: { "web-system": 2 } },
      ],
    },
  ],
  automation: [
    {
      q: "Өдөрт хэдэн чат ирдэг вэ?",
      options: [
        { label: "30 хүртэл", scores: { "auto-chatbot": 1 } },
        { label: "30-аас дээш", scores: { "auto-robot": 1 } },
      ],
    },
    {
      q: "Захиалгаа одоо хаана бүртгэдэг вэ?",
      options: [
        { label: "Бүртгэдэггүй / дэвтэрт", scores: { "auto-chatbot": 1 } },
        { label: "Excel, Sheets-д гараар", scores: { "auto-robot": 2 } },
      ],
    },
    {
      q: "Захиалгыг хүргэлт рүү шууд дамжуулах уу?",
      options: [
        { label: "Хэрэггүй", scores: { "auto-chatbot": 1 } },
        { label: "Тийм", scores: { "auto-robot": 2 } },
      ],
    },
  ],
};
