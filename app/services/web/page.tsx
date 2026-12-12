import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { TalkEnd } from "@/components/TalkEnd";
import { PlansSection } from "@/components/PlansSection";
import { ServiceFaq } from "@/components/ServiceFaq";
import { CareCard } from "@/components/web/CareCard";
import { IsometricStudio } from "@/components/web/IsometricStudio";
import { WebProcess } from "@/components/web/WebProcess";
import { WhatWeBuild } from "@/components/web/WhatWeBuild";
import { WorkGrid } from "@/components/web/WorkGrid";
import { PRICE } from "@/data/prices";

// «Вэб & AI» бүлгийн 1-р таб (12/12) — систем нь /services/system руу салсан
const title = "Вэб сайт";
const description =
  `Landing хуудас 1–2 хоногт, QPay-тэй онлайн дэлгүүр — сарын төлбөртэй, ${PRICE.web.landing}-с. Хостинг, засвар сарын төлбөрт багтана — нээсний дараа ч бид хариуцна.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/services/web" },
  openGraph: { title: `${title} | Ochir`, description, url: "/services/web" },
};

export default function WebPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="container-page relative pt-8 sm:pt-12">
          <Breadcrumb jsonLdOnly items={[{ href: "/services/web", label: "Вэб сайт" }]} />
          {/* Хүргэлтийн хуудаснаас ялгаатай: дүрслэл зүүн талд, текст баруун талд */}
          <div className="mt-8 grid items-center gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
            <div className="canvas order-2 p-2 sm:p-4 lg:order-1">
              <IsometricStudio />
            </div>
            <div className="order-1 lg:order-2">
              <p className="inline-flex items-center rounded-full border border-line px-3 py-1 text-xs text-muted">
                Landing · Онлайн дэлгүүр
              </p>
              <h1 className="mt-5 text-balance text-[34px] font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[52px]">
                <span className="whitespace-nowrap">Instagram-аас</span> гадуур ч <span className="text-accent-strong">захиалга ав</span>
              </h1>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-text sm:text-lg">
                QPay-тэй өөрийн сайт — бараа, үнээ өөрөө удирдана; хостинг, засварыг бид хариуцна.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/order?service=web" className="btn-primary">
                  Сайт захиалах
                </Link>
                <a href="#plans" className="btn-ghost">
                  Үнэ үзэх
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PlansSection service="web" ids={["web-landing", "web-shop"]} />

      <WorkGrid />
      <WhatWeBuild only={["landing", "shop"]} />
      <WebProcess />
      <CareCard />
      <ServiceFaq category="web" title="Вэбийн асуулт" />
      <TalkEnd text="Хэрэгцээгээ бичээд илгээ — 24 цагийн дотор холбогдоно." href="/order?service=web" />
    </>
  );
}
