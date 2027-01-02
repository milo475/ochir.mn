import { keepNote } from "@/lib/account/config";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { ServiceFaq } from "@/components/ServiceFaq";
import { TalkEnd } from "@/components/TalkEnd";
import { ContractDocument } from "@/components/bichuuleh/ContractDocument";
import { SAMPLE_DETAILS, SAMPLE_INPUT } from "@/components/bichuuleh/landing/sample";
import { TypeIcon } from "@/components/home/TypeIcon";
import { tg } from "@/data/prices";
// Бүх төрлийн тодорхойлолтыг бүртгэнэ (серверт): buildContract үүнгүйгээр төрлөө олохгүй
import "@/lib/bichuuleh/registry";
import { buildContract, contractNotes } from "@/lib/bichuuleh/build";
import { draftConfig } from "@/lib/bichuuleh/config";
import { CATALOG, CONTRACT_GROUPS, LABELS, PAPER_GROUPS, POPULAR, catalogHref } from "@/lib/bichuuleh/catalog";

const title = "Гэрээ бичүүлэх";
const description =
  "Мөнгө зээлэх, байр хөлслөх, машин худалдах, ажил гүйцэтгэх болон бусад гэрээ, нэхэмжлэл, гомдол, өргөдөл, итгэмжлэлээ утсаараа бичүүлээрэй. Хуулийн үндэслэлийг нь албан тексттэй тулгана.";

// Нээлттэй эсэх, үнэ нь env-ээс ажиллах үед уншигдана
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  if (!draftConfig().enabled) return {};
  return {
    title,
    description,
    alternates: { canonical: "/services/geree-bichuuleh" },
    openGraph: { title: `${title} | Vexo`, description, url: "/services/geree-bichuuleh", images: [{ url: "/services/geree-bichuuleh/og", width: 1200, height: 630, alt: "Vexo — Гэрээ бичүүлэх" }] },
  };
}

const STEPS = [
  { t: "Асуултад хариулаарай", d: "Дүн, хугацаа, төлбөр, хоцорвол яах вэ гэх мэтээр нэг нэгээр нь асууна. Огноогоо одоо мэдэхгүй бол хоосон үлдээж болно." },
  { t: "Төлбөрөө төлөөрэй", d: "QPay эсвэл банкны аппаар төлнө. Төлсний дараа гэрээ, нэмэлт тохиролцоо, тайлбар ихэвчлэн 1–3 минутад хамт гарна." },
  { t: "Нэрээ бөглөөд гарын үсэг зураарай", d: "Хоёр талын нэр, хаягаа утсан дээрээ бөглөж, PDF болгоно. Хоёулаа уншиж шалгаад, хэвлээд гарын үсэг зурна." },
];

const TRUST = [
  {
    t: "Гэрээг AI бичдэггүй",
    d: "Заалт бүрийг бид урьдчилан бичиж, хуулийн албан ёсны тексттэй тулгасан. Таны хариултаас хамаарч аль заалт орохыг програм сонгож, дүн, хугацааг тань оруулна.",
  },
  {
    t: "Ижил хариултад ижил гэрээ",
    d: "AI оролцдоггүй тул зохиомол заалт, тоо орохгүй. Ижил хариулт өгвөл үргэлж ижил гэрээ гарна. Шөнө ч, амралтын өдөр ч шууд гарна.",
  },
  {
    t: "Хууль өөрчлөгдвөл өөрөө хаагдана",
    d: "Заалтын тулгуурласан хуулийн үг өөрчлөгдвөл тэр төрлийн бичиг дахин шалгагдах хүртэл хаагдана. Хуучирсан хуулиар бичиг гаргахгүй.",
  },
  {
    t: "Өөрийн тохиролцоо таны үгээр орно",
    d: "Жагсаалтад байхгүй тохиролцоогоо өөрийн үгээр бичвэл гэрээнд таны бичсэнээр орно. Түүнийг хэн ч найруулахгүй, хуультай тулгахгүй тул төлөхөөсөө өмнө яаж орсныг нь харж шалгаарай.",
  },
  {
    t: "Нэр, хаяг, данс тань бидэнд ирэхгүй",
    d: "Нэр, регистр, хаяг, утас, данс, машины улсын дугаарыг гэрээ гарсны дараа зөвхөн өөрийн утас, компьютер дээр бөглөнө. Эдгээр нь манай серверт ирэхгүй.",
  },
];

const NOT_DO = [
  "Хуулийн зөвлөгөө өгөхгүй, хуульчийг орлохгүй.",
  "Нөгөө талын найдвартай байдал, байр, машины өмчлөл, барьцааг шалгахгүй.",
  "Яам, агентлаг, нутгийн байгууллагын дүрэм, журам, маягтыг шалгахгүй. Хүлээн авах газраасаа тусгай маягт шаарддаг эсэхийг асуугаарай.",
  "Зээлийн бэлэн загвар хүүтэй зээл тогтмол өгдөг хүнд зориулаагүй.",
  "Өөр хүний нэр дээр бүртгэлтэй эсвэл барьцаанд байгаа машин, өмчлөгч нь бичгээр зөвшөөрөөгүй байранд тохирохгүй.",
  "Гэрээг нөгөө талд илгээхгүй, таны өмнөөс гарын үсэг зурахгүй. Гэрээ биелэх эсэхийг хариуцахгүй.",
];

const H2 = "text-[28px] font-bold leading-tight tracking-tight sm:text-4xl";

export default function DraftServicePage() {
  const { enabled, priceMnt } = draftConfig();
  if (!enabled) notFound();
  const sample = buildContract(SAMPLE_INPUT, null, SAMPLE_DETAILS);
  const notes = contractNotes(SAMPLE_INPUT);
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="container-page pt-8 sm:pt-14">
          <Breadcrumb jsonLdOnly items={[{ href: "/services/geree-bichuuleh", label: title }]} />
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <h1 className="text-balance text-[clamp(27px,8.8vw,38px)] font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-[52px]">Амаар тохирсноо гэрээ болгоорой</h1>
              <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-text sm:text-lg">
                Мөнгө зээлэх, байр түрээслэх, машин зарах, авах, засвар хийлгэх гэж байна уу? Утсаараа асуултад хариулахад гэрээ, хавсралт нь бэлэн болно.
                Нэхэмжлэл, гомдол, итгэмжлэл зэрэг бусад бичгийг ч өөрийн үгээр хэлээд бичүүлж болно. Юу гэсэн үг болохыг энгийнээр тайлбарлаж өгнө.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/geree-bichuuleh" className="btn-primary">
                  Гэрээ бичүүлэх · {tg(priceMnt)}
                </Link>
                <a href="#sample" className="btn-ghost">
                  Жишээ гэрээ
                </a>
              </div>
              <p className="mt-4 text-[14px] text-muted">Программын бүрдүүлсэн загвар, хуулийн зөвлөгөө биш. Бүртгэл хэрэггүй.</p>
            </div>
            <div className="relative max-h-[460px] overflow-hidden" aria-hidden="true" inert>
              <div className="mx-auto max-w-[520px] rotate-[-1deg]">
                <ContractDocument m={{ ...sample, attachments: [] }} />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-surface to-transparent" />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="types-h" className="container-page mt-16 sm:mt-24">
        <h2 id="types-h" className={H2}>
          Ямар гэрээ, бичиг хэрэгтэй вэ?
        </h2>
        <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-muted">{CATALOG.length} төрлийн бэлэн загвартай. Жагсаалтад байхгүй бол өөрийнхөө нөхцөлөөр бичүүлж болно.</p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {POPULAR.map((t) => (
            <li key={t}>
              <Link href={`/geree-bichuuleh?type=${t}`} className="card card-hover flex h-full items-start gap-3 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-strong">
                  <TypeIcon type={t} className="h-[22px] w-[22px]" />
                </span>
                <span>
                  <span className="block font-bold text-ink">{LABELS[t].label}</span>
                  <span className="mt-1 block text-[14px] leading-relaxed text-muted">{LABELS[t].hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {[...CONTRACT_GROUPS, ...PAPER_GROUPS].map((g) => (
            <div key={g.title}>
              <h3 className="border-b border-line pb-2 text-[16px] font-bold">{g.title}</h3>
              <ul className="mt-1">
                {g.options.map((o) => (
                  <li key={o.label}>
                    <Link href={catalogHref(o)} className="flex min-h-[44px] items-center text-[15px] leading-snug text-text hover:text-ink hover:underline hover:underline-offset-4">
                      {o.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="steps-h" className="container-page mt-16 sm:mt-24">
        <h2 id="steps-h" className={H2}>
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

      <section id="sample" aria-labelledby="sample-h" className="container-page mt-16 scroll-mt-24 sm:mt-24">
        <div className="mx-auto max-w-3xl">
          <h2 id="sample-h" className={H2}>
            Гэрээ ийм байна
          </h2>
          <p className="mt-3 inline-flex rounded-full border border-ink px-3 py-1 text-[13px] font-semibold text-ink">Жишээ — зохиомол хүмүүс</p>
          <div className="card mt-8 p-5 sm:p-6">
            <h3 className="text-lg font-bold">Энэ гэрээ юу гэсэн үг вэ?</h3>
            <p className="mt-1 text-[14px] leading-relaxed text-muted">Гэрээний хажууд ийм тайлбар, танд анхааруулах зүйл хамт гарна. Энд мөнгөө зээлдүүлж байгаа хүнд хэлж байна.</p>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed marker:text-muted">
              {[...notes.explanation, ...notes.cautions.map((n) => n.text)].map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div className="mt-6">
            <ContractDocument m={sample} />
          </div>
        </div>
      </section>

      <section aria-labelledby="trust-h" className="container-page mt-16 sm:mt-24">
        <h2 id="trust-h" className={`max-w-2xl ${H2}`}>
          Хуультай тулгасан загвар, таны хэлсэн нөхцөл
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
              Нэг гэрээ эсвэл бичиг, тайлбартайгаа
            </h2>
            <p className="mt-2 text-5xl font-bold tracking-tight text-ink">{tg(priceMnt)}</p>
            <ul className="mt-6 space-y-2.5 text-[15px] leading-snug">
              <li>Бэлэн загварын дүн, хугацаа, сонголтоо 30 хоногийн турш үнэгүй засаж болно</li>
              <li>Өөрийн үгээр нэмсэн тохиролцоогоо ч мөн адил засаж болно</li>
              <li>Гэрээ гарахгүй бол бидэнд хэлээрэй, төлбөрийг тань буцаана. Бэлэн болсон гэрээний төлбөрийг буцаадаггүй</li>
              <li>Гэрээ 30 хоног нээлттэй, PDF болгож хадгална</li>
              <li>Бүртгэл хэрэггүй, нууц линкээр нээгдэнэ</li>
            </ul>
            <Link href="/geree-bichuuleh" className="btn-primary mt-8">
              Гэрээ бичүүлэх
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
            <h2 className="mt-10 text-xl font-bold">Таны мэдээлэл</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-text">
              Хариулт, гэрээний нөхцөл манай серверт хадгалагдаж, 30 хоногийн дараа өөрөө устна. Хүссэн үедээ «Одоо устгах» дарж болно.{keepNote()} Гэрээг бүрдүүлэхэд AI оролцдоггүй тул таны хариулт гадагш илгээгдэхгүй.{" "}
              <Link href="/privacy#geree-bichuuleh" className="link">
                Нууцлал
              </Link>
            </p>
          </div>
        </div>
      </section>

      <ServiceFaq category="bichuuleh" title="Гэрээ бичүүлэхийн асуулт" />
      <TalkEnd text="Гэрээ бичүүлэх талаар ойлгомжгүй зүйл байвал бидэнд бичээрэй." href="/geree-bichuuleh" cta="Гэрээ бичүүлэх" />
    </>
  );
}
