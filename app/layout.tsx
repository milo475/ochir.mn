import type { Metadata, Viewport } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import { headers } from "next/headers";
import { Suspense } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PassCorner } from "@/components/pass/PassCorner";
import { Hit } from "@/components/stats/Hit";
import { accountConfig } from "@/lib/account/config";
import { readCookie, SESSION_COOKIE } from "@/lib/account/session";
import { passOpen } from "@/lib/pass/config";
import { passHeld } from "@/lib/pass/offer";
import { chatConfig } from "@/lib/chat/config";
import { draftConfig } from "@/lib/bichuuleh/config";
import { SITE_NAME, SITE_URL, siteDescription } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--font-inter",
});

/** Гарчгийн үсэг. Ү, Ө нь cyrillic-ext хэсэгт байдаг тул хамт урьдчилан ачаална */
const display = Source_Serif_4({
  subsets: ["cyrillic", "cyrillic-ext"],
  weight: "600",
  display: "swap",
  variable: "--font-display",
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
      default: enabled ? "Vexo — Гэрээ шалгах, гэрээ бичүүлэх, гомдол бичих" : "Vexo — Гэрээ шалгах, гомдол бичих",
      template: "%s | Vexo",
    },
    description,
    applicationName: SITE_NAME,
    keywords: ["гэрээ шалгах", ...(enabled ? ["гэрээ бичүүлэх", "зээлийн гэрээ", "түрээсийн гэрээ", "гэрээний загвар"] : []), "гомдол бичих", "нэхэмжлэл", "шаардлага", "хэрэглэгчийн эрх", "хөдөлмөрийн маргаан", "AI"],
    openGraph: {
      type: "website",
      locale: "mn_MN",
      siteName: SITE_NAME,
      url: "/",
      title: enabled ? "Гэрээ бичиж, шалгаж, гомдол бичиж өгье | Vexo" : "Гэрээг тань шалгаж, гомдол бичиж өгье | Vexo",
      description,
    },
    twitter: { card: "summary_large_image" },
    alternates: { canonical: "/" },
    icons: {
      icon: [
        { url: "/brand/erh-icon-32.png", sizes: "32x32", type: "image/png" },
        { url: "/brand/erh-icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: [{ url: "/brand/erh-apple-180.png", sizes: "180x180", type: "image/png" }],
    },
    manifest: "/manifest.webmanifest",
  };
}

export const viewport: Viewport = {
  themeColor: "#0f1f3d",
  width: "device-width",
  initialScale: 1,
};

/** Багцтай эсэхийг санд асуух тул хуудсыг хүлээлгэхгүй, тусад нь гаргана */
async function Corner() {
  return (await passHeld()) ? null : <PassCorner />;
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { enabled } = draftConfig();
  const { enabled: chat } = chatConfig();
  const pack = passOpen();
  // Зөвхөн товчны нэр: баазаас шалгахгүй. Хугацаа нь дууссан бол «Миний бичгүүд» хуудас дахин нэвтрэхийг санал болгоно
  const login = accountConfig().open ? (readCookie(await headers(), SESSION_COOKIE) ? "in" : "out") : undefined;
  return (
    <html lang="mn" className={`${inter.variable} ${display.variable}`} data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink"
        >
          Үндсэн агуулга руу шилжих
        </a>
        <Header drafting={enabled} chat={chat} pack={pack} login={login} />
        <main id="main" className="w-full min-w-0 flex-1">{children}</main>
        <Footer drafting={enabled} chat={chat} pack={pack} />
        {pack && (
          <Suspense fallback={null}>
            <Corner />
          </Suspense>
        )}
        <Hit />
      </body>
    </html>
  );
}
