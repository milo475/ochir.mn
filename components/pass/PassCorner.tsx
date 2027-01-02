"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { tg } from "@/data/prices";
import { cornerShown } from "@/lib/nav";
import { PLAN_IDS, PLANS } from "@/lib/pass/plans";

/**
 * Багцын товч: хуудас солиход ч, гүйлгэхэд ч дэлгэцийн баруун доод буланд байрандаа байна (эзний хүсэлт 2027-01-02).
 * Хүчинтэй багцтай хүнд гарахгүй (app/layout.tsx). Дарахад гурван багц үнэтэйгээ гарна, хуудаснаас гарахгүй. Цэс (z-50), цонхнууд үүний дээр гарна.
 */
export function PassCorner() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", outside);
    };
  }, [open]);

  if (!cornerShown(pathname)) return null;

  return (
    <div ref={box} className="no-print fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 flex flex-col items-end gap-2 sm:right-6">
      {open && (
        <section id="bagts-bulan" aria-label="Багцууд" className="max-h-[calc(100dvh-9.5rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-line bg-surface p-4 shadow-xl">
          <p className="text-[15px] leading-snug text-text">Хэд хэдэн бичиг, олон хуулийн асуулттай бол багц авбал тохиромжтой.</p>
          <ul className="mt-2">
            {PLAN_IDS.map((id) => (
              <li key={id} className="flex items-center justify-between gap-3 border-t border-line py-3">
                <div>
                  <p className="text-[15px] font-semibold leading-snug text-ink">
                    {PLANS[id].label}: <span className="whitespace-nowrap">{tg(PLANS[id].priceMnt)}</span>
                  </p>
                  <p className="text-[14px] leading-snug text-muted">
                    {PLANS[id].docs} бичиг, {PLANS[id].quota} хуулийн асуулт
                  </p>
                </div>
                <Link href={`/chat?erh=${id}`} className="btn-primary min-h-[44px] shrink-0 px-4" aria-label={`${PLANS[id].label} багц авах`}>
                  Авах
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/terms#erh" className="link inline-flex min-h-[44px] items-center text-[14px]" onClick={() => setOpen(false)}>
            Багцын нөхцөл
          </Link>
        </section>
      )}
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? "bagts-bulan" : undefined}
        onClick={() => setOpen((v) => !v)}
        className="btn-primary rounded-full shadow-lg ring-2 ring-surface"
      >
        {open ? "Хаах" : "Багц авах"}
      </button>
    </div>
  );
}
