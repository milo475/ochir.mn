export const SITE_NAME = "Ochir";
// canonical, og:url, sitemap энэ хаягаар. Домэйн: ochirservice.com (12/12, Cloudflare → Railway; Railway-д
// NEXT_PUBLIC_SITE_URL нь build-ийн үед уншигдана). ochir.mn нь Ochir-ийнх БИШ — тийш холбохгүй.
// www болон хуучин Railway хаягийг middleware.ts энэ домэйн руу шилжүүлнэ.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://ochirservice.com").replace(/\/$/, "");
/**
 * Хүргэлтийн сайт (2026-12-19-нөөс тусдаа: repo milo475/huuli, Railway project «hurgelt»). Домэйнгүй тул одоохондоо
 * Railway-ийн хаяг. Домэйн авбал энд, мөн ochir-delivery-ийн `OCHIR_DELIVERY_URL` (AI туслах) ба
 * frontend/src/lib/site.js-д солино.
 */
export const DELIVERY_SITE_URL = "https://web-production-d50ea6e0.up.railway.app";
export const SITE_DESCRIPTION =
  "Улаанбаатарын онлайн дэлгүүр, жижиг бизнест зориулсан хүргэлт, хүргэлтийн апп, давтан хүргэлт, вэб сайт, AI автоматжуулалтын багц үйлчилгээ.";

// Холбоо барих
export const messengerUrl = "https://m.me/100081803454757";
export const instagramUrl = "https://instagram.com/ochir.service";
/** IG-ийн албан ёсны DM линк — апп дээр чат шууд нээнэ, вэб дээр профайл руу орно */
export const instagramDmUrl = "https://ig.me/m/ochir.service";
export const instagramHandle = "@ochir.service";
export const phone = "6606-6688";
export const phoneHref = "tel:+97666066688";

/**
 * Давтан хүргэлтэд дэлгүүр ӨӨРӨӨ нэгдэх хуудас (Ochir-ийн систем): бүртгүүлж,
 * 69 900₮-ийг QPay-ээр төлмөгц нэвтрэх эрх, линк нь автоматаар үүснэ.
 */
export const subscriptionJoinUrl = (
  process.env.NEXT_PUBLIC_SUBSCRIPTION_JOIN_URL || "https://app.ochirservice.com/join"
).replace(/\/$/, "");

/**
 * Хүргэлтийн апп (2026-12-11) — өөрийн жолоочтой бизнес Ochir-ийн системд
 * ӨӨРӨӨ бүртгүүлж, эхний сарын төлбөрөө онлайнаар төлмөгц нэвтрэх эрх нь үүснэ.
 */
export const fleetJoinUrl = (process.env.NEXT_PUBLIC_FLEET_JOIN_URL || `${subscriptionJoinUrl}/hurgelt`).replace(/\/$/, "");

/** Системийн багцын код — сайтад сонгосон багц бүртгэлийн хуудсанд сонгогдсон ирнэ */
export type FleetPlanCode = "UP_TO_5" | "UP_TO_15";

export const fleetJoinHref = (plan?: FleetPlanCode) => (plan ? `${fleetJoinUrl}?plan=${plan}` : fleetJoinUrl);
