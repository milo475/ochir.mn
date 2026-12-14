"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { groupOf, isActive } from "@/lib/nav";

/**
 * Үйлчилгээний бүлгийн 3 таб (12/12) — /services/* хуудсуудын дээд талд.
 * Таб бүр өөрийн хаягтай (линк), тиймээс хуучин хаягууд эвдрэхгүй, Google
 * үйлчилгээ бүрийг тусад нь олно. sm-ээс дээш header-ийн доор наалдана;
 * утсанд гүйлгэхэд алга болно (дэлгэцийг хэт эзлэхгүй).
 */
export function ServiceGroupNav() {
  const pathname = usePathname();
  const group = groupOf(pathname);
  // Ганц хуудастай бүлэгт (Хувь хүнд) сонгох таб хэрэггүй
  if (!group || group.items.length < 2) return null;
  return (
    <div className="border-b border-line bg-surface sm:sticky sm:top-16 sm:z-40">
      <div className="container-page flex items-center gap-6 py-2.5">
        <p className="hidden shrink-0 text-sm font-semibold text-ink sm:block">{group.label}</p>
        <nav aria-label={`${group.label} — үйлчилгээ`} className="w-full sm:w-auto">
          <ul className="grid w-full grid-cols-3 gap-1 rounded-xl border border-line bg-bg p-1 sm:inline-flex sm:w-auto">
            {group.items.map((it) => {
              const on = isActive(pathname, it.href);
              return (
                <li key={it.href} className="min-w-0">
                  <Link
                    href={it.href}
                    aria-current={on ? "page" : undefined}
                    className={`flex min-h-[40px] items-center justify-center rounded-lg px-2 text-center text-[13px] font-semibold leading-tight transition-colors sm:px-4 sm:text-sm ${
                      on ? "bg-accent text-accent-ink" : "text-text hover:bg-surface hover:text-ink"
                    }`}
                  >
                    {it.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
