import type { Metadata } from "next";
import { Breadcrumb } from "@/components/Breadcrumb";
import { TalkEnd } from "@/components/TalkEnd";
import { PlansSection } from "@/components/PlansSection";
import { ServiceFaq } from "@/components/ServiceFaq";
import { GoodFit } from "@/components/subscription/GoodFit";
import { HowItWorks } from "@/components/subscription/HowItWorks";
import { PhoneDemo } from "@/components/subscription/PhoneDemo";
import { WhoDoesWhat } from "@/components/subscription/WhoDoesWhat";
import { PRICE } from "@/data/prices";
import { subscriptionJoinUrl } from "@/lib/site";

const title = "Давтан хүргэлт";
const description = `Сар бүр авдаг барааг тань худалдан авагч нэг удаа бүртгүүлнэ — хүргэлт бүрийн өмнө SMS-ээр QPay-ийн төлбөрийн линк очиж, төлсөн бол хүргэнэ. Мөнгө шууд таны QPay-д. ${PRICE.subscription} / сар.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/services/subscription" },
  openGraph: { title: `${title} | Ochir`, description, url: "/services/subscription" },
};

export default function SubscriptionPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="container-page relative pt-8 sm:pt-12">
          <Breadcrumb jsonLdOnly items={[{ href: "/services/delivery", label: "Хүргэлт" }, { href: "/services/subscription", label: "Давтан хүргэлт" }]} />
          {/* Текст зүүн талд, худалдан авагчийн утсан дээрх демо баруун талд */}
          <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-12">
            <div className="lg:pt-10">
              <p className="inline-flex items-center rounded-full border border-line px-3 py-1 text-xs text-muted">Шинэ үйлчилгээ</p>
              <h1 className="mt-5 text-balance text-[34px] font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[52px]">
                Нэг удаа зарсан барааг <span className="text-accent-strong">сар бүр зарна</span>
              </h1>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-text sm:text-lg">
                Муурны хоол, живх, ус, гоо сайхан — сар бүр авдаг барааг худалдан авагч тань нэг удаа бүртгүүлнэ. Хүргэлт бүрийн өмнө түүнд SMS-ээр
                төлбөрийн линк очно, төлсөн бол хүргэнэ.
              </p>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">Мөнгө шууд таны QPay-д орно.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href={subscriptionJoinUrl} className="btn-primary">
                  Давтан хүргэлт нээх
                </a>
                <a href="#plans" className="btn-ghost">
                  Үнэ үзэх
                </a>
              </div>
            </div>
            <PhoneDemo />
          </div>
        </div>
      </section>

      <PlansSection service="subscription" />

      <HowItWorks />
      <GoodFit />
      <WhoDoesWhat />
      <ServiceFaq category="subscription" title="Давтан хүргэлтийн асуулт" />
      <TalkEnd
        text="Бүртгүүлээд эхний сарын төлбөрөө QPay-ээр төлмөгц линк тань шууд үүснэ. Асуух зүйл байвал бичээрэй."
        href={subscriptionJoinUrl}
        cta="Бүртгүүлэх"
      />
    </>
  );
}
