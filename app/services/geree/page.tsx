import { keepNote } from "@/lib/account/config";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { ServiceFaq } from "@/components/ServiceFaq";
import { TalkEnd } from "@/components/TalkEnd";
import { ReportView } from "@/components/geree/ReportView";
import { FinePrint } from "@/components/geree/landing/FinePrint";
import { SAMPLE_PAGES, sampleReport } from "@/components/geree/landing/sample";
import { tg } from "@/data/prices";
import { tierLabels } from "@/lib/geree/price";
import { gereeConfig } from "@/lib/geree/config";
import { CHECK_CARDS, CHECK_GROUPS } from "@/lib/geree/options";
import { clauseConfig } from "@/lib/zaalt/config";

const title = "Гэрээ шалгах";
const description =
  "Гэрээгээ гарын үсэг зурахаас өмнө утсаараа шалгуулаарай: AI гэрээг тань уншиж заалтуудыг олно, эрсдэлтэй заалт, дутуу зүйл, засах найруулгыг хуультай тулгасан тогтсон дүрмээр, хуулийн албан ёсны тексттэй нь гаргана.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/services/geree" },
  openGraph: { title: `${title} | Vexo`, description, url: "/services/geree" },
};

const STEPS = [
  { t: "Хуудас бүрийнхээ зургийг аваарай", d: "Утасны камераар 1–20 хуудас, эсвэл нэг PDF. Гэрэлтэй газар, бүтнээр нь." },
  { t: "Төлбөрөө төлөөрэй", d: "QPay эсвэл банкны аппаар. Төлмөгц шалгалт өөрөө эхэлнэ." },
  { t: "Тайлангаа аваарай", d: "Эрсдэлтэй заалт, хуулийн албан ёсны текст, санал болгох найруулга — нууц линкээр." },
];

const TRUST = [
  { t: "AI зөвхөн уншина", d: "AI гэрээг тань уншиж, заалтуудыг сэдвээр нь олно. Хоёр удаа бие даан уншуулж, зөрсөн хэсгийг гурав дахь удаа нягтална. Дүгнэлтийг AI гаргахгүй." },
  { t: "Гэрээний ишлэл бүрийг тулгана", d: "Тайланд орсон гэрээний үг бүрийг таны гэрээний уншсан тексттэй програм тулгадаг. Олдоогүй ишлэлтэй зүйл тайланд орохгүй." },
  { t: "Дүгнэлтийг тогтсон дүрмээр гаргана", d: "Аль заалт хуультай зөрж байгаа, юунд анхаарахыг хуулийн заалттай нэг бүрчлэн тулгаж бичсэн тогтсон дүрмээр гаргана. Ижил заалтад үргэлж ижил хариу гарна." },
  { t: "Хуулийн текстийг AI бичдэггүй", d: "Хуулийн заалтыг legalinfo.mn-ийн албан ёсны текстээс шууд харуулна. Хуулийн үг өөрчлөгдвөл тэр дүрэм дахин шалгагдах хүртэл өөрөө хаагдана." },
  { t: "Буруу уншсаныг өөрөө засна", d: "AI заалтыг юу гэж уншсаныг тайлан дээр харуулна. Буруу уншсан бол та өөрөө засаж, тайлангаа шинэчилнэ." },
];

const NOT_DO = [
  "Хуульчийн зөвлөгөө өгөхгүй, хуульчийг орлохгүй.",
  "Нөгөө талын найдвартай байдал, байр, газар, машины өмчлөлийг шалгахгүй.",
  "Бичиг баримт, тамга, гарын үсэг жинхэнэ эсэхийг шалгахгүй.",
  "Одоогоор зөвхөн монгол хэлээрх гэрээ шалгана.",
];

export default async function GereeServicePage() {
  const { pricing } = gereeConfig();
  const sample = await sampleReport();
  const tiers = tierLabels(pricing);
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="container-page pt-8 sm:pt-14">
          <Breadcrumb jsonLdOnly items={[{ href: "/services/geree", label: "Гэрээ шалгах" }]} />
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <h1 className="text-balance text-[clamp(27px,8.8vw,38px)] font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-[52px]">Гарын үсэг зурахаасаа өмнө гэрээгээ шалгуулаарай</h1>
              <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-text sm:text-lg">
                Гэрээнийхээ хуудсыг утсаараа зураг авч оруулаарай. Ихэвчлэн хэдэн минутад эрсдэлтэй заалт, дутуу зүйл, яаж засуулахыг хуулийн албан ёсны тексттэй нь тайланд гаргана.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/geree" className="btn-primary">
                  Гэрээгээ шалгуулах · {tg(pricing.baseMnt)}-с
                </Link>
                <a href="#sample" className="btn-ghost">
                  Жишээ тайлан
                </a>
              </div>
              {clauseConfig().enabled && (
                <Link href="/zaalt" className="link mt-3 inline-flex min-h-[44px] items-center text-[15px]">
                  Эхлээд нэг заалтаа үнэгүй шалгуулах
                </Link>
              )}
              <p className="mt-4 text-[13px] text-muted">Мэдээлэл өгөх зорилготой, хуулийн зөвлөгөө биш. Бүртгэл хэрэггүй.</p>
            </div>
            <FinePrint />
          </div>
        </div>
      </section>

      <section aria-labelledby="steps-h" className="container-page mt-16 sm:mt-24">
        <h2 id="steps-h" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Гурван алхам
        </h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="card p-5 sm:p-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-[15px] font-bold text-surface">{i + 1}</span>
              <h3 className="mt-4 text-lg font-bold">{s.t}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-text">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="kinds-h" className="container-page mt-16 sm:mt-24">
        <h2 id="kinds-h" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Ямар гэрээ шалгуулж болох вэ?
        </h2>
        <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-text">Монгол хэлээрх ямар ч гэрээ. Жагсаалтад байхгүй бол нэрийг нь өөрөө бичээрэй.</p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[{ title: "Түгээмэл", options: CHECK_CARDS }, ...CHECK_GROUPS].map((g) => (
            <li key={g.title} className="card p-4">
              <p className="font-bold text-ink">{g.title}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-muted">{g.options.map((o) => o.label).join(" · ")}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="sample" aria-labelledby="sample-h" className="container-page mt-16 scroll-mt-24 sm:mt-24">
        <div className="mx-auto max-w-3xl">
          <h2 id="sample-h" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
            Тайлан ийм байна
          </h2>
          <p className="mt-3 inline-flex rounded-full border border-ink px-3 py-1 text-[13px] font-semibold text-ink">Жишээ — зохиомол гэрээ</p>
          <div className="mt-8">
            <ReportView report={sample} transcript={null} typeLabel="Байр түрээс" date="2026-12-14T03:00:00Z" pages={SAMPLE_PAGES} />
          </div>
        </div>
      </section>

      <section aria-labelledby="trust-h" className="container-page mt-16 sm:mt-24">
        <h2 id="trust-h" className="max-w-2xl text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Ишлэл бүрийг шалгаж байж тайланд оруулна
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {TRUST.map((x) => (
            <div key={x.t} className="card p-5 sm:p-6">
              <h3 className="text-lg font-bold">{x.t}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-text">{x.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="price-h" className="container-page mt-16 sm:mt-24">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card flex flex-col p-6 sm:p-8">
            <h2 id="price-h" className="text-[15px] font-semibold text-muted">
              Нэг гэрээ
            </h2>
            <p className="mt-2 text-5xl font-bold tracking-tight text-ink">{tg(pricing.baseMnt)}</p>
            <p className="mt-1 text-[15px] text-muted">{tiers.base}</p>
            <p className="mt-3 text-[17px] text-ink">
              <b className="font-bold">{tg(pricing.largeMnt)}</b> — {tiers.large}
            </p>
            <ul className="mt-6 space-y-2.5 text-[15px] leading-snug">
              <li>PDF, зургийг хуудасны тоогоор адил тооцно</li>
              <li>Уншигдахгүй бол үнэгүй дахин оруулж болно</li>
              <li>Тайлан гарахгүй бол төлбөрийг тань буцаана. Бэлэн болсон тайлангийн төлбөрийг буцаадаггүй</li>
              <li>Тайлан 30 хоног нээлттэй, PDF болгож хадгална</li>
              <li>Бүртгэл хэрэггүй, нууц линкээр нээгдэнэ</li>
            </ul>
            <Link href="/geree" className="btn-primary mt-8">
              Гэрээгээ шалгуулах
            </Link>
          </div>
          <div className="p-1 sm:p-2">
            <h2 className="text-xl font-bold">Бидний хийж чадахгүй зүйл</h2>
            <ul className="mt-4 space-y-2.5 text-[15px] leading-snug text-text">
              {NOT_DO.map((n) => (
                <li key={n} className="flex gap-2.5">
                  <span className="text-muted" aria-hidden="true">
                    —
                  </span>
                  {n}
                </li>
              ))}
            </ul>
            <h2 className="mt-10 text-xl font-bold">Таны гэрээ</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-text">
              Зургийг уншиж дуусмагц устгана. Уншсан текст, тайлан 30 хоногийн дараа өөрөө устна — хүссэн үедээ «Одоо устгах».{keepNote()} AI боловсруулалтыг Anthropic (Claude) хийдэг; тэд API-аар ирсэн мэдээллийг загвар сургахад
              ашигладаггүй.{" "}
              <Link href="/privacy#geree" className="link">
                Нууцлал
              </Link>
            </p>
          </div>
        </div>
      </section>

      <ServiceFaq category="geree" title="Гэрээ шалгагчийн асуулт" />
      <TalkEnd text="Гэрээ шалгуулах талаар ойлгомжгүй зүйл байвал бидэнд бичээрэй." href="/geree" cta="Шалгуулах" />
    </>
  );
}
