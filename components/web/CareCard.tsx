import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { PRICE } from "@/data/prices";

/** "Дараа нь юу болох вэ" — сарын төлбөрт багтах хариуцлага (2026-12-03: вэб зөвхөн сарын төлбөртэй) */
const COPY = {
  web: {
    lead: "Сарын төлбөрт багтана — сайт тань үргэлж ажиллаж, шинэ хэвээр байна. Та зөвхөн бизнестээ анхаарна.",
    price: `${PRICE.web.landing}-с`,
    href: "/order?service=web",
    cta: "Сайт захиалах",
    items: [
      { t: "Хостинг, домэйн, SSL", d: "Сунгалт, нөөц хуулбар, аюулгүй байдлын шинэчлэлт" },
      { t: "Засвар", d: "Текст, зураг, үнэ солих — цаг хязгааргүй" },
      { t: "Шинэчлэл", d: "Хурд, Google-ийн үзүүлэлт, жижиг шинэ боломжууд" },
      { t: "Хяналт", d: "Сайт унтарвал бид эхэлж мэдэж, засна" },
    ],
  },
  // «Систем» хуудас (12/12) — вэбтэй ижил нөхцөл (FAQ: хостинг, SSL, жижиг засвар сарын төлбөрт)
  system: {
    lead: "Сарын төлбөрт багтана — систем тань үргэлж ажиллаж, өгөгдөл тань хадгалагдана. Та зөвхөн ажлаа хийнэ.",
    price: PRICE.web.system,
    href: "/order?service=web&plan=web-system",
    cta: "Систем захиалах",
    items: [
      { t: "Хостинг, домэйн, SSL", d: "Сунгалт, нөөц хуулбар, аюулгүй байдлын шинэчлэлт" },
      { t: "Засвар", d: "Жижиг өөрчлөлтийг сарын төлбөрт хийнэ" },
      { t: "Шинэчлэл", d: "Хурд, аюулгүй байдал, жижиг шинэ боломжууд" },
      { t: "Хяналт", d: "Систем унтарвал бид эхэлж мэдэж, засна" },
    ],
  },
} as const;

export function CareCard({ variant = "web" }: { variant?: keyof typeof COPY }) {
  const c = COPY[variant];
  return (
    <section aria-labelledby="care-title" className="container-page mt-16 sm:mt-24">
      <Reveal className="card p-6 sm:p-10">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr] lg:gap-12">
          <div>
            <h2 id="care-title" className="text-[26px] font-bold leading-tight tracking-tight sm:text-[34px]">
              Нээсний дараа ч бид хариуцна
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted sm:text-base">
              {c.lead}
            </p>
            <p className="mt-6 inline-flex items-baseline gap-2 rounded-lg border border-line px-4 py-2.5">
              <span className="text-sm text-muted">Сар бүр ·</span>
              <span className="font-semibold text-ink">{c.price}</span>
            </p>
            <div className="mt-6">
              <Link href={c.href} className="btn-primary">
                {c.cta}
              </Link>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {c.items.map((it) => (
              <li key={it.t} className="rounded-xl border border-line bg-bg p-5">
                <p className="font-semibold">{it.t}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{it.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
