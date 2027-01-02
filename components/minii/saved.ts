import { loadSaved as loadDrafts, forgetDraft, unlistDraft } from "@/components/bichuuleh/storage";
import { forgetCheck, loadSaved as loadChecks } from "@/components/geree/storage";
import { forgetComplaint, loadSaved as loadComplaints, unlistComplaint } from "@/components/gomdol/storage";
import { DOC_PATH, type DocKind } from "@/lib/account/kinds";

export const SERVICE: Record<DocKind, string> = { geree: "Гэрээ шалгах", gomdol: "Гомдол бичих", bichuuleh: "Гэрээ бичүүлэх" };

export interface SavedDoc {
  kind: DocKind;
  id: string;
  token: string;
  href: string;
  service: string;
  type: string;
  createdAt: string;
}

/** Энэ хөтөч дээр санасан бүх захиалга — бүх үйлчилгээ хамт, шинээс нь эхэлж (сервер рүү юу ч илгээхгүй) */
export function allSaved(): SavedDoc[] {
  const of = (kind: DocKind, list: { id: string; token: string; type: string; createdAt: string }[]) =>
    list.map(({ id, token, type, createdAt }): SavedDoc => ({ kind, id, token, href: `${DOC_PATH[kind]}/${token}`, service: SERVICE[kind], type, createdAt }));
  return [...of("geree", loadChecks()), ...of("gomdol", loadComplaints()), ...of("bichuuleh", loadDrafts())].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
}

/** Бүртгэлд орсон бичгийг төхөөрөмжийн жагсаалтаас хасна */
export function unlist(kind: DocKind, id: string): void {
  ({ geree: forgetCheck, gomdol: unlistComplaint, bichuuleh: unlistDraft })[kind](id);
}
/** Бичиг устсан: бөглөсөн нэр, хаяг ч хамт арилна */
export function forget(kind: DocKind, id: string): void {
  ({ geree: forgetCheck, gomdol: (x: string) => forgetComplaint(x), bichuuleh: (x: string) => forgetDraft(x) })[kind](id);
}
