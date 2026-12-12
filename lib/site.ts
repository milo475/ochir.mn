export const SITE_NAME = "Ochir";
// canonical, og:url, sitemap энэ хаягаар. ochir.mn домэйн хараахан Ochir-ийнх биш (12/12-нд тэнд өөр сайт
// гарч, /privacy нь 404 байсан) — og:url тийшээ заавал Facebook линкийн preview-г тэр хаягаас авна.
// Домэйн авч холбомогц NEXT_PUBLIC_SITE_URL тавих эсвэл энд солих (системийн frontend/src/lib/site.js-тэй хамт).
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://ochir-production.up.railway.app").replace(/\/$/, "");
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
  process.env.NEXT_PUBLIC_SUBSCRIPTION_JOIN_URL || "https://web-production-49fd9a28.up.railway.app/join"
).replace(/\/$/, "");

/**
 * Хүргэлтийн апп (2026-12-11) — өөрийн жолоочтой бизнес Ochir-ийн системд
 * ӨӨРӨӨ бүртгүүлж, эхний сарын төлбөрөө онлайнаар төлмөгц нэвтрэх эрх нь үүснэ.
 */
export const fleetJoinUrl = (process.env.NEXT_PUBLIC_FLEET_JOIN_URL || `${subscriptionJoinUrl}/hurgelt`).replace(/\/$/, "");

/** Системийн багцын код — сайтад сонгосон багц бүртгэлийн хуудсанд сонгогдсон ирнэ */
export type FleetPlanCode = "UP_TO_5" | "UP_TO_15";

export const fleetJoinHref = (plan?: FleetPlanCode) => (plan ? `${fleetJoinUrl}?plan=${plan}` : fleetJoinUrl);
