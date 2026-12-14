/** Хөтөч дэх «Миний шалгалтууд» — нууц линкүүдийг зөвхөн энэ төхөөрөмжид санана */
export interface SavedCheck {
  id: string;
  token: string;
  type: string;
  createdAt: string;
}

const KEY = "ochir-geree";
const MAX = 20;

export function loadSaved(): SavedCheck[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is SavedCheck => !!x && typeof x.id === "string" && typeof x.token === "string") : [];
  } catch {
    return [];
  }
}

export function saveCheck(c: SavedCheck): void {
  try {
    const list = [c, ...loadSaved().filter((x) => x.id !== c.id)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* хувийн горим г.м. — санахгүй */
  }
}

export function forgetCheck(id: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(loadSaved().filter((x) => x.id !== id)));
  } catch {
    /* */
  }
}

export function tokenFor(id: string): string | null {
  return loadSaved().find((x) => x.id === id)?.token ?? null;
}
