import type { ContactKind, StatDevice, StatSource } from "@/lib/stats/visitor";

/**
 * Хэмжилт (2026-12-19): өдөр бүрийн нийлбэр тоо — хэн болохыг (cookie, IP, төхөөрөмж) ХЭЗЭЭ Ч хадгалахгүй.
 * Хөтчөөс ирдгийг lib/stats/events.ts шалгаж түлхүүр болгоно; үүссэн/төлсөн/бичиг гарсныг үйлчилгээ өөрөө тоолно.
 * Загвар: docs/superpowers/specs/2026-12-19-hemjilt-tovch-dun-design.md, 2026-12-28-too-sambar-design.md
 */
export const STAT_PAGES = [
  "/",
  "/services/geree",
  "/geree",
  "/services/gomdol",
  "/gomdol",
  "/margaan",
  "/services/geree-bichuuleh",
  "/geree-bichuuleh",
  "/zaalt",
  "/chat",
  "/faq",
  "/minii-bichig",
  "/terms",
  "/privacy",
  // Нууц линктэй хуудсууд (төлбөр, бэлэн бичиг) — token, дугаарыг ХЭЗЭЭ Ч илгээхгүй, зөвхөн энэ нэрээр
  "/geree/*",
  "/gomdol/*",
  "/geree-bichuuleh/*",
] as const;
/** Гүйлгэсэн гүнийг хэмжих хуудсууд — маягттай хуудсанд алхмыг нь хэмждэг */
export const DEPTH_PAGES = ["/", "/services/geree", "/services/gomdol", "/services/geree-bichuuleh", "/faq"] as const;
export const DEPTHS = [25, 50, 75, 100] as const;
export const STAT_SERVICES = ["geree", "margaan", "gomdol", "bichuuleh"] as const;
export const STAT_STEPS = ["start", "created", "paid", "done"] as const;

export type StatPage = (typeof STAT_PAGES)[number];
export type StatService = (typeof STAT_SERVICES)[number];
export type StatStep = (typeof STAT_STEPS)[number];
export type StatKey =
  | `view:${StatPage}`
  | `${StatService}:${StatStep}`
  /** Зочлолтын эхний хуудас */
  | `entry:${StatPage}`
  /** Хуудаснаас хуудас руу. «A>A» — дахин ачаалсан, шинэ цонхонд нээсэн: гарсан тоог өөрчлөхгүй */
  | `go:${StatPage}>${StatPage}`
  | `src:${StatSource}`
  /** Энэ эх сурвалжаас ирээд маягт эхэлсэн */
  | `srcstart:${StatSource}`
  | `dev:${StatDevice}`
  /** Зочлолт эхэлсэн цаг (Улаанбаатар), 00–23 */
  | `hour:${string}`
  /** Сонгосон төрөл: «gomdol:shop» */
  | `pick:${StatService}:${string}`
  /** Маягтын алхам: хүрсэн, цааш давсан, алдаа гарч зогссон */
  | `${"reach" | "pass" | "block"}:${StatService}:${string}`
  | `depth:${StatPage}:${number}`
  | `contact:${ContactKind}`
  | `contactat:${StatPage}`
  /** Асуулт хуудсанд хайсан үг: хариу олдсон, олдоогүй */
  | `search:${string}`
  | `miss:${string}`
  /** Нээж уншсан асуулт */
  | `faq:${string}`
  /** Нэг заалтын үнэгүй шалгалт: AI дуудсан, хариу гарсан, өдрийн хязгаарт тулсан */
  | "zaalt:asked"
  | "zaalt:done"
  | "zaalt:full"
  /** AI чатын хуулийн асуулт: мөн адил */
  | "chat:asked"
  | "chat:done"
  | "chat:full"
  /** AI чатын бүх мессеж */
  | "talk:asked"
  | "talk:full"
  /** Эрх авсан хүмүүсийн хуулийн асуулт, бүх мессеж */
  | "pass:asked"
  | "passtalk:asked"
  | "passtalk:full"
  /** Хязгаарт тулж тоологдоогүй хаягийн тоо (хаяг нь хадгалагдахгүй) */
  | "drop:limit";

export type StatRow = { day: string; key: StatKey; count: number };

/** Анх тоолсон өдөр: `view` — хуудас, эхэлсэн, төлсөн; `entry` — 2026-12-28-нд нэмсэн бүх хэмжилт */
export interface StatsSince {
  view: string | null;
  entry: string | null;
}

export interface StatsStore {
  bump(key: StatKey, day: string): Promise<void>;
  /** Нэг үйлдлийн хэд хэдэн тоо — бүгд нэмэгдэнэ, эсвэл нэг нь ч нэмэгдэхгүй */
  bumpMany(keys: StatKey[], day: string): Promise<void>;
  range(fromDay: string, toDay: string): Promise<StatRow[]>;
  since(): Promise<StatsSince>;
  /** Хайсан үгсийг (хүний бичсэн текст) `beforeDay`-ээс өмнөхийг устгана */
  pruneSearches(beforeDay: string): Promise<void>;
}

/** Хайсан үгийг хадгалах хоног — нууцлалын бодлогод амласан */
export const SEARCH_KEEP_DAYS = 90;

const CLIENT_KEYS: ReadonlySet<string> = new Set([...STAT_PAGES.map((p) => `view:${p}`), ...STAT_SERVICES.map((s) => `${s}:start`)]);

/** Хуучин хуудас нээлттэй байгаа хөтчийн илгээдэг хэлбэр `{k}`. Төлсөн г.м.-ийг хуурамчаар илгээж болохгүй */
export function isClientKey(k: unknown): k is StatKey {
  return typeof k === "string" && CLIENT_KEYS.has(k);
}

const UB_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" });

/** Улаанбаатарын цагаар YYYY-MM-DD */
export function statDay(at: Date): string {
  return UB_DAY.format(at);
}

const UB_HOUR = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ulaanbaatar", hour: "2-digit", hourCycle: "h23" });

/** Улаанбаатарын цаг, «00»–«23» */
export function statHour(at: Date): string {
  return UB_HOUR.format(at);
}

/** Замыг тоолох хуудас болгоно: token, дугаарыг `*` болгож, админ, байхгүй хуудсыг үл тооно */
export function statPage(pathname: string): StatPage | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const known = STAT_PAGES.find((p) => p === path && !p.endsWith("/*"));
  if (known) return known;
  const priv = /^\/(geree|gomdol|geree-bichuuleh)\/[^/]/.exec(path)?.[1];
  return priv ? (`/${priv}/*` as StatPage) : null;
}

/** Локал болон тестэд */
export function memoryStats(): StatsStore {
  const m = new Map<string, StatRow>();
  const add = (key: StatKey, day: string) => {
    const id = `${day}|${key}`;
    const row = m.get(id);
    if (row) row.count += 1;
    else m.set(id, { day, key, count: 1 });
  };
  const first = (prefix: string) => [...m.values()].filter((r) => r.key.startsWith(prefix)).map((r) => r.day).sort()[0] ?? null;
  return {
    async bump(key, day) {
      add(key, day);
    },
    async bumpMany(keys, day) {
      for (const k of new Set(keys)) add(k, day);
    },
    async since() {
      return { view: first("view:"), entry: first("entry:") };
    },
    async pruneSearches(beforeDay) {
      for (const [id, r] of m) if (r.day < beforeDay && /^(search|miss):/.test(r.key)) m.delete(id);
    },
    async range(fromDay, toDay) {
      return [...m.values()].filter((r) => r.day >= fromDay && r.day <= toDay).map((r) => ({ ...r }));
    },
  };
}

/** Хуучин хайлтын үгсийг устгана (instrumentation.ts-ийн цэвэрлэгээ) */
export const pruneSearches = (stats: StatsStore, now: Date): Promise<void> => stats.pruneSearches(statDay(new Date(now.getTime() - SEARCH_KEEP_DAYS * 86_400_000)));

/** Тоолуурын алдаа (DB г.м.) үйлчилгээний урсгалыг хэзээ ч зогсоохгүй */
export async function bumpSafe(stats: StatsStore | undefined, key: StatKey, at: Date): Promise<void> {
  if (!stats) return;
  try {
    await stats.bump(key, statDay(at));
  } catch {
    /* хэмжилт алгасна */
  }
}
