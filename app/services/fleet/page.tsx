import type { Metadata } from "next";
import { Breadcrumb } from "@/components/Breadcrumb";
import { TalkEnd } from "@/components/TalkEnd";
import { PlansSection } from "@/components/PlansSection";
import { ServiceFaq } from "@/components/ServiceFaq";
import { FleetDemo } from "@/components/fleet/FleetDemo";
import { GoodFit } from "@/components/fleet/GoodFit";
import { HowItWorks } from "@/components/fleet/HowItWorks";
import { WhoDoesWhat } from "@/components/fleet/WhoDoesWhat";
import { PRICE } from "@/data/prices";
import { fleetJoinUrl } from "@/lib/site";

const title = "Хүргэлтийн апп";
const description = `Өөрийн жолоочтой бизнест: захиалгаа жолоочдоо өгнө, жолооч утсаараа хүргэнэ, хүлээн авагч линкээр хянана. Газрын зураг, өдрийн тайлан. 1–5 жолооч ${PRICE.fleet.upTo5} / сар.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/services/fleet" },
  openGraph: { title: `${title} | Ochir`, description, url: "/services/fleet" },
};

export default function FleetPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="container-page relative pt-8 sm:pt-12">
          <Breadcrumb jsonLdOnly items={[{ href: "/services/delivery", label: "Хүргэлт" }, { href: "/services/fleet", label: "Хүргэлтийн апп" }]} />
          {/* Текст зүүн талд, нэг захиалга гурван утсан дээр — баруун талд */}
          <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-12">
            <div className="lg:pt-10">
              <p className="inline-flex items-center rounded-full border border-line px-3 py-1 text-xs text-muted">
                Өөрийн жолоочтой бизнест
              </p>
              <h1 className="mt-5 text-balance text-[34px] font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[52px]">
                «Хаана явна?» гэдэгт <span className="text-accent-strong">линкээр хариулна</span>
              </h1>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-text sm:text-lg">
                Захиалгаа оруулаад жолоочдоо өгнө, жолооч утсаараа хүргэнэ. Хүлээн авагч өмнө нь хэдэн хүргэлт байгааг линкээр харна — та хэн
                хаана явааг, хэдийг хүргэж, хэдэн төгрөг авсныг нэг дороос.
              </p>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
                Бүртгүүлээд онлайнаар төлмөгц шууд эхэлнэ. Жолооч апп татах шаардлагагүй.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href={fleetJoinUrl} className="btn-primary">
                  Бүртгүүлэх
                </a>
                <a href="#plans" className="btn-ghost">
                  Үнэ үзэх
                </a>
              </div>
            </div>
            <FleetDemo />
          </div>
        </div>
      </section>

      <PlansSection service="fleet" />

      <HowItWorks />
      <WhoDoesWhat />
      <GoodFit />
      <ServiceFaq category="fleet" title="Хүргэлтийн аппын асуулт" />
      <TalkEnd
        text="Бүртгүүлээд эхний сарын төлбөрөө онлайнаар төлмөгц нэвтрэх эрх тань шууд үүснэ. Асуух зүйл байвал бичээрэй."
        href={fleetJoinUrl}
        cta="Бүртгүүлэх"
      />
    </>
  );
}
