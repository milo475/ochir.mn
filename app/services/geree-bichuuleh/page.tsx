import { keepNote } from "@/lib/account/config";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { ServiceFaq } from "@/components/ServiceFaq";
import { TalkEnd } from "@/components/TalkEnd";
import { ContractDocument } from "@/components/bichuuleh/ContractDocument";
import { SAMPLE_CLAUSES, SAMPLE_DETAILS, SAMPLE_INPUT } from "@/components/bichuuleh/landing/sample";
import { TypeIcon } from "@/components/home/TypeIcon";
import { tg } from "@/data/prices";
import { buildContract, contractNotes } from "@/lib/bichuuleh/build";
import { draftConfig } from "@/lib/bichuuleh/config";
import { ALL_TYPES } from "@/lib/bichuuleh/registry";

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
    t: "Бэлэн загварын үндсэн заалтыг AI бичдэггүй",
    d: "Зээл, байр, машин, ажлын гэрээний дүн, хугацаа, төлбөр, алдангийн заалтыг бид урьдчилан бичиж, Иргэний хуультай тулгасан. Таны хариултаас хамаарч аль нь орохыг програм сонгоно.",
  },
  {
    t: "AI таны нэмж хэлснийг найруулна",
    d: "Өөрийн үгээр бичсэн тохиролцоог тань гэрээний хэлээр найруулна. Таны хэлээгүй тоо орсон заалтыг програм хасаж, хоёр дахь AI дахин шалгана.",
  },
  {
    t: "Бусад бичгийг мөрдөгдөж байгаа хуулиар бичнэ",
    d: "Бусад гэрээ, бичгийг AI бичнэ. Догол мөр бүр таны хэлсэн үг эсвэл хуулийн заалтад тулгуурлана. Ишилсэн заалтыг legalinfo.mn-ийн албан тексттэй програм тулгаж, хоёр дахь AI утгыг нь шалгана. Батлагдаагүйг нь бичигт оруулахгүй.",
  },
  {
    t: "Ороогүй зүйлийг тань хэлнэ",
    d: "Таны хүссэнээс гэрээнд ороогүй нь байвал шалтгаантай нь тусад нь жагсаана. Хоёулаа ярилцаж тодруулах зүйл байвал түүнийг ч бичнэ.",
  },
  {
    t: "Нэр, хаяг, данс тань бидэнд ирэхгүй",
    d: "Нэр, регистр, хаяг, утас, данс, машины улсын дугаарыг гэрээ гарсны дараа зөвхөн өөрийн утас, компьютер дээр бөглөнө. Эдгээр нь бидэнд ч, AI-д ч очихгүй. Харин өөрийн үгээр бичсэн тохиролцоо AI-д очдог тул тэнд нэр, хаяг, дансаа бичихгүй байхыг хүсье.",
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
  const sample = buildContract(SAMPLE_INPUT, SAMPLE_CLAUSES, SAMPLE_DETAILS);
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
              <p className="mt-4 text-[14px] text-muted">Програм, AI-ийн бэлдсэн загвар, хуулийн зөвлөгөө биш. Бүртгэл хэрэггүй.</p>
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
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ALL_TYPES.map((c) => (
            <li key={c.type}>
              <Link href={`/geree-bichuuleh?type=${c.type}`} className="card card-hover flex h-full items-start gap-3 p-4 lg:flex-col">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-strong">
                  <TypeIcon type={c.type} className="h-[22px] w-[22px]" />
                </span>
                <span>
                  <span className="block font-bold text-ink">{c.label}</span>
                  <span className="mt-1 block text-[14px] leading-relaxed text-muted">{c.hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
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
              <li>Нэмэлт тохиролцоо, бичгээ AI-аар нэг удаа үнэгүй дахин бичүүлж болно</li>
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
              Хариулт, гэрээний нөхцөл манай серверт хадгалагдаж, 30 хоногийн дараа өөрөө устна. Хүссэн үедээ «Одоо устгах» дарж болно.{keepNote()} AI боловсруулалтыг Anthropic
              (Claude) хийдэг; тэд API-аар ирсэн мэдээллийг загвар сургахад ашигладаггүй.{" "}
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
