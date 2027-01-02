import { detailsStore, forget, readFresh, writeFresh } from "@/components/bichuuleh/details";
import type { Details } from "@/lib/bichuuleh/types";
import { parseSender, type Sender } from "@/lib/gomdol/letter";
import { courtKey, loadMe } from "@/lib/gomdol/v2/local";
import { NO_PROGRESS, type Progress } from "@/lib/gomdol/v3/flow";
import { NO_TERMS, type TermPicks } from "@/lib/gomdol/v3/terms";
import type { Door } from "@/lib/gomdol/types";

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

/** Бүртгэлд орсон бичгийг төхөөрөмжийн жагсаалтаас хасна; бөглөсөн нэр, хаяг үлдэнэ */
export function unlistComplaint(id: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(loadSaved().filter((x) => x.id !== id)));
  } catch {
    /* */
  }
}

// ───────────────────────── Бэлэн бичигт өөрөө бөглөсөн зүйл, явц ─────────────────────────

export const flowKey = (token?: string, door: Door = "none") => (token ? `ochir-gomdol-v3-draft:${token}` : door === "signed" ? "ochir-margaan-v3-draft" : "ochir-gomdol-v3-draft");
const details = detailsStore("ochir-gomdol-details");
const progressKey = (id: string) => `ochir-gomdol-progress:${id}`;
const termsKey = (id: string) => `ochir-gomdol-terms:${id}`;

/** Эхний удаа өмнө нь энэ төхөөрөмж дээр бичсэн өөрийн нэр, хаягаар нь бөглөнө */
export function loadPaper(id: string): Details {
  const d = details.load(id);
  if (Object.values(d.a).some(Boolean)) return d;
  const me = loadMe();
  return { ...d, a: { name: [me.surname, me.parentName, me.givenName].map((x) => x.trim()).filter(Boolean).join(" "), rd: me.rd, address: me.address, phone: me.phone } };
}
export const savePaper = details.save;

/** Шаардах бичгээ өгсөн эсэх, байгууллагаар орсон байдал */
export function loadProgress(id: string): Progress {
  const d = readFresh(progressKey(id));
  if (!d) return NO_PROGRESS;
  return {
    given: typeof d.given === "boolean" ? d.given : null,
    givenOn: typeof d.givenOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.givenOn) ? d.givenOn : "",
    stage: typeof d.stage === "string" ? d.stage : "",
  };
}
export const saveProgress = (id: string, p: Progress): void => writeFresh(progressKey(id), p);

const texts = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
/** Бичигтээ оруулахаар сонгосон гэрээний заалтууд */
export function loadTerms(id: string): TermPicks {
  const d = readFresh(termsKey(id));
  return d ? { cite: texts(d.cite), limit: texts(d.limit) } : NO_TERMS;
}
export const saveTerms = (id: string, p: TermPicks): void => writeFresh(termsKey(id), p);

/** Бичгийг устгахад нэр, хаяг, явц, ноорог нь хамт устна */
export function forgetComplaint(id: string, token?: string): void {
  unlistComplaint(id);
  details.forget(id);
  forget(progressKey(id), termsKey(id), ...(token ? [flowKey(token), courtKey(token), `ochir-gomdol-given:${token}`] : []));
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
