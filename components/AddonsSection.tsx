import Link from "next/link";
import { ADDONS_FOOTNOTE, addons, type Addon } from "@/data/addons";
import { AddonIcon } from "./AddonIcon";
import { Check } from "./PlanCards";
import { Reveal } from "./Reveal";

/**
 * "Нэмэлт үйлчилгээ" (#addons) — карго, буцаалт, савлагаа, орон нутаг.
 * Багц биш: карт бүр өөрийн үнэ, нөхцөл, захиалах товчтой. Өгөгдөл data/addons.ts-ээс.
 * Эхний (карго — үнийн шат ихтэй) карт өргөн: desktop-д үнийн хүснэгт баруун талд.
 */
export function AddonsSection({ className = "mt-16 sm:mt-24" }: { className?: string }) {
  const [lead, ...rest] = addons;
  return (
    <section id="addons" aria-labelledby="addons-title" className={`container-page scroll-mt-24 ${className}`}>
      <Reveal className="max-w-2xl">
        <h2 id="addons-title" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Нэмэлт үйлчилгээ
        </h2>
        <p className="mt-4 text-[16px] leading-relaxed text-muted sm:text-lg">
          Хүргэлтээс гадна биет ажлыг ч хийнэ. Тус бүр тусдаа үнэтэй — хэрэгтэйгээ л сонгоно, хүргэлтийн багцгүйгээр ч авч болно.
        </p>
      </Reveal>

      <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {lead && (
          <Reveal as="li" className="min-w-0 md:col-span-2 lg:col-span-3">
            <AddonCard a={lead} wide />
          </Reveal>
        )}
        {rest.map((a, i) => (
          <Reveal as="li" key={a.id} className={`min-w-0 ${i === rest.length - 1 && rest.length % 2 === 1 ? "md:col-span-2 lg:col-span-1" : ""}`}>
            <AddonCard a={a} />
          </Reveal>
        ))}
      </ul>
      <p className="mt-6 text-center text-sm text-muted">{ADDONS_FOOTNOTE}</p>
    </section>
  );
}

/**
 * DOM дараалал = гар утасны дараалал (толгой → тайлбар → үнэ → нөхцөл → товч).
 * wide үед lg дээр үнийн хүснэгтийг баруун багананд байрлуулна.
 */
function AddonCard({ a, wide = false }: { a: Addon; wide?: boolean }) {
  const L = wide ? "lg:col-start-1" : "";
  return (
    <article
      id={`addon-${a.id}`}
      className={`flex h-full scroll-mt-24 flex-col rounded-2xl border border-line bg-surface p-6 sm:p-7 ${
        wide ? "lg:grid lg:grid-cols-[1fr_1.1fr] lg:grid-rows-[auto_auto_1fr_auto] lg:gap-x-12" : ""
      }`}
    >
      <div className={`flex items-start gap-4 ${L} ${wide ? "lg:row-start-1" : ""}`}>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-bg text-ink">
          <AddonIcon id={a.id} className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-[18px] font-semibold leading-tight text-ink">{a.title}</h3>
          <p className="mt-1 text-sm text-muted">{a.tagline}</p>
        </div>
      </div>

      <p className={`mt-5 text-[15px] leading-relaxed text-text ${L} ${wide ? "lg:row-start-2" : ""}`}>{a.description}</p>

      <div className={`mt-6 ${wide ? "lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:mt-0" : ""}`}>
        {a.pricesNote && <p className="mb-2 text-xs font-medium text-muted">{a.pricesNote}</p>}
        <dl className="divide-y divide-line rounded-xl border border-line">
          {a.prices.map((r) => {
            const money = r.price.includes("₮");
            // "1 000₮ / захиалга" → дүн тод, нэгж нь доор жижгээр (нарийн картад мөр хугалахгүй)
            const [amount, unit] = r.price.split(" / ");
            return (
              <div key={r.label} className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{r.label}</span>
                  {r.detail && <span className="mt-0.5 block text-xs leading-snug text-muted">{r.detail}</span>}
                </dt>
                {money ? (
                  <dd className="shrink-0 text-right">
                    <span className="block whitespace-nowrap text-[15px] font-bold text-ink">{amount}</span>
                    {unit && <span className="block text-xs text-muted">/ {unit}</span>}
                  </dd>
                ) : (
                  <dd className="max-w-[8.5rem] text-right text-sm font-medium leading-snug text-muted">{r.price}</dd>
                )}
              </div>
            );
          })}
        </dl>
      </div>

      <ul className={`mt-6 flex-1 space-y-2.5 text-sm text-text ${L} ${wide ? "lg:row-start-3" : ""}`}>
        {a.terms.map((t) => (
          <li key={t} className="flex gap-2.5">
            <Check />
            <span>{t}</span>
          </li>
        ))}
      </ul>

      <Link
        href={`/order?addon=${a.id}`}
        className={`btn-ghost mt-7 w-full ${L} ${wide ? "lg:row-start-4 lg:w-auto lg:self-end lg:justify-self-start lg:px-8" : ""}`}
        aria-label={`${a.title} захиалах`}
      >
        Захиалах
      </Link>
    </article>
  );
}
