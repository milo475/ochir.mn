"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { InstagramIcon, MessengerIcon } from "./SocialIcons";
import { isActive, mainNav, serviceLinks } from "@/lib/nav";
import { instagramDmUrl, instagramHandle, messengerUrl, phone, phoneHref, SITE_NAME } from "@/lib/site";

export function Footer({ drafting, chat, pack = false }: { drafting: boolean; chat: boolean; pack?: boolean }) {
  const pathname = usePathname();
  const services = serviceLinks(drafting);
  // Чатын бичих хэсэг дэлгэцийн доод талд тогтдог тул тэнд хөл гаргахгүй
  if (pathname?.startsWith("/admin") || pathname === "/huulch" || pathname === "/chat") return null;
  return (
    <footer className="on-dark mt-16 bg-ink text-surface sm:mt-24">
      <div className="container-page grid grid-cols-2 gap-6 py-8 sm:grid-cols-3 sm:gap-10 sm:py-12">
        <div>
          <p className="text-sm font-semibold text-surface">Үйлчилгээ</p>
          <ul className="mt-3 space-y-2 text-sm text-surface/85">
            {services.map((it) => (
              <li key={it.href}>
                <Link className="hover:text-surface hover:underline" href={it.href} aria-current={isActive(pathname, it.href) ? "page" : undefined}>
                  {it.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-surface">Цэс</p>
          <ul className="mt-3 space-y-2 text-sm text-surface/85">
            {mainNav(drafting, chat, pack)
              .filter((n) => !services.some((l) => l.href === n.href))
              .map((n) => (
                <li key={n.href}>
                  <Link className="hover:text-surface hover:underline" href={n.href} aria-current={isActive(pathname, n.href) ? "page" : undefined}>
                    {n.label}
                  </Link>
                </li>
              ))}
          </ul>
          <p className="mt-4 text-xs text-surface/75">
            <Link className="hover:text-surface hover:underline" href="/privacy" aria-current={pathname === "/privacy" ? "page" : undefined}>
              Нууцлалын бодлого
            </Link>
            <span aria-hidden="true"> · </span>
            <Link className="hover:text-surface hover:underline" href="/terms" aria-current={pathname === "/terms" ? "page" : undefined}>
              Үйлчилгээний нөхцөл
            </Link>
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-surface">Холбоо барих</p>
          <ul className="mt-3 space-y-2 text-sm text-surface/85">
            <li>
              <a className="inline-flex items-center gap-2 hover:text-surface hover:underline" href={messengerUrl} target="_blank" rel="noopener noreferrer">
                <MessengerIcon /> Messenger
              </a>
            </li>
            <li>
              <a className="inline-flex items-center gap-2 hover:text-surface hover:underline" href={instagramDmUrl} target="_blank" rel="noopener noreferrer">
                <InstagramIcon /> {instagramHandle}
              </a>
            </li>
            <li>
              <a className="inline-flex items-center gap-2 hover:text-surface hover:underline" href={phoneHref} aria-label={`Утсаар залгах: ${phone}`}>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
                </svg>
                {phone}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className={`container-page border-t border-surface/20 pt-4 text-xs text-surface/75 sm:pt-5 ${pack ? "pb-20" : "pb-4 sm:pb-5"}`}>© {new Date().getFullYear()} {SITE_NAME}</div>
    </footer>
  );
}
