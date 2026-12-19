import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Reveal } from "@/components/Reveal";
import { DoorChooser } from "@/components/huvi/DoorChooser";
import { tg } from "@/data/prices";
import { gereeConfig } from "@/lib/geree/config";
import { gomdolConfig } from "@/lib/gomdol/config";
import { Hit } from "@/components/stats/Hit";

const title = "Хувь хүнд — танд юу тохиолдов?";
const description = "Гэрээ хийх гэж байна, гэрээ хийсэн эсвэл бичгээр гэрээгүй маргаантай байна уу — асуултад хариулахад AI тайлан, бэлэн бичиг баримт бэлдэнэ.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/services/huvi-hund" },
  openGraph: { title: `${title} | Ochir`, description, url: "/services/huvi-hund" },
};

export const dynamic = "force-dynamic";

/** «Хувь хүнд» нүүр (2026-12-16, 3-р шат): хүний байдлаар 3 хаалга + «Мэдэхгүй байна» — GEREE_V2 хүртэл нуугдмал */
export default function HuviHundPage() {
  const g = gereeConfig();
  if (!g.v2) notFound();
  const c = gomdolConfig();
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
      <Hit k="view:/services/huvi-hund" />
      <section className="container-page pt-8 sm:pt-14">
        <Breadcrumb jsonLdOnly items={[{ href: "/services/huvi-hund", label: "Хувь хүнд" }]} />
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
