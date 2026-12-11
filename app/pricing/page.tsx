import type { Metadata } from "next";
import { Breadcrumb } from "@/components/Breadcrumb";
import { PricingTabs } from "@/components/pricing/PricingTabs";
import { StartTerms } from "@/components/StartTerms";
import { serviceSlugs, type ServiceSlug } from "@/data/packages";
import { PRICE } from "@/data/prices";

const description =
  "Хүргэлт, хүргэлтийн апп, давтан хүргэлт, вэб сайт, AI автоматжуулалтын багцууд болон карго татах, буцаалт, савлагаа, орон нутаг руу илгээх нэмэлт үйлчилгээний үнэ.";

export const metadata: Metadata = {
  title: "Үнэ & багц",
  description,
  alternates: { canonical: "/pricing" },
  openGraph: { title: "Үнэ & багц | Ochir", description, url: "/pricing" },
};

export default function PricingPage({ searchParams }: { searchParams: { tab?: string } }) {
  const initial = (serviceSlugs as string[]).includes(searchParams.tab ?? "") ? (searchParams.tab as ServiceSlug) : "delivery";
  return (
    <>
      <section className="relative">
        <div className="container-page relative pt-8 sm:pt-12">
          <Breadcrumb items={[{ href: "/pricing", label: "Үнэ" }]} />
          <div className="mx-auto mt-10 max-w-2xl text-center">
            <h1 className="text-[34px] font-bold leading-tight tracking-tight sm:text-5xl">Хэмжээндээ тохирсон багц</h1>
            <p className="mt-4 text-[16px] leading-relaxed text-muted sm:text-lg">
              1 хүргэлт — {PRICE.delivery}. Давтан хүргэлт — {PRICE.subscription} / сар. Нэмэлт үйлчилгээ тус бүр тусдаа үнэтэй. Вэб сайт —
              сарын төлбөртэй, {PRICE.web.landing}-с.
            </p>
          </div>
          <div className="mx-auto max-w-5xl">
            <PricingTabs key={initial} initial={initial} />
          </div>
        </div>
      </section>
      <StartTerms />
    </>
  );
}
