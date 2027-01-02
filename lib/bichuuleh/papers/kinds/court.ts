import { adminCourt, civilCourt, familyCourt, simpleCourt } from "@/lib/courts";
import { placeOf } from "@/lib/bichuuleh/kit/paper";
import type { Ctx } from "@/lib/bichuuleh/kit/assemble";
import { hasNonMoney, priceLater, valueOf, type Ask, type CourtKind, type Kind } from "@/lib/bichuuleh/papers/kinds/kind";
import { NON_PROPERTY_FEE_MNT, courtFeeMnt } from "@/lib/gomdol/v2/fee";
import { claimSize } from "@/lib/wage";

/** Аль шүүхэд, хэдэн төгрөгийн хураамжтай: хуулийн тогтсон дүрмээр */
export interface Court {
  name: string;
  kind: CourtKind;
  /** Бага дүнтэй мөнгөн нэхэмжлэл: тусгайлсан журмаар, нэг хурлаар шийднэ (IHSH-75¹, 75²) */
  quick: boolean;
  /** Дүн нь хоёр хэмжээний завсарт: доод цалин маргаантай тул аль журам нь тодорхойгүй */
  unsure: boolean;
}
export function courtOf(k: Kind, c: Ctx, asks: Ask[], id = "at"): Court | null {
  const [at, soums] = placeOf(c, id);
  if (!at) return null;
  const kind = k.court?.(c.get) ?? "civil";
  if (kind === "family") return { name: familyCourt(at, soums), kind, quick: false, unsure: false };
  if (kind === "admin") return { name: adminCourt(at), kind, quick: false, unsure: false };
  const value = valueOf(asks);
  // Тусгайлсан журамд зөвхөн мөнгө гаргуулах шаардлага хамаарна
  const size = k.quick?.(c) && value !== null && !hasNonMoney(asks) && !priceLater(asks) ? claimSize(value) : "big";
  return { name: (size === "small" ? simpleCourt(at) : null) ?? civilCourt(at, soums), kind, quick: size === "small", unsure: size === "unsure" };
}

/** Улсын тэмдэгтийн хураамж (L515-7.1.1, 7.1.2); үнэ нь одоо тодорхойгүй бол null */
export const feeOf = (asks: Ask[]): number | null => {
  if (priceLater(asks)) return null;
  const value = valueOf(asks);
  return (value ? courtFeeMnt(value) : 0) + (hasNonMoney(asks) ? NON_PROPERTY_FEE_MNT : 0);
};
