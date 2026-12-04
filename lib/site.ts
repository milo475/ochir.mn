export const SITE_NAME = "Ochir";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://ochir.mn").replace(/\/$/, "");
export const SITE_DESCRIPTION =
  "Улаанбаатарын онлайн дэлгүүр, жижиг бизнест зориулсан хүргэлт, давтан хүргэлт, вэб сайт, AI автоматжуулалтын багц үйлчилгээ.";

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
