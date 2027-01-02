import type { MetadataRoute } from "next";
import { draftConfig } from "@/lib/bichuuleh/config";
import { chatConfig } from "@/lib/chat/config";
import { getLibrary } from "@/lib/laws/deps";
import { lawHref } from "@/lib/laws/open";
import { clauseConfig } from "@/lib/zaalt/config";
import { SITE_URL } from "@/lib/site";

// «Гэрээ бичүүлэх» нээлттэй эсэх ажиллах үед мэдэгдэнэ (app/layout.tsx)
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  // Хуулийн сан унтарсан ч сайтын зураг гарах ёстой
  const laws = await (async () => getLibrary().laws())().catch(() => []);
  return [
    // Нүүр = «Танд юу тохиолдов?» (12/19)
    { url: `${SITE_URL}/`, lastModified: now, priority: 1 },
    { url: `${SITE_URL}/services/geree`, lastModified: now, priority: 0.8 },
    ...(draftConfig().enabled ? [{ url: `${SITE_URL}/services/geree-bichuuleh`, lastModified: now, priority: 0.8 }] : []),
    { url: `${SITE_URL}/services/gomdol`, lastModified: now, priority: 0.8 },
    ...(clauseConfig().enabled ? [{ url: `${SITE_URL}/zaalt`, lastModified: now, priority: 0.8 }] : []),
    ...(chatConfig().enabled ? [{ url: `${SITE_URL}/chat`, lastModified: now, priority: 0.8 }] : []),
    { url: `${SITE_URL}/huuli`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/zaavar`, lastModified: now, priority: 0.8 },
    { url: `${SITE_URL}/faq`, lastModified: now, priority: 0.7 },
    { url: `${SITE_URL}/privacy`, lastModified: now, priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: now, priority: 0.3 },
    ...laws.map((l) => ({ url: `${SITE_URL}${lawHref(l.code)}`, lastModified: now, priority: 0.5 })),
  ];
}
