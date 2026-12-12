import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { TalkEnd } from "@/components/TalkEnd";
import { PlansSection } from "@/components/PlansSection";
import { ServiceFaq } from "@/components/ServiceFaq";
import { SystemMock } from "@/components/system/SystemMock";
import { SystemModules } from "@/components/system/SystemModules";
import { CareCard } from "@/components/web/CareCard";
import { WebProcess } from "@/components/web/WebProcess";
import { WorkGrid } from "@/components/web/WorkGrid";
import { PRICE } from "@/data/prices";

/** «Вэб & AI» бүлгийн 2-р таб (12/12) — өмнө нь «Вэб & систем» хуудасны нэг багц байсан */
const title = "Систем";
const description = `Захиалга, агуулах, ажилтны эрх, тайлан, QPay — нэг системд. Сарын төлбөртэй, ${PRICE.web.system}. Хостинг, засвар сарын төлбөрт багтана.`;
const order = "/order?service=web&plan=web-system";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/services/system" },
  openGraph: { title: `${title} | Ochir`, description, url: "/services/system" },
};

export default function SystemPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="container-page relative pt-8 sm:pt-12">
          <Breadcrumb jsonLdOnly items={[{ href: "/services/web", label: "Вэб & AI" }, { href: "/services/system", label: "Систем" }]} />
          <div className="mt-8 grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
            <div>
              <p className="inline-flex items-center rounded-full border border-line px-3 py-1 text-xs text-muted">
                Захиалга · Агуулах · Тайлан
              </p>
              <h1 className="mt-5 text-balance text-[34px] font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[52px]">
                Excel, дэвтрийн оронд <span className="text-accent-strong">нэг систем</span>
              </h1>
              <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-text sm:text-lg">
                Захиалга, үлдэгдэл, ажилтан, тайлан нэг дор — утаснаас ч харна. Танай ажлын урсгалд тааруулж хийнэ.
              </p>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">Хостинг, засварыг сарын төлбөрт бид хариуцна.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href={order} className="btn-primary">
                  Систем захиалах
                </Link>
                <a href="#plans" className="btn-ghost">
                  Үнэ үзэх
                </a>
              </div>
            </div>
            <SystemMock />
          </div>
        </div>
      </section>

      <PlansSection service="web" ids={["web-system"]} />

      <SystemModules />
      <WorkGrid variant="system" />
      <WebProcess variant="system" />
      <CareCard variant="system" />
      <ServiceFaq category="system" title="Системийн асуулт" />
      <TalkEnd text="Одоо ажлаа яаж хийдгээ бичээд илгээ — 24 цагийн дотор холбогдоно." href={order} cta="Систем захиалах" />
    </>
  );
}
