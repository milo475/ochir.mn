import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    // Нүүр = «Танд юу тохиолдов?» (12/19)
    { url: `${SITE_URL}/`, lastModified: now, priority: 1 },
    { url: `${SITE_URL}/services/geree`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/services/gomdol`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/faq`, lastModified: now, priority: 0.7 },
    { url: `${SITE_URL}/privacy`, lastModified: now, priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: now, priority: 0.3 },
  ];
}
