import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { headers } from "next/headers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Hit } from "@/components/stats/Hit";
import { accountConfig } from "@/lib/account/config";
import { readCookie, SESSION_COOKIE } from "@/lib/account/session";
import { chatConfig } from "@/lib/chat/config";
import { draftConfig } from "@/lib/bichuuleh/config";
import { SITE_NAME, SITE_URL, siteDescription } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--font-inter",
});

/**
 * Цэс, хөл бүх хуудсанд байгаа бөгөөд «Гэрээ бичүүлэх» нээлттэй эсэх (BICHUULEH_ENABLED) нь зөвхөн ажиллах үед мэдэгдэнэ —
 * build-д энэ хувьсагч байхгүй. Урьдчилан бэлтгэвэл нээсний дараа ч хаалттай хэвээр харагдах тул хүсэлт бүрт үүсгэнэ.
 */
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const { enabled } = draftConfig();
  const description = siteDescription(enabled);
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: enabled ? "Эрх — Гэрээ шалгах, гэрээ бичүүлэх, гомдол бичих" : "Эрх — Гэрээ шалгах, гомдол бичих",
      template: "%s | Эрх",
    },
    description,
    applicationName: SITE_NAME,
    keywords: ["гэрээ шалгах", ...(enabled ? ["гэрээ бичүүлэх", "зээлийн гэрээ", "түрээсийн гэрээ", "гэрээний загвар"] : []), "гомдол бичих", "нэхэмжлэл", "шаардлага", "хэрэглэгчийн эрх", "хөдөлмөрийн маргаан", "AI"],
    openGraph: {
      type: "website",
      locale: "mn_MN",
      siteName: SITE_NAME,
      url: "/",
      title: enabled ? "Гэрээ бичиж, шалгаж, гомдол бичиж өгье | Эрх" : "Гэрээг тань шалгаж, гомдол бичиж өгье | Эрх",
      description,
    },
    twitter: { card: "summary_large_image" },
    alternates: { canonical: "/" },
    icons: {
      icon: [
        { url: "/brand/logo-icon-32.png", sizes: "32x32", type: "image/png" },
        { url: "/brand/logo-icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: [{ url: "/brand/logo-apple-180.png", sizes: "180x180", type: "image/png" }],
    },
    manifest: "/manifest.webmanifest",
  };
}

export const viewport: Viewport = {
  themeColor: "#fffffe",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { enabled } = draftConfig();
  const { enabled: chat } = chatConfig();
  // Зөвхөн товчны нэр: баазаас шалгахгүй. Хугацаа нь дууссан бол «Миний бичгүүд» хуудас дахин нэвтрэхийг санал болгоно
  const login = accountConfig().open ? (readCookie(await headers(), SESSION_COOKIE) ? "in" : "out") : undefined;
  return (
    <html lang="mn" className={inter.variable} data-scroll-behavior="smooth">
      <body className="min-h-dvh font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink"
        >
          Үндсэн агуулга руу шилжих
        </a>
        <Header drafting={enabled} chat={chat} login={login} />
        <main id="main">{children}</main>
        <Footer drafting={enabled} chat={chat} />
        <Hit />
      </body>
    </html>
  );
}
