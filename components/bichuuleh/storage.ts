import { detailsStore, forget, write } from "./details";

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
/** Захиалгын дугаараар: нэг гэрээ анхны линкээр, бүртгэлээс гэсэн хоёр линктэй байж болно. Өмнө нь линкээр хадгалдаг байсан */
const details = detailsStore("ochir-bichuuleh-details");
export const loadDetails = details.load;
export const saveDetails = details.save;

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

/** Бүртгэлд орсон гэрээг төхөөрөмжийн жагсаалтаас хасна; бөглөсөн нэр, хаяг үлдэнэ */
export const unlistDraft = (id: string): void => write(KEY, loadSaved().filter((x) => x.id !== id));

/** Гэрээг устгахад нэр, хаяг, ноорог нь хамт устна */
export function forgetDraft(id: string, token = id): void {
  unlistDraft(id);
  details.forget(id, token);
  forget(wizardKey(token));
}
