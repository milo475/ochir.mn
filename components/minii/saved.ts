import { loadSaved as loadChecks } from "@/components/geree/storage";
import { loadSaved as loadComplaints } from "@/components/gomdol/storage";

export interface SavedDoc {
  href: string;
  service: "Гэрээ шалгах" | "Гомдол бичих";
  type: string;
  createdAt: string;
}

/** Энэ хөтөч дээр санасан бүх захиалга — гэрээ, гомдол хамт, шинээс нь эхэлж (сервер рүү юу ч илгээхгүй) */
export function allSaved(): SavedDoc[] {
  return [
    ...loadChecks().map((c): SavedDoc => ({ href: `/geree/${c.token}`, service: "Гэрээ шалгах", type: c.type, createdAt: c.createdAt })),
    ...loadComplaints().map((c): SavedDoc => ({ href: `/gomdol/${c.token}`, service: "Гомдол бичих", type: c.type, createdAt: c.createdAt })),
  ].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
}
