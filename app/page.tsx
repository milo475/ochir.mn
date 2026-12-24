import Link from "next/link";
import { FinePrint } from "@/components/geree/landing/FinePrint";
import { ClauseFix } from "@/components/home/ClauseFix";
import { DocSamples } from "@/components/home/DocSamples";
import { FeeCalculator } from "@/components/home/FeeCalculator";
import { Laws } from "@/components/home/Laws";
import { TypeIcon } from "@/components/home/TypeIcon";
import { DoorChooser } from "@/components/huvi/DoorChooser";
import { Hit } from "@/components/stats/Hit";
import { TalkEnd } from "@/components/TalkEnd";
import { tg } from "@/data/prices";
import { gereeConfig } from "@/lib/geree/config";
import { tierLabels } from "@/lib/geree/price";
import { gomdolConfig } from "@/lib/gomdol/config";
import { DOOR_CHOICES, restOf, type ChoiceDoor } from "@/lib/home/choices";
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
  href: ChoiceDoor;
  name: string;
  does: string;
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
  { t: "Гомдлоо нэг удаа үнэгүй дахин бичүүлнэ", d: "Бичгүүд бэлэн болсны дараа хариултаа засаж, эсвэл AI-ийн нэмэлт асуултад хариулаад дахин бичүүлж болно." },
  { t: "Бичгүүд тань 30 хоногийн дараа устна", d: "Зөвхөн танд өгсөн нууц линкээр нээгдэнэ. Хүссэн үедээ «Одоо устгах» дарж болно." },
  { t: "Бичиг гарахгүй бол мөнгийг тань буцаана", d: "Зураг уншигдахгүй, мэдээлэл дутуу бол үнэгүй дахин илгээж болно. Тэгээд ч бичиг гарахгүй бол бидэнд хэлээрэй, төлбөрийг тань буцаана. Бэлэн болсон бичгийн төлбөрийг буцаадаггүй." },
];

const H2 = "text-[28px] font-bold leading-tight tracking-tight sm:text-4xl";

function DoorCard({ d }: { d: Door }) {
  return (
    <li className="card flex min-w-0 flex-col p-5 sm:p-6">
      <h4 className="text-[22px] font-bold leading-tight tracking-tight text-ink">{d.name}</h4>
      <p className="mt-2 flex-1 text-[15px] leading-relaxed">{d.does}</p>
      <ul aria-label="Төрлөө сонгох" className="mt-4 grid grid-cols-3 gap-2">
        {DOOR_CHOICES[d.href].map((x) => (
          <li key={x.type} className="min-w-0">
            <Link
              href={`${d.href}?type=${x.type}`}
              aria-label={`${x.label}: ${d.name}`}
              className="flex h-full min-h-[108px] flex-col items-center gap-2 rounded-lg border border-line px-1 pb-2.5 pt-3 text-center text-[13px] font-semibold leading-tight text-ink transition-colors hover:border-ink hover:bg-bg"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-strong">
                <TypeIcon type={x.type} className="h-[22px] w-[22px]" />
              </span>
              {x.label}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[14px] leading-snug text-muted lg:min-h-[2.75em]">Бас: {restOf(d.href).join(" · ")}</p>
      <p className="mt-4 text-[15px] leading-snug">
        <span className="font-semibold text-ink">Та авна: </span>
        {d.get.join(", ")}
      </p>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2 text-2xl font-bold text-ink">
        {d.price}
        {d.priceNote && <span className="text-[14px] font-normal leading-none text-muted">{d.priceNote}</span>}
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
          get: three,
          price: tg(c.signedPriceMnt),
          cta: "Гэрээгээ оруулж эхлэх",
        },
        {
          href: "/gomdol",
          name: "Гэрээ хийгээгүй, асуудал гарсан",
          does: "Юу болсныг асуултад хариулж хэлээрэй. Бичгээр хийсэн гэрээ байхгүй ч зүгээр.",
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
        <div className="container-page grid gap-x-12 pt-6 sm:pt-14 lg:grid-cols-[1.1fr_1fr] lg:grid-rows-[1fr_auto_auto_1fr]">
          <div className="lg:col-start-1 lg:row-start-2">
            <h1 className="text-[clamp(27px,8.8vw,38px)] font-bold leading-[1.08] tracking-tight sm:text-5xl xl:text-[52px]">
              <span className="block">Гэрээг тань шалгаж,</span> <span className="block">гомдол бичиж өгье.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-text sm:text-lg">
              Гэрээнийхээ зургийг оруулах эсвэл хэдэн асуултад хариулахад AI хуулийн үндэслэлтэй тайлан, нөгөө талд болон шүүхэд өгөх бичгийг бэлдэж
              өгнө.
            </p>
          </div>
          {/* Утас, таблетад томруулсан заалт орчмын хэсэг л харагдана — товч эхний дэлгэцэд багтана */}
          <div className="mt-3 h-[286px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_5%,#000_94%,transparent)] sm:h-[306px] lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:mt-0 lg:h-auto lg:self-center lg:overflow-visible lg:[mask-image:none]">
            <div className="-mt-[84px] sm:-mt-[70px] lg:mt-0">
              <FinePrint />
            </div>
          </div>
          <div className="mt-3 lg:col-start-1 lg:row-start-3 lg:mt-8">
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href="#songolt" className="btn-primary">
                Өөрт тохирохыг сонгох
              </a>
              <a href="#jishee" className="btn-ghost hidden sm:inline-flex">
                Жишээ бичиг үзэх
              </a>
            </div>
            <p className="mt-4 text-[14px] text-muted">{tg(Math.min(pricing.baseMnt, c.priceMnt))}-өөс. Бүртгэл хэрэггүй. AI-ийн бэлдсэн загвар, хуулийн зөвлөгөө биш.</p>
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
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
          <DoorChooser />
          <Link href="/minii-bichig" className="link inline-block py-2 text-[15px]">
            Өмнө захиалсан бичгээ нээх
          </Link>
        </div>
      </section>

      <section aria-labelledby="fee-h" className="container-page mt-16 sm:mt-24">
        <p className="text-[15px] font-semibold text-accent-strong">Үнэгүй тооцоолуур</p>
        <h2 id="fee-h" className={`mt-1 ${H2}`}>
          Шүүхэд өгвөл хураамж хэд вэ?
        </h2>
        <FeeCalculator />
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

      <section aria-labelledby="fix-h" className="mt-16 border-y border-line bg-surface py-14 sm:mt-24 sm:py-20">
        <div className="container-page">
          <h2 id="fix-h" className={H2}>
            Гэрээний нэг заалт ингэж засагдана
          </h2>
          <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-text">Тайланд анхаарах заалтыг энгийн үгээр тайлбарлаж, хуульд хамаатай бол албан эхийг нь, засуулах үгийг нь хамт бичиж өгнө.</p>
          <ClauseFix />
        </div>
      </section>

      <section id="jishee" aria-labelledby="jishee-h" className="container-page mt-16 scroll-mt-20 sm:mt-24">
        <h2 id="jishee-h" className={H2}>
          Та юу авах вэ?
        </h2>
        <DocSamples />
      </section>

      <section aria-labelledby="laws-h" className="mt-16 bg-ink py-14 text-surface sm:mt-24 sm:py-20">
        <div className="container-page">
          <h2 id="laws-h" className={`${H2} text-surface`}>
            Ямар хуульд үндэслэдэг вэ?
          </h2>
          <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-surface/85">
            AI-ийн иш татсан заалт бүрийг legalinfo.mn дээрх албан ёсны тексттэй програм тулгана. Таараагүйг нь бичигт оруулдаггүй. Нэр дээр нь дарвал албан эх нь
            нээгдэнэ.
          </p>
          <Laws />
        </div>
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
        <Link href="/faq" className="link mt-4 inline-block py-2 text-[15px]">
          Бусад асуулт, хариулт
        </Link>
      </section>

      <TalkEnd text="Аль нь тохирохоо мэдэхгүй байвал бидэнд бичээрэй. Чат 24/7 хариулна." href="/#songolt" cta="Өөрт тохирохыг сонгох" />
    </>
  );
}
