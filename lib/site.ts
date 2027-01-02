export const SITE_NAME = "Vexo";
/** 2026-12-28 хүртэлх нэр (12/28–12/30-нд «Эрх» байсан): нөхцөл, FAQ, хайлтын системд хуучин хэрэглэгч таньж байхын тулд */
export const OLD_NAME = "Ochir Service";
/** Толгой, админ, хуваалцах зурагт харагдах нэр */
export const BRAND = "VEXO";
/** Лого 128px: толгой, админ, хуваалцах зураг. Эх зураг: docs/brand/logo-ekh-zurag.webp */
export const LOGO_SRC = "/brand/erh-128.png";
// canonical, og:url, sitemap энэ хаягаар. Домэйн: ochirservice.com (12/12, Cloudflare → Railway; Railway-д
// NEXT_PUBLIC_SITE_URL нь build-ийн үед уншигдана). ochir.mn нь Ochir-ийнх БИШ — тийш холбохгүй.
// www болон хуучин Railway хаягийг proxy.ts энэ домэйн руу шилжүүлнэ.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://ochirservice.com").replace(/\/$/, "");
/**
 * Хүргэлтийн сайт (2026-12-19-нөөс тусдаа: repo milo475/huuli, Railway project «hurgelt»). Домэйнгүй тул одоохондоо
 * Railway-ийн хаяг. Домэйн авбал энд, мөн ochir-delivery-ийн `OCHIR_DELIVERY_URL` (AI туслах) ба
 * frontend/src/lib/site.js-д солино.
 */
export const DELIVERY_SITE_URL = "https://web-production-d50ea6e0.up.railway.app";
/** `drafting` — «Гэрээ бичүүлэх» нээлттэй эсэх */
export const siteDescription = (drafting: boolean): string =>
  `Хувь хүнд зориулсан хуулийн бичиг баримтын үйлчилгээ: гэрээгээ гарын үсэг зурахаас өмнө шалгуулах, ${drafting ? "гэрээ, өргөдөл, итгэмжлэл зэрэг бичиг бичүүлэх, " : ""}гэрээ хийсэн эсвэл бичгээр гэрээгүй маргаандаа тайлан, шаардлага, нэхэмжлэл бичүүлэх, хуулийг үнэгүй уншиж хайх.`;

// Холбоо барих
export const messengerUrl = "https://m.me/100081803454757";
export const instagramUrl = "https://instagram.com/ochir.service";
/** IG-ийн албан ёсны DM линк — апп дээр чат шууд нээнэ, вэб дээр профайл руу орно */
export const instagramDmUrl = "https://ig.me/m/ochir.service";
export const instagramHandle = "@ochir.service";
export const phone = "6606-6688";
export const phoneHref = "tel:+97666066688";
