import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { DoorChooser } from "@/components/huvi/DoorChooser";
import { tg } from "@/data/prices";
import { gereeConfig } from "@/lib/geree/config";
import { gomdolConfig } from "@/lib/gomdol/config";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { Hit } from "@/components/stats/Hit";

// Үнэ env-ээс (gereeConfig, gomdolConfig) ажиллах үед уншигдана
export const dynamic = "force-dynamic";

/**
 * Нүүр = «Танд юу тохиолдов?» (2026-12-19): сайт зөвхөн «Хувь хүнд». Хүний байдлаар 3 хаалга + «Мэдэхгүй байна».
 * Өмнө нь /services/huvi-hund (GEREE_V2 хүртэл нуугдмал) байсан — тэр хаяг энд 308-аар шилжинэ (lib/moved.ts).
 * GEREE_V2=0 (яаралтай буцаалт) үед ч нүүр нээлттэй.
 */
export default function HomePage() {
  const g = gereeConfig();
  const c = gomdolConfig();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: SITE_NAME,
    url: SITE_URL,
    areaServed: "Монгол Улс",
    description:
      "Хувь хүнд зориулсан AI үйлчилгээ: гарын үсэг зурахаас өмнө гэрээ шалгах; гэрээ хийсэн эсвэл бичгээр гэрээгүй маргаанд тайлан, шаардлага, нэхэмжлэл бичих.",
  };
  const doors = [
    {
      href: "/geree",
      name: "Гэрээ хийх гэж байна",
      when: "Гарын үсэг зурахаас өмнө",
      examples: ["Байр түрээслэх гэрээ", "Зээлийн гэрээ", "Захиалгат орон сууцны гэрээ", "Хөдөлмөрийн гэрээ"],
      get: "Эрсдэлтэй заалт, дутуу зүйлийн тайлан, нөгөө талд өгөх «Гэрээнд нэмэлт, өөрчлөлт оруулах санал»",
      price: tg(g.pricing.baseMnt),
      priceNote: `11–20 хуудас ${tg(g.pricing.largeMnt)}`,
      cta: "Гэрээгээ шалгуулах",
    },
    {
      href: "/margaan",
      name: "Гэрээ хийсэн",
      when: "Гарын үсэг зурсан, одоо асуудал гарсан",
      examples: ["Захиалгат байраа хугацаандаа аваагүй", "Түрээслүүлэгч барьцаа буцаахгүй", "Гэрээнд заасан цалинг өгөхгүй", "Засварчин ажлаа дуусгаагүй"],
      get: "Гэрээний заалтыг иш татсан тайлан, эсрэг талд өгөх шаардлага, шүүхэд өгөх нэхэмжлэл",
      price: tg(c.signedPriceMnt),
      cta: "Гэрээгээ оруулаад эхлэх",
    },
    {
      href: "/gomdol",
      name: "Гэрээ хийгээгүй",
      when: "Бичгээр гэрээ байгуулаагүй",
      examples: ["Гэмтэлтэй бараа солихгүй", "Үйлчилгээний мөнгөө буцааж авахгүй", "Амаар тохирсон ажлын хөлс өгөхгүй", "Интернэт тасарсаар"],
      get: "Тайлан, эсрэг талд өгөх шаардлага, шүүхэд өгөх нэхэмжлэл",
      price: tg(c.priceMnt),
      cta: "Асуултад хариулж эхлэх",
    },
  ];
  return (
    <>
      <Hit k="view:/" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="container-page pt-8 sm:pt-14">
        <h1 className="text-balance text-[38px] font-bold leading-[1.04] tracking-tight sm:text-6xl">Танд юу тохиолдов?</h1>
        <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-text sm:text-lg">
          Өөрийн байдлаа сонгоод асуултад хариулна уу. Төлбөрөө төлөхөд AI таны байдлыг тайлбарласан тайлан, бэлэн бичиг баримтыг бэлдэнэ. Та
          уншаад, нөхөөд өөрөө өгнө.
        </p>
      </section>

      <section aria-label="Гурван байдал" className="container-page mt-10 sm:mt-14">
        <ol className="grid gap-4 md:grid-cols-3">
          {doors.map((d) => (
            <Reveal key={d.href} as="li" className="min-w-0">
              <div className="card flex h-full flex-col p-6">
                <h2 className="text-2xl font-bold leading-snug tracking-tight text-ink">{d.name}</h2>
                <p className="mt-1 text-[15px] text-muted">{d.when}</p>
                <ul className="mt-4 space-y-1.5 text-[15px] leading-relaxed">
                  {d.examples.map((x) => (
                    <li key={x} className="flex gap-2">
                      <span aria-hidden="true" className="text-muted">
                        —
                      </span>
                      {x}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex-1 text-[15px] leading-relaxed">
                  <span className="font-semibold">Та авна: </span>
                  {d.get}
                </p>
                <p className="mt-4 text-xl font-bold">
                  {d.price}
                  {"priceNote" in d && d.priceNote && <span className="ml-2 text-[14px] font-normal text-muted">{d.priceNote}</span>}
                </p>
                <Link href={d.href} className="btn-primary mt-4 self-start">
                  {d.cta}
                </Link>
              </div>
            </Reveal>
          ))}
        </ol>
        <div className="mt-8">
          <DoorChooser />
        </div>
        <p className="mt-8 max-w-2xl text-[13px] leading-relaxed text-muted">
          AI загвар — хуулийн зөвлөгөө биш. Хуулийн ишлэл бүр legalinfo.mn-ийн албан ёсны тексттэй тулгагдана. Бүртгэл шаардахгүй, нууц линкээр.
        </p>
      </section>
    </>
  );
}
