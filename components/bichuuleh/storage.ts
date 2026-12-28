import { DRAFT_TTL_MS } from "@/lib/gomdol/draft";
import { EMPTY_DETAILS, type Details, type Person } from "@/lib/bichuuleh/types";

/** Гэрээ бичүүлэх — зөвхөн энэ хөтөчид: нууц линкүүд, талуудын нэр, хаяг, данс. Сервер рүү хэзээ ч илгээхгүй */
export interface SavedDraft {
  id: string;
  token: string;
  type: string;
  createdAt: string;
}

const KEY = "ochir-bichuuleh";
const MAX = 20;
export const wizardKey = (token?: string) => (token ? `ochir-bichuuleh-draft:${token}` : "ochir-bichuuleh-draft");
const detailsKey = (token: string) => `ochir-bichuuleh-details:${token}`;

const write = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* хувийн горим г.м. */
  }
};

export function loadSaved(): SavedDraft[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is SavedDraft => !!x && typeof x.id === "string" && typeof x.token === "string") : [];
  } catch {
    return [];
  }
}
export const saveDraft = (c: SavedDraft): void => write(KEY, [c, ...loadSaved().filter((x) => x.id !== c.id)].slice(0, MAX));
export const tokenFor = (id: string): string | null => loadSaved().find((x) => x.id === id)?.token ?? null;

/** Гэрээг устгахад нэр, хаяг, ноорог нь хамт устна */
export function forgetDraft(id: string, token: string): void {
  write(KEY, loadSaved().filter((x) => x.id !== id));
  try {
    localStorage.removeItem(detailsKey(token));
    localStorage.removeItem(wizardKey(token));
  } catch {
    /* */
  }
}

/** Жагсаалт (тавилга, хийх ажил) олон мөртэй */
export const EXTRA_MAX = 1500;
const str = (v: unknown, max = 300) => (typeof v === "string" ? v.slice(0, max) : "");
const person = (v: unknown): Person => {
  const p = (v ?? {}) as Record<string, unknown>;
  return { name: str(p.name), rd: str(p.rd, 20), address: str(p.address), phone: str(p.phone, 40) };
};

export function loadDetails(token: string): Details {
  try {
    const v = JSON.parse(localStorage.getItem(detailsKey(token)) ?? "null") as { at?: number; d?: Record<string, unknown> } | null;
    if (!v?.d || typeof v.at !== "number" || Date.now() - v.at > 2 * DRAFT_TTL_MS) {
      localStorage.removeItem(detailsKey(token));
      return EMPTY_DETAILS;
    }
    const extra = (v.d.extra ?? {}) as Record<string, unknown>;
    return {
      place: str(v.d.place, 100),
      date: /^\d{4}-\d{2}-\d{2}$/.test(str(v.d.date)) ? str(v.d.date) : "",
      a: person(v.d.a),
      b: person(v.d.b),
      extra: Object.fromEntries(Object.entries(extra).map(([k, x]) => [k, str(x, EXTRA_MAX)])),
    };
  } catch {
    return EMPTY_DETAILS;
  }
}
export const saveDetails = (token: string, d: Details): void => write(detailsKey(token), { at: Date.now(), d });
