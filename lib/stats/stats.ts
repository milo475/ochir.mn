/**
 * Хэмжилт (2026-12-19): өдөр бүрийн нийлбэр тоо — хэн болохыг (cookie, IP, төхөөрөмж) ХЭЗЭЭ Ч хадгалахгүй.
 * Хөтөч зөвхөн «нээсэн» (`view:*`), «эхэлсэн» (`*:start`)-ийг илгээнэ; үүссэн/төлсөн/бичиг гарсныг
 * үйлчилгээ өөрөө тоолно. Загвар: docs/superpowers/specs/2026-12-19-hemjilt-tovch-dun-design.md
 */
export const STAT_PAGES = ["/", "/services/geree", "/geree", "/services/gomdol", "/gomdol", "/margaan", "/services/geree-bichuuleh", "/geree-bichuuleh"] as const;
export const STAT_SERVICES = ["geree", "margaan", "gomdol", "bichuuleh"] as const;
export const STAT_STEPS = ["start", "created", "paid", "done"] as const;

export type StatPage = (typeof STAT_PAGES)[number];
export type StatService = (typeof STAT_SERVICES)[number];
export type StatStep = (typeof STAT_STEPS)[number];
export type StatKey = `view:${StatPage}` | `${StatService}:${StatStep}`;

export type StatRow = { day: string; key: StatKey; count: number };

export interface StatsStore {
  bump(key: StatKey, day: string): Promise<void>;
  range(fromDay: string, toDay: string): Promise<StatRow[]>;
}

const CLIENT_KEYS: ReadonlySet<string> = new Set([...STAT_PAGES.map((p) => `view:${p}`), ...STAT_SERVICES.map((s) => `${s}:start`)]);

/** Хөтчөөс хүлээн авах түлхүүр — зөвхөн хуудас нээсэн, үйлчилгээ эхэлсэн (төлсөн г.м.-ийг хуурамчаар илгээж болохгүй) */
export function isClientKey(k: unknown): k is StatKey {
  return typeof k === "string" && CLIENT_KEYS.has(k);
}

const UB_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ulaanbaatar" });

/** Улаанбаатарын цагаар YYYY-MM-DD */
export function statDay(at: Date): string {
  return UB_DAY.format(at);
}

/** Локал болон тестэд */
export function memoryStats(): StatsStore {
  const m = new Map<string, StatRow>();
  return {
    async bump(key, day) {
      const id = `${day}|${key}`;
      const row = m.get(id);
      if (row) row.count += 1;
      else m.set(id, { day, key, count: 1 });
    },
    async range(fromDay, toDay) {
      return [...m.values()].filter((r) => r.day >= fromDay && r.day <= toDay).map((r) => ({ ...r }));
    },
  };
}

/** Тоолуурын алдаа (DB г.м.) үйлчилгээний урсгалыг хэзээ ч зогсоохгүй */
export async function bumpSafe(stats: StatsStore | undefined, key: StatKey, at: Date): Promise<void> {
  if (!stats) return;
  try {
    await stats.bump(key, statDay(at));
  } catch {
    /* хэмжилт алгасна */
  }
}
