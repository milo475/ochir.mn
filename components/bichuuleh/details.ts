import { EMPTY_DETAILS, type Details, type Person } from "@/lib/bichuuleh/types";
import { DRAFT_TTL_MS } from "@/lib/gomdol/v2/local";

/** Бэлэн бичигт хүний өөрөө бөглөсөн нэр, хаяг, данс: зөвхөн энэ хөтөчид. Сервер рүү хэзээ ч илгээхгүй */

/** Жагсаалт (тавилга, хийх ажил) олон мөртэй */
export const EXTRA_MAX = 1500;

export function write(key: string, v: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* хувийн горим г.м. */
  }
}
export function forget(...keys: string[]): void {
  try {
    for (const k of keys) localStorage.removeItem(k);
  } catch {
    /* */
  }
}
/** Хадгалсан зүйл; бичиг нь серверээс устсан хугацаанаас (30 хоног) нэг дахин удсан бол устгана */
export function readFresh(key: string): Record<string, unknown> | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null") as { at?: number; d?: Record<string, unknown> } | null;
    if (v?.d && typeof v.at === "number" && Date.now() - v.at <= 2 * DRAFT_TTL_MS) return v.d;
    localStorage.removeItem(key);
  } catch {
    /* */
  }
  return null;
}
export const writeFresh = (key: string, d: unknown): void => write(key, { at: Date.now(), d });

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.slice(0, max) : "");
const person = (v: unknown): Person => {
  const p = (v ?? {}) as Record<string, unknown>;
  return { name: str(p.name), rd: str(p.rd, 20), address: str(p.address), phone: str(p.phone, 40) };
};
function clean(d: Record<string, unknown>): Details {
  const extra = (d.extra ?? {}) as Record<string, unknown>;
  return {
    place: str(d.place, 100),
    date: /^\d{4}-\d{2}-\d{2}$/.test(str(d.date)) ? str(d.date) : "",
    a: person(d.a),
    b: person(d.b),
    extra: Object.fromEntries(Object.entries(extra).map(([k, x]) => [k, str(x, EXTRA_MAX)])),
  };
}

export function detailsStore(prefix: string) {
  const key = (id: string) => `${prefix}:${id}`;
  return {
    /** `old` — өмнө нь линкээр нь хадгалсан байж болох нэр */
    load(id: string, old = id): Details {
      const d = readFresh(key(id)) ?? (old === id ? null : readFresh(key(old)));
      return d ? clean(d) : EMPTY_DETAILS;
    },
    save: (id: string, d: Details): void => writeFresh(key(id), d),
    forget: (...ids: string[]): void => forget(...ids.map(key)),
  };
}
