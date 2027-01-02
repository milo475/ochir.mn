"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { isActive, mainNav } from "@/lib/nav";
import { BRAND, LOGO_SRC, SITE_NAME } from "@/lib/site";

/**
 * `login` — нэвтрэлт хаалттай бол байхгүй; "out" үед «Нэвтрэх», "in" үед «Миний бүртгэл».
 * Бүртгэл заавал биш тул утсан дээр «Нэвтрэх» толгойд биш, цэсийн доод талд тайлбартайгаа байна: толгойд товч болж байхад
 * хүмүүс заавал бүртгүүлэх юм шиг ойлгож байсан (2026-12-30).
 */
export function Header({ drafting, chat, pack = false, login }: { drafting: boolean; chat: boolean; pack?: boolean; login?: "in" | "out" }) {
  const pathname = usePathname();
  const nav = mainNav(drafting, chat, pack);
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  // Гар утасны цэс нээлттэй үед хуудсыг гүйлгэхгүй
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  /** Нүүрэн дээр байхдаа «/#…» дарахад: цэс хаагдсаны дараа өөрөө гүйлгэнэ (хаяг нь өөрчлөгдөхгүй бол Next гүйлгэдэггүй) */
  const go = (href: string) => {
    setOpen(false);
    const id = href.split("#")[1];
    if (id && pathname === "/") setTimeout(() => document.getElementById(id)?.scrollIntoView(), 60);
  };

  if (pathname?.startsWith("/admin") || pathname === "/huulch") return null;

  return (
    <header className="sticky top-0 z-50 bg-ink text-surface">
      <div className="on-dark container-page grid h-16 grid-cols-[44px_1fr_44px] items-center lg:flex lg:justify-between lg:gap-4 xl:gap-6">
        <button
          type="button"
          className="-ml-2 grid h-11 w-11 place-items-center lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Цэс хаах" : "Цэс нээх"}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            {open ? <path d="M5 5l10 10M15 5 5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
          </svg>
        </button>
        <Link href="/" aria-label={`${SITE_NAME}, нүүр хуудас`} className="inline-flex shrink-0 items-center gap-2 justify-self-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_SRC} width={40} height={40} alt="" aria-hidden="true" />
          <span className="whitespace-nowrap font-display text-[24px] font-semibold leading-none tracking-[0.08em]">{BRAND}</span>
        </Link>
        <div className="flex items-center justify-self-end lg:gap-3 xl:gap-6">
          {/* Нэвтрэх товчтой нийлээд зургаа хүртэл нь 1024px-д багтана, түүнээс доош гамбургер. Нүүр рүү лого хөтөлдөг тул илүү гарвал «Нүүр»-ийг хасна */}
          <nav className="hidden items-center gap-3 text-sm lg:flex xl:gap-5" aria-label="Үндсэн цэс">
            {(nav.length + (login ? 1 : 0) > 6 ? nav.filter((n) => n.href !== "/") : nav).map((n) => {
              const on = isActive(pathname, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => go(n.href)}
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
              aria-label={login === "in" ? "Миний бүртгэл" : undefined}
              className={`min-h-[44px] min-w-[44px] items-center justify-center gap-2 whitespace-nowrap text-sm text-surface/85 transition-colors hover:text-surface lg:border-l lg:border-surface/25 lg:pl-3 xl:pl-5 ${login === "in" ? "-mr-2 inline-flex lg:mr-0" : "hidden lg:inline-flex"}`}
              onClick={() => setOpen(false)}
            >
              <svg className={login === "in" ? "h-[22px] w-[22px] lg:h-[18px] lg:w-[18px]" : "h-[18px] w-[18px]"} viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <circle cx="10" cy="6.5" r="3.5" />
                <path d="M3 17.5c.8-3.5 3.6-5 7-5s6.2 1.5 7 5" />
              </svg>
              {login === "in" ? <span className="hidden xl:inline">Миний бүртгэл</span> : "Нэвтрэх"}
            </Link>
          )}
        </div>
      </div>
      {open && (
        <>
          <div className="fixed inset-x-0 bottom-0 top-16 z-40 bg-ink/55 lg:hidden" aria-hidden="true" onClick={() => setOpen(false)} />
          <nav id="mobile-nav" className="fixed bottom-0 left-0 top-16 z-50 w-[min(86vw,360px)] overflow-y-auto bg-surface px-5 pb-8 pt-2 lg:hidden" aria-label="Гар утасны цэс">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={isActive(pathname, n.href) ? "page" : undefined}
                className={`block border-b border-line py-3.5 text-[19px] font-semibold ${
                  isActive(pathname, n.href) ? "text-ink underline decoration-accent decoration-2 underline-offset-8" : "text-text"
                }`}
                onClick={() => go(n.href)}
              >
                {n.label}
                {n.hint && <span className="mt-0.5 block text-[14px] font-normal text-muted">{n.hint}</span>}
              </Link>
            ))}
            {login === "out" && (
              <p className="mt-6 text-[14px] leading-relaxed text-muted">
                Бичиг авахад бүртгэл хэрэггүй. Бичгээ удаан хадгалж, өөр утаснаас нээх бол{" "}
                <Link href="/minii-bichig#nevtreh" className="link inline-block py-1" onClick={() => setOpen(false)}>
                  нэвтэрч болно
                </Link>
                .
              </p>
            )}
          </nav>
        </>
      )}
    </header>
  );
}
