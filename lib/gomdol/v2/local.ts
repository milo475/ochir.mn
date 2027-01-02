import { EMPTY_ME, type Me } from "@/lib/gomdol/v2/docs";

/**
 * Гомдол v2 — зөвхөн хөтөчид хадгалах зүйлс: алхам алхмын ноорог (30 хоног), нэхэмжлэгчийн мэдээлэл (Me),
 * сонгосон шүүх. Сервер рүү хэзээ ч илгээгдэхгүй.
 */

/** Серверийн хадгалах хугацаатай ижил 30 хоногоос хуучин ноорогийг сэргээхгүй */
export const DRAFT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const ME_KEY = "ochir-gomdol-me";
/** Ноорог хаалга тус бүрт тусдаа («Гэрээ хийсэн» — ochir-margaan-draft); засварт token-оор */
export const wizardKey = (token?: string, door: "none" | "signed" = "none") => {
  const base = door === "signed" ? "ochir-margaan-draft" : "ochir-gomdol-v2-draft";
  return token ? `${base}:${token}` : base;
};
export const courtKey = (token: string) => `ochir-gomdol-court:${token}`;

const str = (v: unknown) => (typeof v === "string" ? v.slice(0, 300) : "");

export function loadMe(): Me {
  try {
    const v = JSON.parse(localStorage.getItem(ME_KEY) ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(Object.keys(EMPTY_ME).map((k) => [k, str(v[k])])) as unknown as Me;
  } catch {
    return { ...EMPTY_ME };
  }
}

export function saveMe(me: Me): void {
  try {
    localStorage.setItem(ME_KEY, JSON.stringify(me));
  } catch {
    /* хувийн горим г.м. */
  }
}

/** Түлхүүрийн дараалал, undefined-ээс үл хамаарсан харьцуулалт */
const canon = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(canon)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.entries(v)
            .filter(([, x]) => x !== undefined)
            .sort(([a], [b]) => (a < b ? -1 : 1))
            .map(([k, x]) => [k, canon(x)]),
        )
      : v;
const same = (a: unknown, b: unknown) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

/**
 * `initial` — маягтын анхны байдал. Түүнээс ялгаагүй ноорог нь хүний бичсэн зүйл биш тул сэргээхгүй, устгана
 * (зүгээр нээгээд гарсан хүнд «Өмнө бичсэн хариултуудыг тань сэргээлээ» гэж гарахгүй).
 */
export function readWizard<T>(key: string, initial: T, now = Date.now()): { step: number; state: T } | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null") as { at?: number; step?: number; state?: T } | null;
    if (!v || typeof v.at !== "number" || now - v.at > DRAFT_TTL_MS || !v.state || same(v.state, initial)) {
      if (v) localStorage.removeItem(key);
      return null;
    }
    return { step: typeof v.step === "number" ? v.step : 0, state: v.state };
  } catch {
    return null;
  }
}

export function writeWizard<T>(key: string, step: number, state: T): void {
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), step, state }));
  } catch {
    /* */
  }
}

/** Анхны байдлаасаа өөрчлөгдсөн бол хадгална, үгүй бол ноорогийг арилгана */
export function saveWizard<T>(key: string, step: number, state: T, initial: T): void {
  if (same(state, initial)) clearWizard(key);
  else writeWizard(key, step, state);
}

export function clearWizard(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* */
  }
}

export function loadCourt(token: string): string {
  try {
    return localStorage.getItem(courtKey(token)) ?? "";
  } catch {
    return "";
  }
}

export function saveCourt(token: string, court: string): void {
  try {
    localStorage.setItem(courtKey(token), court);
  } catch {
    /* */
  }
}
