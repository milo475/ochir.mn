import Link from "next/link";
import { packagesFor, type ServiceSlug } from "@/data/packages";
import { PRICE } from "@/data/prices";
import { DeliveryOffer } from "./DeliveryOffer";
import { PlanCards } from "./PlanCards";
import { Reveal } from "./Reveal";

/**
 * Үйлчилгээний хуудсан дээрх үнийн хэсэг (#plans) — hero-гийн шууд дараа.
 * Хүргэлт: нэг үнэ + хажууд нь нэмэлт үйлчилгээ (DeliveryOffer). Вэб (сарын төлбөр), автоматжуулалт (үнийн санал): багцын картууд.
 */
export function PlansSection({ service }: { service: ServiceSlug }) {
  const delivery = service === "delivery";
  const web = service === "web";
  const sub = service === "subscription";
  // Нэг багцтай бол харьцуулах зүйлгүй
  const single = packagesFor(service).length === 1;
  return (
    <section id="plans" aria-labelledby="plans-title" className="container-page mt-16 scroll-mt-24 sm:mt-24">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 id="plans-title" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
            {delivery || web || sub ? "Үнэ" : "Багц"}
          </h2>
          {delivery && (
            <p className="mt-4 text-[16px] leading-relaxed text-muted sm:text-lg">
              1 хүргэлт — {PRICE.delivery}. Нэмэлт үйлчилгээг хэрэгтэйгээ л сонгоно.
            </p>
          )}
          {web && (
            <p className="mt-4 text-[16px] leading-relaxed text-muted sm:text-lg">Сарын төлбөртэй — төлбөрийг сар бүр авна.</p>
          )}
          {sub && (
            <p className="mt-4 text-[16px] leading-relaxed text-muted sm:text-lg">
              Дэлгүүрт сарын тогтмол төлбөр. Худалдан авагчийн төлбөр шууд таны QPay-д орно.
            </p>
          )}
        </div>
        {!delivery && !single && (
          <Link href={`/pricing?tab=${service}`} className="text-sm link">
            Харьцуулах <span aria-hidden="true">→</span>
          </Link>
        )}
      </Reveal>
      <Reveal className="mt-10">{delivery ? <DeliveryOffer /> : <PlanCards service={service} />}</Reveal>
    </section>
  );
}
