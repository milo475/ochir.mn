import type { MetadataRoute } from "next";
import { serviceGroups } from "@/lib/nav";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, priority: 1 },
    // Үйлчилгээний хуудас бүр (2 бүлэг × 3, «Систем» 12/12-нд нэмэгдсэн)
    ...serviceGroups.flatMap((g) => g.items).map((it) => ({ url: `${SITE_URL}${it.href}`, lastModified: now, priority: 0.8 })),
    { url: `${SITE_URL}/pricing`, lastModified: now, priority: 0.9 },
    { url: `${SITE_URL}/faq`, lastModified: now, priority: 0.7 },
    { url: `${SITE_URL}/order`, lastModified: now, priority: 0.9 },
    { url: `${SITE_URL}/privacy`, lastModified: now, priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: now, priority: 0.3 },
  ];
}
