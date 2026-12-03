import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { PRICE } from "@/data/prices";

/** "Дараа нь юу болох вэ" — сарын төлбөрт багтах хариуцлага (2026-12-03: вэб зөвхөн сарын төлбөртэй) */
const items = [
  { t: "Хостинг, домэйн, SSL", d: "Сунгалт, нөөц хуулбар, аюулгүй байдлын шинэчлэлт" },
  { t: "Засвар", d: "Текст, зураг, үнэ солих — сард тогтсон цагийн хүрээнд" },
  { t: "Шинэчлэл", d: "Хурд, Google-ийн үзүүлэлт, жижиг шинэ боломжууд" },
  { t: "Хяналт", d: "Сайт унтарвал бид эхэлж мэдэж, засна" },
];

export function CareCard() {
  return (
    <section aria-labelledby="care-title" className="container-page mt-16 sm:mt-24">
      <Reveal className="card p-6 sm:p-10">
        <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr] lg:gap-12">
          <div>
            <h2 id="care-title" className="text-[26px] font-bold leading-tight tracking-tight sm:text-[34px]">
              Нээсний дараа ч бид хариуцна
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted sm:text-base">
              Сарын төлбөрт багтана — сайт тань үргэлж ажиллаж, шинэ хэвээр байна. Та зөвхөн бизнестээ анхаарна.
            </p>
            <p className="mt-6 inline-flex items-baseline gap-2 rounded-lg border border-line px-4 py-2.5">
              <span className="text-sm text-muted">Сар бүр ·</span>
              <span className="font-semibold text-ink">{PRICE.web.landing}-с</span>
            </p>
            <div className="mt-6">
              <Link href="/order?service=web" className="btn-primary">
                Сайт захиалах
              </Link>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.map((it) => (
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
