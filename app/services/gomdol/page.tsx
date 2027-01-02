import { keepNote } from "@/lib/account/config";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { ServiceFaq } from "@/components/ServiceFaq";
import { TalkEnd } from "@/components/TalkEnd";
import { ContractDocument } from "@/components/bichuuleh/ContractDocument";
import { samplePapers } from "@/components/gomdol/landing/sample";
import { tg } from "@/data/prices";
import { gomdolConfig } from "@/lib/gomdol/config";
import { PROBLEM_GROUPS } from "@/lib/gomdol/v2/options";
import { draftConfig } from "@/lib/bichuuleh/config";

const title = "Гомдол бичих";
const description =
  "Дэлгүүр, ажил олгогч, засвар, түрээс, зээл, даатгал, хөрш, хувь хүн, байгууллагатай гарсан ямар ч маргаанд асуултад хариулахад тайлан, шаардлага, шүүхийн нэхэмжлэлийг хуультай тулгасан бэлэн заалтаас бүрдүүлнэ: хуулийн зүйл заалт нь legalinfo.mn-ийн албан ёсны тексттэй.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/services/gomdol" },
  openGraph: { title: `${title} | Vexo`, description, url: "/services/gomdol" },
};

const STEPS = [
  { t: "Асуултад хариулаарай", d: "Нэг дэлгэцэнд нэг асуулт — хэзээ, юу, хэдэн төгрөг, ямар баримттай. Мэдэхгүй зүйл байвал «Мэдэхгүй» гэж дараарай." },
  { t: "Төлбөрөө төлөөрэй", d: "QPay эсвэл банкны аппаар. Төлмөгц бичгүүд тань шууд гарна." },
  { t: "Гурван бичгээ аваарай", d: "Тайлан, эсрэг талд өгөх шаардлага, шүүхэд өгөх нэхэмжлэл — хэвлэж эсвэл PDF болгоод өөрөө өгөөрэй." },
];

const TRUST = [
  {
    t: "Бичгийг AI бичдэггүй",
    d: "Шаардлага, үндэслэл бүрийг бид урьдчилан бичиж, хуулийн албан ёсны тексттэй тулгасан. Таны хариултаас хамаарч аль нь орохыг програм сонгоно. Хуулийн нэр, зүйл, хэсгийн дугаарыг legalinfo.mn-ийн текстээс оруулна.",
  },
  {
    t: "Таны хэлээгүй зүйл орохгүй",
    d: "Бичигт зөвхөн таны асуултад хариулж өгсөн баримт орно. Хариулаагүй тоо, огноог хоосон зай болгож, өөрөө нөхөхийг сануулна.",
  },
  {
    t: "Хууль өөрчлөгдвөл өөрөө хаагдана",
    d: "Заалтын тулгуурласан хуулийн үг өөрчлөгдвөл тэр төрлийн бичиг дахин шалгагдах хүртэл хаагдана. Хуучирсан хуулиар бичиг гаргахгүй.",
  },
  {
    t: "Хаана, хэрхэн өгөх вэ",
    d: "Харьяалах шүүхийн нэрс, улсын тэмдэгтийн хураамжийн тооцоо, хуульд нэрлэгдсэн комисс, хороог албан текстийн хамт тайланд харуулна. Ажил олгогчтой маргаанд эхлээд комисст өгөх өргөдөл бэлдэнэ.",
  },
  {
    t: "Нэр, регистр, хаяг тань бидэнд ирэхгүй",
    d: "Эдгээрийг зөвхөн өөрийн утас, компьютер дээр нөхнө — бичигт тэнд орно. Бүртгэл шаардахгүй — бичгүүд нууц линкээр нээгдэнэ.",
  },
];

const NOT_DO = [
  "Хуулийн зөвлөгөө өгөхгүй, өмгөөлөгчийг орлохгүй.",
  "Бичгийг таны нэрийн өмнөөс илгээхгүй, шүүх, комисст өгөхгүй, шүүхэд төлөөлөхгүй; үр дүнг баталгаажуулахгүй.",
  "Харьяаллыг эцэслэн тогтоохгүй — шүүхийн нэрийг таны сонгосон дүүрэг, аймгаар оруулдаг, хүлээн авах эсэхийг шүүх шийднэ.",
  "Нотлох баримтын зураг уншихгүй — мэдээллийг та асуултад хариулж өгнө. Гэрээтэй маргаанд зөвхөн гэрээг тань уншина.",
];
/** Эдгээрт шаардлага, иргэний нэхэмжлэл биш, өөр бичиг хэрэгтэй */
const OTHER_PAPERS = "Цагдаа, төрийн байгууллага, гэр бүл, шүүхийн шийдвэртэй холбоотой асуудалд энэ гурван бичиг тохирохгүй.";

export default async function GomdolServicePage() {
  const { priceMnt, signedPriceMnt, margaanEnabled } = gomdolConfig();
  const { claim: sample } = await samplePapers();
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="container-page pt-8 sm:pt-14">
          <Breadcrumb jsonLdOnly items={[{ href: "/services/gomdol", label: "Гомдол бичих" }]} />
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <h1 className="text-balance text-[clamp(27px,8.8vw,38px)] font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-[52px]">Гомдол, нэхэмжлэлийг тань бичиж өгье</h1>
              <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-text sm:text-lg">
                Дэлгүүр барааг буцааж авахгүй, ажил олгогч цалин өгөхгүй, засвар чанаргүй байна уу? Асуултад хариулахад таны өгсөн баримтаар тайлан, нөгөө талд өгөх шаардлага, шүүхэд өгөх нэхэмжлэлийг хуультай тулгасан бэлэн заалтаас бүрдүүлнэ. Та уншиж шалгаад, өөрөө өгөөрэй.
              </p>
              {margaanEnabled ? (
                <>
                  <p className="mt-7 text-[16px] font-bold text-ink">Нөгөө талтайгаа бичгээр гэрээ хийсэн үү?</p>
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                    <Link href="/gomdol" className="btn-primary">
                      Гэрээ хийгээгүй · {tg(priceMnt)}
                    </Link>
                    <Link href="/margaan" className="btn-primary">
                      Гэрээ хийсэн · {tg(signedPriceMnt)}
                    </Link>
                  </div>
                </>
              ) : (
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link href="/gomdol" className="btn-primary">
                    Гомдол бичүүлэх · {tg(priceMnt)}
                  </Link>
                </div>
              )}
              <a href="#sample" className="link mt-5 inline-block text-[15px]">
                Жишээ нэхэмжлэл үзэх
              </a>
              <p className="mt-3 text-[14px] text-muted">Программын бүрдүүлсэн загвар, хуулийн зөвлөгөө биш. Бүртгэл хэрэггүй.</p>
            </div>
            <div className="relative max-h-[460px] overflow-hidden" aria-hidden="true">
              <div className="mx-auto max-w-[520px] rotate-[-1deg]">
                <ContractDocument m={sample} />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-surface to-transparent" />
            </div>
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

      <section aria-labelledby="types-h" className="container-page mt-16 sm:mt-24">
        <h2 id="types-h" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Ямар асуудлаар бичүүлж болох вэ?
        </h2>
        <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-text">Хүн, компани, байгууллагатай гарсан ямар ч маргаан. Жагсаалтад байхгүй бол өөрийн үгээр бичээрэй.</p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PROBLEM_GROUPS.map((g) => (
            <li key={g.title} className="card p-4">
              <p className="font-bold text-ink">{g.title}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-muted">{g.options.map((o) => o.label).join(" · ")}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-text">
          {OTHER_PAPERS}
          {draftConfig().enabled && (
            <>
              {" "}
              Тэдгээрийг{" "}
              <Link href="/geree-bichuuleh" className="link">
                «Гэрээ, бичиг бичүүлэх»
              </Link>{" "}
              хэсэгт бичүүлээрэй.
            </>
          )}
        </p>
        {margaanEnabled && (
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-text">
            Орон сууц, машин, газар худалдан авсан эсвэл бичгээр гэрээ байгуулсан бол гэрээгээ оруулж эхлээрэй —{" "}
            <Link href="/margaan" className="link">
              «Гэрээ хийсэн» хэсэг, {tg(signedPriceMnt)}
            </Link>
            .
          </p>
        )}
      </section>

      <section id="sample" aria-labelledby="sample-h" className="container-page mt-16 scroll-mt-24 sm:mt-24">
        <div className="mx-auto max-w-3xl">
          <h2 id="sample-h" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
            Нэхэмжлэл ийм байна
          </h2>
          <p className="mt-3 inline-flex rounded-full border border-ink px-3 py-1 text-[13px] font-semibold text-ink">Жишээ — зохиомол хүн, дэлгүүр</p>
          <div className="mt-8">
            <ContractDocument m={sample} />
          </div>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            Хамт нь эсрэг талд өгөх шаардлага, таны байдлыг тайлбарласан тайлан гарна: үйл баримт, хуулийн үндэслэл (legalinfo.mn-ийн албан текст),
            нотлох баримт — юу нь юуг нотлох, юу дутуу, дараагийн алхам, харьяалах шүүх, улсын тэмдэгтийн хураамжийн тооцоо.
          </p>
        </div>
      </section>

      <section aria-labelledby="trust-h" className="container-page mt-16 sm:mt-24">
        <h2 id="trust-h" className="max-w-2xl text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Хуулийн заалт бүрийг шалгаж байж оруулна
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
              Нэг хэрэг — тайлан, шаардлага, нэхэмжлэл
            </h2>
            <p className="mt-2 text-5xl font-bold tracking-tight text-ink">{tg(priceMnt)}</p>
            <ul className="mt-6 space-y-2.5 text-[15px] leading-snug">
              <li>Нэмэлт асуултад хариулж эсвэл засаад нэг удаа үнэгүй дахин бичүүлж болно</li>
              <li>Бичиг гарахгүй бол бидэнд хэлээрэй, төлбөрийг тань буцаана. Бэлэн болсон бичгийн төлбөрийг буцаадаггүй</li>
              <li>Бичгүүд 30 хоног нээлттэй — хуулж, хэвлэж, PDF болгоно</li>
              <li>Бүртгэл хэрэггүй, нууц линкээр нээгдэнэ</li>
            </ul>
            <Link href="/gomdol" className="btn-primary mt-8">
              Гомдол бичүүлэх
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
              Таны хариулт, бичгүүд 30 хоногийн дараа өөрөө устна — хүссэн үедээ «Одоо устгах».{keepNote()} Нэр, регистр, хаяг, утсаа зөвхөн өөрийн төхөөрөмж дээр нөхнө. Бичгийг бүрдүүлэхэд AI оролцдоггүй. Гэрээтэй маргаанд оруулсан гэрээг тань уншихад л AI (Anthropic, Claude) ашиглана; тэд API-аар ирсэн мэдээллийг загвар сургахад ашигладаггүй.{" "}
              <Link href="/privacy#gomdol" className="link">
                Нууцлал
              </Link>
            </p>
          </div>
        </div>
      </section>

      <ServiceFaq category="gomdol" title="Гомдол бичихийн асуулт" />
      <TalkEnd text="Гомдол бичүүлэх талаар ойлгомжгүй зүйл байвал бидэнд бичээрэй." href="/gomdol" cta="Гомдол бичүүлэх" />
    </>
  );
}
