import { COMPLAINT_TYPES, DEMANDS_FOR, LIMITS, type ComplaintType, type Demand } from "./types";

/**
 * Гомдлын маягтын ноорог — хуудсаа шинэчлэх (refresh), хаах үед бичсэн зүйл алга болохгүйн тулд
 * зөвхөн хүний өөрийн хөтөчид (localStorage) хадгална; сервер рүү илгээхгүй. Илгээмэгц эсвэл «Арилгах»
 * дарахад устна. Серверийн хадгалах хугацаатай ижил 30 хоногоос хуучныг сэргээхгүй.
 */
export interface DraftFields {
  type: ComplaintType;
  recipient: string;
  facts: string;
  demands: Demand[];
  demandOther: string;
  evidence: string;
}

/** localStorage-ийн хэрэгтэй хэсэг (тестэд санах ойгоор сольж болно) */
export type DraftStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const DRAFT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const KEY = "ochir-gomdol-draft";

/** Шинэ гомдол — нэг ноорог; үнэгүй засвар — гомдол (token) тус бүрт тусдаа */
export function draftKey(token?: string): string {
  return token ? `${KEY}:${token}` : KEY;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

const isEmpty = (f: DraftFields) =>
  !f.recipient.trim() && !f.facts.trim() && f.demands.length === 0 && !f.demandOther.trim() && !f.evidence.trim();

export function readDraft(store: DraftStore, key: string, now = Date.now()): DraftFields | null {
  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    const v = JSON.parse(raw) as Record<string, unknown>;
    const type = v.type as ComplaintType;
    if (!COMPLAINT_TYPES.includes(type) || typeof v.savedAt !== "number") return null;
    if (now - v.savedAt > DRAFT_TTL_MS) {
      store.removeItem(key);
      return null;
    }
    const allowed = DEMANDS_FOR[type];
    // Тухайн төрөлд байгаа шаардлагууд л, сонгосон дарааллаар, давхардалгүй
    const demands = Array.isArray(v.demands)
      ? [...new Set((v.demands as unknown[]).filter((x): x is Demand => allowed.includes(x as Demand)))]
      : [];
    const d: DraftFields = {
      type,
      recipient: str(v.recipient, LIMITS.recipient[1]),
      facts: str(v.facts, LIMITS.facts[1]),
      demands,
      demandOther: str(v.demandOther, LIMITS.demandOther[1]),
      evidence: str(v.evidence, LIMITS.evidence[1]),
    };
    return isEmpty(d) ? null : d;
  } catch {
    return null;
  }
}

/** Засварын маягт анхны утгаасаа өөрчлөгдсөн эсэх (шаардлагын дараалал хамаагүй) */
export function sameDraft(a: DraftFields, b: DraftFields): boolean {
  const set = (ds: Demand[]) => [...new Set(ds)].sort().join(",");
  return (
    a.type === b.type &&
    a.recipient === b.recipient &&
    a.facts === b.facts &&
    a.demandOther === b.demandOther &&
    a.evidence === b.evidence &&
    set(a.demands) === set(b.demands)
  );
}

export function writeDraft(store: DraftStore, key: string, fields: DraftFields, now = Date.now()): void {
  try {
    if (isEmpty(fields)) store.removeItem(key);
    else store.setItem(key, JSON.stringify({ ...fields, savedAt: now }));
  } catch {
    /* хувийн горим, дүүрсэн г.м. — ноорог хадгалагдахгүй ч маягт ажилласаар */
  }
}

export function clearDraft(store: DraftStore, key: string): void {
  try {
    store.removeItem(key);
  } catch {
    /* */
  }
}
