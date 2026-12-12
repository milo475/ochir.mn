import Link from "next/link";
import { SITE_URL } from "@/lib/site";

/**
 * Замын хэлхээ + BreadcrumbList JSON-LD. Сүүлийн элемент нь одоогийн хуудас.
 * `jsonLdOnly` — зөвхөн JSON-LD (үйлчилгээний хуудсууд: харагдах замын оронд
 * бүлгийн 3 таб байна, 12/12).
 */
export function Breadcrumb({ items, jsonLdOnly = false }: { items: { href: string; label: string }[]; jsonLdOnly?: boolean }) {
  const all = [{ href: "/", label: "Нүүр" }, ...items];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.label, item: `${SITE_URL}${it.href}` })),
  };
  if (jsonLdOnly) {
    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />;
  }
  return (
    <nav aria-label="Замын хэлхээ" className="text-sm text-muted">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {all.map((it, i) => {
          const last = i === all.length - 1;
          return (
            <li key={it.href} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden="true">/</span>}
              {last ? (
                <span aria-current="page" className="text-ink">
                  {it.label}
                </span>
              ) : (
                <Link href={it.href} className="hover:text-ink">
                  {it.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
