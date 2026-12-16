import { parseSender, type Sender } from "@/lib/gomdol/letter";

/** Хөтөч дэх «Миний гомдлууд» — нууц линкүүдийг зөвхөн энэ төхөөрөмжид санана */
export interface SavedComplaint {
  id: string;
  token: string;
  type: string;
  createdAt: string;
}

const KEY = "ochir-gomdol";
const SENDER_KEY = "ochir-gomdol-sender";
const MAX = 20;

export function loadSaved(): SavedComplaint[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is SavedComplaint => !!x && typeof x.id === "string" && typeof x.token === "string") : [];
  } catch {
    return [];
  }
}

export function saveComplaint(c: SavedComplaint): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([c, ...loadSaved().filter((x) => x.id !== c.id)].slice(0, MAX)));
  } catch {
    /* хувийн горим г.м. */
  }
}

export function forgetComplaint(id: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(loadSaved().filter((x) => x.id !== id)));
  } catch {
    /* */
  }
}

export function tokenFor(id: string): string | null {
  return loadSaved().find((x) => x.id === id)?.token ?? null;
}

/** Нэр, хаяг, утас, и-мэйл — зөвхөн энэ төхөөрөмжид (сервер рүү явахгүй) */
export function loadSender(): Sender {
  try {
    return parseSender(JSON.parse(localStorage.getItem(SENDER_KEY) ?? "{}"));
  } catch {
    return parseSender(null);
  }
}

export function saveSender(s: Sender): void {
  try {
    localStorage.setItem(SENDER_KEY, JSON.stringify(s));
  } catch {
    /* */
  }
}
