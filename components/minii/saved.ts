import { loadSaved as loadDrafts } from "@/components/bichuuleh/storage";
import { loadSaved as loadChecks } from "@/components/geree/storage";
import { loadSaved as loadComplaints } from "@/components/gomdol/storage";

export interface SavedDoc {
  href: string;
  service: "Гэрээ шалгах" | "Гомдол бичих" | "Гэрээ бичүүлэх";
  type: string;
  createdAt: string;
}

/** Энэ хөтөч дээр санасан бүх захиалга — бүх үйлчилгээ хамт, шинээс нь эхэлж (сервер рүү юу ч илгээхгүй) */
export function allSaved(): SavedDoc[] {
  return [
    ...loadChecks().map((c): SavedDoc => ({ href: `/geree/${c.token}`, service: "Гэрээ шалгах", type: c.type, createdAt: c.createdAt })),
    ...loadComplaints().map((c): SavedDoc => ({ href: `/gomdol/${c.token}`, service: "Гомдол бичих", type: c.type, createdAt: c.createdAt })),
    ...loadDrafts().map((c): SavedDoc => ({ href: `/geree-bichuuleh/${c.token}`, service: "Гэрээ бичүүлэх", type: c.type, createdAt: c.createdAt })),
  ].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
}
