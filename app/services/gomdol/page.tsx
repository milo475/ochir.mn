import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Reveal } from "@/components/Reveal";
import { ServiceFaq } from "@/components/ServiceFaq";
import { TalkEnd } from "@/components/TalkEnd";
import { SAMPLE_RESULT } from "@/components/gomdol/landing/sample";
import { tg } from "@/data/prices";
import { gomdolConfig } from "@/lib/gomdol/config";
import { letterModel } from "@/lib/gomdol/letter";
import { LetterDocument } from "@/components/gomdol/LetterDocument";
import { COMPLAINT_TYPE_HINT, COMPLAINT_TYPE_LABEL, COMPLAINT_TYPES } from "@/lib/gomdol/types";

const title = "Гомдол бичих";
const description =
  "Дэлгүүр, ажил олгогч, засвар, түрээс, зээл, даатгал, утас, интернэтийн компанид гаргах албан гомдлоо AI-аар бичүүл: хуулийн зүйл заалт нь legalinfo.mn-ийн албан ёсны тексттэй.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/services/gomdol" },
  openGraph: { title: `${title} | Ochir`, description, url: "/services/gomdol" },
};

const STEPS = [
  { t: "Юу болсноо бич", d: "Хэнд, юу болсон, юу хүсч байгаагаа энгийн үгээр. Огноо, дүнгээ үнэн зөв бичээрэй." },
  { t: "Төлбөрөө төл", d: "QPay эсвэл банкны аппаар. Төлмөгц AI гомдлыг тань бичиж эхэлнэ." },
  { t: "Гомдлоо ав", d: "Нэр, утсаа нөхөөд хуулж, хэвлэж эсвэл PDF болгоод өөрөө илгээнэ." },
];

const TRUST = [
  {
    t: "Хуулийн текстийг AI бичдэггүй",
    d: "Хуулийн нэр, зүйл, хэсгийн дугаар, ишлэлийг програм legalinfo.mn-ийн албан ёсны текстээс оруулна. AI аль хэсэг гэдгийг л заадаг — тэр нь ч хэсгийн үгтэй таарч байж гомдолд орно.",
  },
  {
    t: "Таны бичээгүй зүйл орохгүй",
    d: "AI зөвхөн таны бичсэн баримтыг ашиглана. Таны бичээгүй тоо, огноо гарвал «[…]» болгож, өөрөө нөхөхийг сануулна.",
  },
  {
    t: "Хариу ирэхгүй бол хаана хандах вэ",
    d: "Шүүх, маргаан таслах комисс, зохицуулах хороо гэх мэт хуульд нэрлэгдсэн байгууллагыг тухайн хуулийн албан текстийн хамт харуулна.",
  },
  {
    t: "Нэр, хаяг тань бидэнд ирэхгүй",
    d: "Нэр, хаяг, утсаа зөвхөн өөрийн утас, компьютер дээр нөхнө. Бүртгэл шаардахгүй — гомдол нууц линкээр нээгдэнэ.",
  },
];

const NOT_DO = [
  "Хуулийн зөвлөгөө өгөхгүй, өмгөөлөгчийг орлохгүй.",
  "Гомдлыг таны нэрийн өмнөөс илгээхгүй, хариу, үр дүнг баталгаажуулахгүй.",
  "Төрийн байгууллагад гаргах өргөдөл, шүүхийн нэхэмжлэл бичихгүй — хариу ирэхгүй бол хаана хандахыг л заана.",
  "Зураг, баримт уншихгүй — мэдээллийг та өөрөө бичнэ.",
  "Иргэний хууль, Хөдөлмөрийн тухай, Хэрэглэгчийн эрхийг хамгаалах тухай, Даатгалын тухай, Харилцаа холбооны тухай хуулиас өөр хууль ишлэхгүй.",
];

export default function GomdolServicePage() {
  const { priceMnt } = gomdolConfig();
  // Жишээ — зохиомол хүн (утсыг нууцалсан хэлбэрээр)
  const sample = letterModel(
    SAMPLE_RESULT,
    { name: "Б.Сарангэрэл", address: "Баянзүрх дүүрэг, 26-р хороо, 15-р байр, 42 тоот", phone: "9911-XXXX", email: "" },
    new Date("2026-12-15T03:00:00Z"),
  );
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="container-page pt-8 sm:pt-14">
          <Breadcrumb jsonLdOnly items={[{ href: "/services/gomdol", label: "Гомдол бичих" }]} />
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <h1 className="text-balance text-[38px] font-bold leading-[1.04] tracking-tight sm:text-6xl">Гомдлоо хуулийн хэлээр</h1>
              <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-text sm:text-lg">
                Дэлгүүр барааг буцааж авахгүй, ажил олгогч цалин өгөхгүй, засвар чанаргүй байна уу? Юу болсноо энгийнээр бичихэд AI хуулийн зүйл
                заалттай албан гомдол бэлдэнэ — та уншаад, өөрөө илгээнэ.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/gomdol" className="btn-primary">
                  Гомдол бичүүлэх · {tg(priceMnt)}
                </Link>
                <a href="#sample" className="btn-ghost">
                  Жишээ гомдол
                </a>
              </div>
              <p className="mt-4 text-[13px] text-muted">Хуулийн зөвлөгөө биш — загвар. Бүртгэл шаардахгүй.</p>
            </div>
            <div className="relative max-h-[460px] overflow-hidden" aria-hidden="true">
              <LetterDocument m={sample} className="mx-auto max-w-[520px] rotate-[-1deg]" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-bg to-transparent" />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="steps-h" className="container-page mt-20 sm:mt-28">
        <Reveal>
          <h2 id="steps-h" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
            Гурван алхам
          </h2>
        </Reveal>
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

      <section aria-labelledby="types-h" className="container-page mt-20 sm:mt-28">
        <Reveal>
          <h2 id="types-h" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
            Хэнд гомдол гаргах вэ?
          </h2>
        </Reveal>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COMPLAINT_TYPES.filter((t) => t !== "other").map((t) => (
            <li key={t} className="card p-4">
              <p className="font-bold text-ink">{COMPLAINT_TYPE_LABEL[t]}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-muted">{COMPLAINT_TYPE_HINT[t]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="sample" aria-labelledby="sample-h" className="container-page mt-20 scroll-mt-24 sm:mt-28">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <h2 id="sample-h" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
              Гомдол ийм байна
            </h2>
            <p className="mt-3 inline-flex rounded-full border border-ink px-3 py-1 text-[13px] font-semibold text-ink">Жишээ — зохиомол хүн, дэлгүүр</p>
          </Reveal>
          <LetterDocument m={sample} className="mt-8" />
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            Таны гомдлын доор иш татсан хуулийн хэсэг бүрийн бүтэн албан текст, legalinfo.mn-ийн холбоос, хариу ирэхгүй бол хандах байгууллага, илгээхээс
            өмнө нөхөх мэдээлэл гарна.
          </p>
        </div>
      </section>

      <section aria-labelledby="trust-h" className="container-page mt-20 sm:mt-28">
        <Reveal>
          <h2 id="trust-h" className="max-w-2xl text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
            Хуулийн заалт бүрийг шалгаж байж оруулна
          </h2>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {TRUST.map((x) => (
            <div key={x.t} className="card p-5 sm:p-6">
              <h3 className="text-lg font-bold">{x.t}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-text">{x.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="price-h" className="container-page mt-20 sm:mt-28">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card flex flex-col p-6 sm:p-8">
            <h2 id="price-h" className="text-[15px] font-semibold text-muted">
              Нэг гомдол
            </h2>
            <p className="mt-2 text-5xl font-bold tracking-tight text-ink">{tg(priceMnt)}</p>
            <ul className="mt-6 space-y-2.5 text-[15px] leading-snug">
              <li>Нэг удаа үнэгүй засаад дахин бичүүлнэ</li>
              <li>Бичиж чадаагүй бол холбогдоход төлбөрийг буцаана</li>
              <li>Гомдол 30 хоног нээлттэй — хуулж, хэвлэж, PDF болгоно</li>
              <li>Бүртгэлгүй — нууц линкээр</li>
            </ul>
            <Link href="/gomdol" className="btn-primary mt-8">
              Гомдол бичүүлэх
            </Link>
          </div>
          <div className="p-1 sm:p-2">
            <h2 className="text-xl font-bold">Юу хийдэггүй</h2>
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
              Таны бичсэн мэдээлэл, гомдол 30 хоногийн дараа өөрөө устна — хүссэн үедээ «Одоо устгах». Нэр, утсаа зөвхөн өөрийн төхөөрөмж дээр нөхнө. AI
              боловсруулалтыг Anthropic (Claude) хийдэг; тэд API-аар ирсэн мэдээллийг загвар сургахад ашигладаггүй.{" "}
              <Link href="/privacy#gomdol" className="link">
                Нууцлал
              </Link>
            </p>
          </div>
        </div>
      </section>

      <ServiceFaq category="gomdol" title="Гомдол бичихийн асуулт" />
      <TalkEnd text="Шаардлагаа хуулийн хэлээр илэрхийл. Асуулт байвал бичээрэй." href="/gomdol" cta="Гомдол бичүүлэх" />
    </>
  );
}
