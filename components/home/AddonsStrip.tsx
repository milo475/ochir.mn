import Link from "next/link";
import { addons } from "@/data/addons";
import { AddonIcon } from "@/components/AddonIcon";
import { Reveal } from "@/components/Reveal";

/** Нүүрний 3 хаалганы доорх нэмэлт үйлчилгээний мөр — дэлгэрэнгүй нь /services/delivery#addons */
export function AddonsStrip() {
  return (
    <Reveal className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-lg font-bold tracking-tight text-ink">
          Нэмэлт үйлчилгээ <span className="text-[15px] font-normal text-muted">· тус бүр тусдаа үнэтэй</span>
        </h3>
        <Link href="/services/delivery#addons" className="text-sm link">
          Үнэ, нөхцөл <span aria-hidden="true">→</span>
        </Link>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {addons.map((a) => (
          <li key={a.id} className="min-w-0">
            <Link href={`/services/delivery#addon-${a.id}`} className="card card-hover flex h-full items-center gap-3.5 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-bg text-ink">
                <AddonIcon id={a.id} className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold leading-tight text-ink">{a.title}</span>
                <span className="mt-1 block text-sm text-muted">{a.priceFrom}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
