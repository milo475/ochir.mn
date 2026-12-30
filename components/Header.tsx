"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { isActive, mainNav } from "@/lib/nav";
import { BRAND, LOGO_SRC, SITE_NAME } from "@/lib/site";

/** `login` — нэвтрэлт хаалттай бол байхгүй; "out" үед «Нэвтрэх», "in" үед «Бүртгэл» */
export function Header({ drafting, chat, login }: { drafting: boolean; chat: boolean; login?: "in" | "out" }) {
  const pathname = usePathname();
  const nav = mainNav(drafting, chat);
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  // Гар утасны бүтэн дэлгэцийн цэс нээлттэй үед хуудсыг гүйлгэхгүй
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (pathname?.startsWith("/admin") || pathname === "/huulch") return null;

  return (
    <header className="sticky top-0 z-50 bg-ink text-surface">
      <div className="on-dark container-page flex h-16 items-center justify-between gap-6">
        <Link href="/" aria-label={`${SITE_NAME}, нүүр хуудас`} className="inline-flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_SRC} width={40} height={40} alt="" aria-hidden="true" />
          <span className="whitespace-nowrap font-display text-[24px] font-semibold leading-none tracking-[0.08em]">{BRAND}</span>
        </Link>
        <div className="flex items-center gap-3 lg:gap-6">
          {/* Нэвтрэх товчтой нийлээд зургаа хүртэл нь 1024px-д багтана, түүнээс доош гамбургер. Нүүр рүү лого хөтөлдөг тул илүү гарвал «Нүүр»-ийг хасна */}
          <nav className="hidden items-center gap-4 text-sm lg:flex xl:gap-6" aria-label="Үндсэн цэс">
            {(nav.length + (login ? 1 : 0) > 6 ? nav.filter((n) => n.href !== "/") : nav).map((n) => {
              const on = isActive(pathname, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`whitespace-nowrap border-b-2 py-1 transition-colors hover:text-surface ${on ? "border-accent text-surface" : "border-transparent text-surface/85"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          {login && (
            <Link
              href={login === "in" ? "/minii-bichig" : "/minii-bichig#nevtreh"}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border border-surface/45 px-3 text-sm font-semibold transition-colors hover:border-surface hover:bg-surface/10"
              onClick={() => setOpen(false)}
            >
              <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <circle cx="10" cy="6.5" r="3.5" />
                <path d="M3 17.5c.8-3.5 3.6-5 7-5s6.2 1.5 7 5" />
              </svg>
              {login === "in" ? "Бүртгэл" : "Нэвтрэх"}
            </Link>
          )}
          <button
            type="button"
            className="-mr-2 grid h-11 w-11 place-items-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Цэс хаах" : "Цэс нээх"}
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              {open ? <path d="M5 5l10 10M15 5 5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-nav"
          className="fixed inset-x-0 bottom-0 top-16 z-50 overflow-y-auto bg-surface lg:hidden"
          aria-label="Гар утасны цэс"
        >
          <div className="container-page flex flex-col py-6">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(pathname, n.href) ? "page" : undefined}
                className={`border-b border-line py-4 text-2xl font-semibold ${
                  isActive(pathname, n.href) ? "text-ink underline decoration-accent decoration-2 underline-offset-8" : "text-text"
                }`}
              >
                {n.label}
                {n.hint && <span className="mt-0.5 block text-[15px] font-normal text-muted">{n.hint}</span>}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
