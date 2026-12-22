import Link from "next/link";
import { FinePrint } from "@/components/geree/landing/FinePrint";
import { DocSamples } from "@/components/home/DocSamples";
import { DoorChooser } from "@/components/huvi/DoorChooser";
import { Hit } from "@/components/stats/Hit";
import { TalkEnd } from "@/components/TalkEnd";
import { tg } from "@/data/prices";
import { gereeConfig } from "@/lib/geree/config";
import { tierLabels } from "@/lib/geree/price";
import { gomdolConfig } from "@/lib/gomdol/config";
import { SITE_NAME, SITE_URL } from "@/lib/site";

// Үнэ env-ээс (gereeConfig, gomdolConfig) ажиллах үед уншигдана
export const dynamic = "force-dynamic";

/**
 * Нүүр (2026-12-23): анх орсон хүн эхлээд сайт юу хийдгийг (гарчиг), дараа нь өөрт тохирохыг («Танд юу
 * тохиолдов?»), хэрхэн явагдах, юу авахаа харна. Гурван байдлыг цэсний хоёр үйлчилгээний нэрээр бүлэглэсэн —
 * цэс, нүүр хоёрт нэг зүйл хоёр өөр нэртэй байхгүй.
 * GEREE_V2=0 (яаралтай буцаалт) үед ч нүүр нээлттэй.
 */
interface Door {
  href: string;
  name: string;
  does: string;
  examples: string[];
  get: string[];
  price: string;
  priceNote?: string;
  cta: string;
}

const STEPS = [
  { t: "Зургаа оруулаарай, эсвэл асуултад хариулаарай", d: "Утсаараа хийж болно. Асуултад хариулахад ихэвчлэн 10 минут хүрэхгүй." },
  { t: "Төлбөрөө төлөөрэй", d: "QPay эсвэл банкны аппаар нэг удаа төлнө. Бүртгүүлэх шаардлагагүй." },
  { t: "Бэлэн бичгээ аваарай", d: "AI ихэвчлэн хэдэн минутад бичнэ. Уншиж шалгаад, хэвлэж эсвэл PDF болгоод өөрөө өгөөрэй." },
];

const FACTS = [
  { t: "Бичгийг хуульч биш, AI бэлддэг", d: "Тиймээс загвар, мэдээлэл гэж үзээрэй. Хуулийн зөвлөгөөг орлохгүй тул чухал шийдвэр гаргахаасаа өмнө хуульчаас асуугаарай." },
  { t: "Хуулийн заалт албан эхээс", d: "Хуулийн ишлэл бүрийг legalinfo.mn-ийн албан ёсны тексттэй програм тулгана. Таараагүй ишлэлийг бичигт оруулдаггүй." },
  { t: "Бичгүүд тань 30 хоногийн дараа устна", d: "Зөвхөн танд өгсөн нууц линкээр нээгдэнэ. Хүссэн үедээ «Одоо устгах» дарж болно." },
  { t: "Бичиг гарахгүй бол мөнгийг тань буцаана", d: "Зураг уншигдахгүй, мэдээлэл дутуу бол үнэгүй дахин илгээж болно. Тэгээд ч бичиг гарахгүй бол бидэнд хэлээрэй, төлбөрийг тань буцаана. Бэлэн болсон бичгийн төлбөрийг буцаадаггүй." },
];

const H2 = "text-[28px] font-bold leading-tight tracking-tight sm:text-4xl";

function DoorCard({ d }: { d: Door }) {
  return (
    <li className="card flex min-w-0 flex-col p-5 sm:p-6">
      <h4 className="text-[22px] font-bold leading-tight tracking-tight text-ink">{d.name}</h4>
      <p className="mt-2 text-[15px] leading-relaxed">{d.does}</p>
      <ul aria-label="Жишээ нь" className="mt-4 flex-1 space-y-1.5 border-l-2 border-line pl-3.5 text-[15px] leading-snug text-muted">
        {d.examples.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <p className="mt-4 text-[15px] leading-snug">
        <span className="font-semibold text-ink">Та авна: </span>
        {d.get.join(", ")}
      </p>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2 text-2xl font-bold text-ink">
        {d.price}
        {d.priceNote && <span className="text-[14px] font-normal text-muted">{d.priceNote}</span>}
      </p>
      <Link href={d.href} className="btn-primary mt-4 w-full">
        {d.cta}
      </Link>
    </li>
  );
}

export default function HomePage() {
  const { pricing } = gereeConfig();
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
  // Бүгд нэг хэрэгт гардаг бичгүүд — нэрсийг доорх «Та юу авах вэ?» хэсэг тайлбарлана
  const three = ["тайлан", "шаардлага", "нэхэмжлэл"];
  const groups: { service: string; when: string; doors: Door[] }[] = [
    {
      service: "Гэрээ шалгах",
      when: "Гарын үсэг зурахаас өмнө",
      doors: [
        {
          href: "/geree",
          name: "Гэрээ хийх гэж байна",
          does: "Гэрээнийхээ зургийг оруулаарай. Эрсдэлтэй заалт, дутуу зүйлийг олж, яаж засуулахыг хэлж өгнө.",
          examples: ["Байр түрээслэх гэрээ", "Зээлийн гэрээ", "Орон сууц захиалах гэрээ", "Хөдөлмөрийн гэрээ"],
          get: ["тайлан", "гэрээг засуулах санал"],
          price: tg(pricing.baseMnt),
          priceNote: `${tierLabels(pricing).large} бол ${tg(pricing.largeMnt)}`,
          cta: "Гэрээгээ шалгуулах",
        },
      ],
    },
    {
      service: "Гомдол бичих",
      when: "Асуудал гарсны дараа",
      doors: [
        {
          href: "/margaan",
          name: "Гэрээ хийсэн, асуудал гарсан",
          does: "Гэрээгээ оруулаад асуултад хариулаарай. Гэрээний заалтыг тань иш татсан бичиг бэлдэж өгнө.",
          examples: ["Захиалсан байраа хугацаандаа аваагүй", "Түрээслүүлэгч барьцаа буцаахгүй", "Гэрээнд заасан цалинг өгөхгүй", "Засварчин ажлаа дуусгаагүй"],
          get: three,
          price: tg(c.signedPriceMnt),
          cta: "Гэрээгээ оруулж эхлэх",
        },
        {
          href: "/gomdol",
          name: "Гэрээ хийгээгүй, асуудал гарсан",
          does: "Юу болсныг асуултад хариулж хэлээрэй. Бичгээр хийсэн гэрээ байхгүй ч зүгээр.",
          examples: ["Гэмтэлтэй бараа солихгүй", "Үйлчилгээний мөнгийг буцаахгүй", "Амаар тохирсон ажлын хөлс өгөхгүй", "Интернэт байнга тасардаг"],
          get: three,
          price: tg(c.priceMnt),
          cta: "Асуултад хариулж эхлэх",
        },
      ],
    },
  ];
  return (
    <>
      <Hit k="view:/" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="overflow-hidden">
        <div className="container-page grid items-center gap-12 pt-8 sm:pt-14 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h1 className="text-[clamp(27px,8.8vw,38px)] font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-[52px]">
              <span className="block">Гэрээг тань шалгаж,</span> <span className="block">гомдол бичиж өгье.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-text sm:text-lg">
              Гэрээнийхээ зургийг оруулах эсвэл хэдэн асуултад хариулахад AI хуулийн үндэслэлтэй тайлан, нөгөө талд болон шүүхэд өгөх бичгийг бэлдэж
              өгнө.
            </p>
            <div className="mt-8 hidden gap-3 sm:flex">
              <a href="#songolt" className="btn-primary">
                Өөрт тохирохыг сонгох
              </a>
              <a href="#jishee" className="btn-ghost">
                Жишээ бичиг үзэх
              </a>
            </div>
            <p className="mt-4 text-[14px] text-muted">{tg(Math.min(pricing.baseMnt, c.priceMnt))}-өөс. Бүртгэл хэрэггүй. AI-ийн бэлдсэн загвар, хуулийн зөвлөгөө биш.</p>
          </div>
          <div className="hidden lg:block">
            <FinePrint />
          </div>
        </div>
      </section>

      <section id="songolt" aria-labelledby="songolt-h" className="container-page mt-10 scroll-mt-20 sm:mt-16">
        <h2 id="songolt-h" className={H2}>
          Танд юу тохиолдов?
        </h2>
        <p className="mt-2 text-[16px] text-text">Өөрт тохирохоо сонгоорой, шууд эхэлнэ.</p>
        <div className="mt-6 grid gap-8 lg:grid-cols-3 lg:gap-4">
          {groups.map((g) => (
            <div key={g.service} data-service={g.service} className={`flex flex-col ${g.doors.length > 1 ? "lg:col-span-2" : ""}`}>
              <h3 className="flex flex-wrap items-baseline gap-x-2.5 border-t-2 border-ink pt-3 text-[17px] font-bold">
                {g.service}
                <span className="text-[15px] font-semibold text-accent-strong">{g.when}</span>
              </h3>
              <ul className={`mt-4 grid flex-1 gap-4 ${g.doors.length > 1 ? "sm:grid-cols-2" : ""}`}>
                {g.doors.map((d) => (
                  <DoorCard key={d.href} d={d} />
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-6">
          <DoorChooser />
        </div>
      </section>

      <section aria-labelledby="steps-h" className="container-page mt-16 sm:mt-24">
        <h2 id="steps-h" className={H2}>
          Хэрхэн явагддаг вэ?
        </h2>
        <ol className="card mt-6 grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
          {STEPS.map((s, i) => (
            <li key={s.t} className="flex gap-4 p-5 sm:p-6">
              <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-[15px] font-bold text-surface">
                {i + 1}
              </span>
              <div>
                <h3 className="text-[17px] font-bold leading-snug">{s.t}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed">{s.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="jishee" aria-labelledby="jishee-h" className="container-page mt-16 scroll-mt-20 sm:mt-24">
        <h2 id="jishee-h" className={H2}>
          Та юу авах вэ?
        </h2>
        <DocSamples />
      </section>

      <section aria-labelledby="facts-h" className="container-page mt-16 sm:mt-24">
        <h2 id="facts-h" className={H2}>
          Эхлэхээсээ өмнө мэдээд аваарай
        </h2>
        <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {FACTS.map((f) => (
            <div key={f.t} className="border-t border-line pt-4">
              <dt className="text-[17px] font-bold text-ink">{f.t}</dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed">{f.d}</dd>
            </div>
          ))}
        </dl>
        <Link href="/faq" className="link mt-6 inline-block text-[15px]">
          Бусад асуулт, хариулт
        </Link>
      </section>

      <TalkEnd text="Аль нь тохирохоо мэдэхгүй байвал бидэнд бичээрэй. Чат 24/7 хариулна." href="/#songolt" cta="Өөрт тохирохыг сонгох" />
    </>
  );
}
