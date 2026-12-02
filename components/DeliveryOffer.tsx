import Link from "next/link";
import { ADDONS_FOOTNOTE, addons } from "@/data/addons";
import { packagesFor } from "@/data/packages";
import { AddonCard } from "./AddonCard";
import { Check, DELIVERY_FOOTNOTE } from "./PlanCards";
import { ServiceIcon } from "./ServiceIcon";

/**
 * Хүргэлтийн нэг үнэ (зүүн, desktop-д sticky) + хажууд нь бүх нэмэлт үйлчилгээ (#addons).
 * /services/delivery (#plans) болон /pricing-ийн "Хүргэлт" табд харагдана.
 */
export function DeliveryOffer() {
  const d = packagesFor("delivery")[0];
  if (!d) return null;
  // "7 000₮ / 1 хүргэлт" → дүн тод, нэгж нь хажууд
  const [amount, unit] = (d.priceFrom ?? "").split(" / ");
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <article id="delivery-price" className="flex scroll-mt-24 flex-col rounded-2xl border-2 border-ink bg-surface p-6 sm:p-7 lg:sticky lg:top-24">
        <div className="flex items-start gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent text-accent-ink">
            <ServiceIcon slug="delivery" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[18px] font-semibold leading-tight text-ink">{d.name}</h3>
            <p className="mt-1 text-sm text-muted">{d.tagline}</p>
          </div>
        </div>

        <p className="mt-6 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[40px] font-bold leading-none tracking-tight text-ink">{amount}</span>
          {unit && <span className="text-[15px] text-muted">/ {unit}</span>}
        </p>

        <Link href="/order?service=delivery" className="btn-primary mt-6 w-full">
          Хүргэлт захиалах
        </Link>

        <hr className="my-6 border-line" />

        <ul className="space-y-3 text-sm text-text">
          {d.features.map((f) => (
            <li key={f} className="flex gap-2.5">
              <Check />
              <span>{f}</span>
            </li>
          ))}
        </ul>

        <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">{DELIVERY_FOOTNOTE}</p>
      </article>

      <div id="addons" aria-labelledby="addons-title" role="region" className="min-w-0 scroll-mt-24">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 id="addons-title" className="text-[22px] font-bold tracking-tight text-ink">
            Нэмэлт үйлчилгээ
          </h3>
          <p className="text-sm text-muted">Тус бүр тусдаа үнэтэй — хүргэлттэй хамт эсвэл дангаар нь</p>
        </div>
        <ul className="mt-5 space-y-6">
          {addons.map((a) => (
            <li key={a.id}>
              <AddonCard a={a} wide />
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-muted">{ADDONS_FOOTNOTE}</p>
      </div>
    </div>
  );
}
