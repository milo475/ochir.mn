import Link from "next/link";
import { FinePrint } from "@/components/geree/landing/FinePrint";
import { ClauseFix } from "@/components/home/ClauseFix";
import { DocSamples } from "@/components/home/DocSamples";
import { FeeCalculator } from "@/components/home/FeeCalculator";
import { Laws } from "@/components/home/Laws";
import { LawLibrary } from "@/components/home/LawLibrary";
import { TypeIcon } from "@/components/home/TypeIcon";
import { DoorChooser } from "@/components/huvi/DoorChooser";
import { TalkEnd } from "@/components/TalkEnd";
import { tg } from "@/data/prices";
import { passOpen } from "@/lib/pass/config";
import { docsAre, PLAN_IDS, PLANS } from "@/lib/pass/plans";
import { draftConfig } from "@/lib/bichuuleh/config";
import { gereeConfig } from "@/lib/geree/config";
import { tierLabels } from "@/lib/geree/price";
import { gomdolConfig } from "@/lib/gomdol/config";
import { keepNote } from "@/lib/account/config";
import { chatConfig } from "@/lib/chat/config";
import { clauseConfig } from "@/lib/zaalt/config";
import { DOOR_CHOICES, restOf, type ChoiceDoor } from "@/lib/home/choices";
import { libraryFacts } from "@/lib/home/library";
import { OLD_NAME, SITE_NAME, SITE_URL, phone, phoneHref } from "@/lib/site";

// Үнэ, «Гэрээ бичүүлэх» нээлттэй эсэх env-ээс (gereeConfig, gomdolConfig, draftConfig) ажиллах үед уншигдана
export const dynamic = "force-dynamic";

/**
 * Нүүр (2026-12-23): анх орсон хүн эхлээд сайт юу хийдгийг (гарчиг), дараа нь өөрт тохирохыг («Танд юу
 * тохиолдов?»), хэрхэн явагдах, юу авахаа харна. Байдлуудыг цэсний үйлчилгээний нэрээр бүлэглэсэн —
 * цэс, нүүр хоёрт нэг зүйл хоёр өөр нэртэй байхгүй.
 * GEREE_V2=0 (яаралтай буцаалт) үед ч нүүр нээлттэй. «Гэрээ бичүүлэх» хаалттай (`drafting` false) үед энд огт гарахгүй.
 */
interface Door {
  href: ChoiceDoor;
  name: string;
  does: string;
  get: string[];
  /** Товчнуудын доорх мөр; өгөхгүй бол товчгүй үлдсэн төрлүүдийн нэр */
  note?: string;
  price: string;
  priceNote?: string;
  /** Захиалахаас өмнө үнэгүй туршиж үзэх */
  free?: { href: string; label: string };
  cta: string;
}

const steps = (drafting: boolean) => [
  { t: "Зургаа оруулаарай, эсвэл асуултад хариулаарай", d: "Утсаараа хийж болно. Асуултад хариулахад ихэвчлэн 10 минут хүрэхгүй." },
  { t: "Төлбөрөө төлөөрэй", d: "QPay эсвэл банкны аппаар нэг удаа төлнө. Бүртгүүлэх шаардлагагүй." },
  { t: "Бэлэн бичгээ аваарай", d: drafting ? "Ихэвчлэн хэдэн минутад бэлэн болно. Уншиж шалгаад, хэвлэж эсвэл PDF болгоорой. Гэрээнд хоёр тал гарын үсэг зурна, бусад бичгээ өөрөө өгнө." : "AI ихэвчлэн хэдэн минутад бичнэ. Уншиж шалгаад, хэвлэж эсвэл PDF болгоод өөрөө өгөөрэй." },
];

const facts = (drafting: boolean) => [
  { t: "Бичгийг хуульч биш, AI бэлддэг", d: `Тиймээс загвар, мэдээлэл гэж үзээрэй. Хуулийн зөвлөгөөг орлохгүй тул чухал шийдвэр гаргахаасаа өмнө хуульчаас асуугаарай.${drafting ? " «Гэрээ бичүүлэх»-ийн зээл, байр, машин, ажлын загварын үндсэн заалтыг AI биш, бид урьдчилан бичсэн. Гэхдээ энэ нь ч бас загвар." : ""}` },
  { t: "Гомдлоо нэг удаа үнэгүй дахин бичүүлнэ", d: "Бичгүүд бэлэн болсны дараа хариултаа засаж, эсвэл AI-ийн нэмэлт асуултад хариулаад дахин бичүүлж болно." },
  ...(drafting ? [{ t: "Бичүүлсэн гэрээгээ үнэгүй засаж болно", d: "Гэрээ бичүүлсэн бол дүн, хугацаа, сонголтоо 30 хоногийн турш хэдэн ч удаа өөрөө засаж болно. Нэмэлт тохиролцоогоо AI-аар нэг удаа үнэгүй дахин найруулуулж болно." }] : []),
  { t: "Бичгүүд тань 30 хоногийн дараа устна", d: `Зөвхөн танд өгсөн нууц линкээр нээгдэнэ. Хүссэн үедээ «Одоо устгах» дарж болно.${keepNote()}` },
  { t: "Бичиг гарахгүй бол мөнгийг тань буцаана", d: "Зураг уншигдахгүй, мэдээлэл дутуу бол үнэгүй дахин илгээж болно. Тэгээд ч бичиг гарахгүй бол бидэнд хэлээрэй, төлбөрийг тань буцаана. Бэлэн болсон бичгийн төлбөрийг буцаадаггүй." },
];

/** Эхний дэлгэцийн гурван баталгаа — доорх «Ямар хуульд үндэслэдэг вэ?», `facts`-ийн товчлол. Шинэ амлалт энд нэмэхгүй */
const ASSURANCES = [
  "Хуулийн ишлэл бүрийг legalinfo.mn-тэй тулгадаг",
  "Бичиг гарахгүй бол бидэнд хэлээрэй, төлбөрийг буцаана",
  "Бичиг тань 30 хоногийн дараа устна",
];

const HERO_BTN = "min-h-[64px] w-full flex-col !gap-0.5 py-2.5 text-center";
const H2 = "text-[28px] font-bold leading-tight tracking-tight sm:text-4xl";

function DoorCard({ d }: { d: Door }) {
  const choices = DOOR_CHOICES[d.href];
  return (
    <li className="card flex min-w-0 flex-col p-5 sm:p-6">
      <h4 className="text-[22px] font-bold leading-tight tracking-tight text-ink">{d.name}</h4>
      <p className="mt-2 flex-1 text-[15px] leading-relaxed">{d.does}</p>
      <ul aria-label="Төрлөө сонгох" className={`mt-4 grid gap-2 ${choices.length % 3 ? "grid-cols-2" : "grid-cols-3"}`}>
        {choices.map((x) => (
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
      <p className="mt-3 text-[14px] leading-snug text-muted lg:min-h-[2.75em]">{d.note ?? `Бас: ${restOf(d.href).join(" · ")}`}</p>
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
      {d.free && (
        <Link href={d.free.href} className="link mt-2 inline-flex min-h-[44px] items-center justify-center text-center text-[15px]">
          {d.free.label}
        </Link>
      )}
    </li>
  );
}

export default async function HomePage() {
  const library = await libraryFacts();
  const { pricing } = gereeConfig();
  const c = gomdolConfig();
  const { enabled: drafting, priceMnt: draftMnt } = draftConfig();
  const { enabled: clause } = clauseConfig();
  const { enabled: chat } = chatConfig();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: SITE_NAME,
    alternateName: OLD_NAME,
    url: SITE_URL,
    areaServed: "Монгол Улс",
    description:
      `Хувь хүнд зориулсан AI үйлчилгээ: гарын үсэг зурахаас өмнө гэрээ шалгах; ${drafting ? "гэрээ, өргөдөл, итгэмжлэл зэрэг бичиг бичих; " : ""}гэрээ хийсэн эсвэл бичгээр гэрээгүй маргаанд тайлан, шаардлага, нэхэмжлэл бичих.`,
  };
  // Бүгд нэг хэрэгт гардаг бичгүүд — нэрсийг доорх «Та юу авах вэ?» хэсэг тайлбарлана
  const three = ["тайлан", "шаардлага", "нэхэмжлэл"];
  const groups: { id?: string; service: string; when: string; doors: Door[] }[] = [
    {
      service: "Гэрээ шалгах",
      when: "Гарын үсэг зурахаас өмнө",
      doors: [
        {
          href: "/geree",
          name: drafting ? "Бэлэн гэрээнд гарын үсэг зурах гэж байна" : "Гэрээ хийх гэж байна",
          does: "Гэрээнийхээ зургийг оруулаарай. Эрсдэлтэй заалт, дутуу зүйлийг олж, яаж засуулахыг хэлж өгнө.",
          get: ["тайлан", "гэрээг засуулах санал"],
          price: tg(pricing.baseMnt),
          priceNote: `${tierLabels(pricing).large} бол ${tg(pricing.largeMnt)}`,
          cta: "Гэрээгээ шалгуулах",
          ...(clause ? { free: { href: "/zaalt", label: "Эхлээд нэг заалтаа үнэгүй шалгуулах" } } : {}),
        },
      ],
    },
    ...(drafting
      ? [
          {
            service: "Гэрээ бичүүлэх",
            when: "Бэлэн гэрээ байхгүй үед",
            doors: [
              {
                href: "/geree-bichuuleh" as const,
                name: "Бэлэн гэрээ байхгүй, бичүүлэх гэж байна",
                does: "Юу тохирсноо асуултад хариулж хэлээрэй. Үндсэн заалтыг нь хуультай тулгасан гэрээ гарна. Нэрээ бөглөөд хоёулаа гарын үсэг зурна.",
                note: "Нэхэмжлэл, гомдол, өргөдөл, итгэмжлэл зэрэг өөр бичгийг ч өөрийн үгээр хэлээд бичүүлж болно",
                get: ["гэрээ", "хавсралт", "энгийн тайлбар"],
                price: tg(draftMnt),
                cta: "Гэрээгээ бичүүлэх",
              },
            ],
          },
        ]
      : []),
    {
      id: "gomdol-bichih",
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="overflow-hidden">
        <div className="container-page grid gap-x-12 gap-y-8 pt-6 sm:pt-14 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h1 className={`font-bold leading-[1.08] tracking-tight ${drafting ? "text-[clamp(25px,8.1vw,35px)] sm:text-[42px] xl:text-[46px]" : "text-[clamp(27px,8.8vw,38px)] sm:text-5xl xl:text-[52px]"}`}>
              <span className="block">{drafting ? "Гэрээ бичиж, шалгаж," : "Гэрээг тань шалгаж,"}</span> <span className="block">гомдол бичиж өгье.</span>
            </h1>
            <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-text sm:mt-5 sm:text-lg">
              Зургаа оруулах эсвэл асуултад хариулахад AI хуулийн үндэслэлтэй бичгийг бэлдэж өгнө.
            </p>
            {/* Утсанд товчнууд зургийн өмнө — жижиг дэлгэцэд ч бүгд эхний дэлгэцэд багтана */}
            <div className={`mt-4 grid max-w-md gap-3 sm:mt-7 md:max-lg:max-w-none ${drafting ? "md:max-lg:grid-cols-3" : "md:max-lg:grid-cols-2"}`}>
              <Link href="/geree" className={`btn-primary ${HERO_BTN}`}>
                <span className="block text-[17px] font-bold leading-tight">Гэрээ шалгуулах</span>{" "}
                <span className="block text-[13px] font-medium leading-snug">Гарын үсэг зурахаас өмнө · {tg(Math.min(pricing.baseMnt, pricing.largeMnt))}-өөс</span>
              </Link>
              {drafting && (
                <Link href="/geree-bichuuleh" className={`btn-ghost ${HERO_BTN}`}>
                  <span className="block text-[17px] font-bold leading-tight">Гэрээ бичүүлэх</span>{" "}
                  <span className="block text-[13px] font-medium leading-snug">Бэлэн гэрээ байхгүй үед · {tg(draftMnt)}</span>
                </Link>
              )}
              <a href="#gomdol-bichih" className={`btn-dark ${HERO_BTN}`}>
                <span className="block text-[17px] font-bold leading-tight">Гомдол бичүүлэх</span>{" "}
                <span className="block text-[13px] font-medium leading-snug">Асуудал гарсны дараа · {tg(Math.min(c.priceMnt, c.signedPriceMnt))}-өөс</span>
              </a>
            </div>
            <ul className="mt-4 space-y-1.5 text-[15px] leading-snug text-ink sm:mt-6">
              {ASSURANCES.map((x) => (
                <li key={x} className="flex gap-2.5">
                  <svg viewBox="0 0 20 20" className="mt-px h-[18px] w-[18px] shrink-0 text-accent-strong" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m4 10.5 4 4 8-9" />
                  </svg>
                  {x}
                </li>
              ))}
            </ul>
            <p className="mt-1 flex flex-wrap items-center gap-x-6 text-[15px] text-ink sm:mt-3">
              <span>
                Асуух зүйл байвал:{" "}
                <a href={phoneHref} className="link inline-flex min-h-[44px] items-center whitespace-nowrap px-1">
                  {phone}
                </a>
              </span>
              <a href="#jishee" className="link hidden min-h-[44px] items-center sm:inline-flex">
                Жишээ бичиг үзэх
              </a>
            </p>
            <p className="text-[14px] leading-snug text-muted">Бүртгүүлэх шаардлагагүй. AI-ийн бэлдсэн загвар, хуулийн зөвлөгөө биш.</p>
          </div>
          <FinePrint crop />
        </div>
      </section>

      {library && <LawLibrary facts={library} chat={chat} />}

      <section id="songolt" aria-labelledby="songolt-h" className="container-page mt-10 scroll-mt-20 sm:mt-16">
        <h2 id="songolt-h" className={H2}>
          Танд юу тохиолдов?
        </h2>
        <p className="mt-2 text-[16px] text-text">Өөрт тохирохоо сонгоорой, шууд эхэлнэ.</p>
        <div className={`mt-6 grid gap-8 lg:gap-x-4 ${drafting ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}>
          {groups.map((g) => (
            <div key={g.service} id={g.id} data-service={g.service} className={`scroll-mt-20 flex flex-col ${g.doors.length > 1 ? "lg:col-span-2" : ""}`}>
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
          <DoorChooser drafting={drafting} />
          {chat && (
            <Link href="/chat" className="link inline-block py-2 text-[15px]">
              Хуулийн асуултаа AI чатаас үнэгүй асуух
            </Link>
          )}
          <Link href="/minii-bichig" className="link inline-block py-2 text-[15px]">
            Өмнө захиалсан бичгээ нээх
          </Link>
        </div>
      </section>

      {passOpen() && (
        <section id="bagts" aria-labelledby="bagts-h" className="container-page mt-16 scroll-mt-20 sm:mt-24">
          <h2 id="bagts-h" className={H2}>
            Багц: бичиг, AI чат хамтдаа
          </h2>
          <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-text">
            Хэд хэдэн бичиг, олон хуулийн асуулттай бол тохиромжтой. Нэг бичиг гэдэг нь {docsAre(drafting)}, алийг нь ч сонгож болно.
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {PLAN_IDS.map((id) => (
              <li key={id} className="card flex flex-col p-5">
                <h3 className="text-[17px] font-bold">{PLANS[id].label}</h3>
                <p className="mt-1 text-2xl font-bold text-ink">{tg(PLANS[id].priceMnt)}</p>
                <p className="mb-4 mt-2 text-[15px] leading-relaxed">
                  {PLANS[id].docs} бичиг
                  <br />
                  {PLANS[id].quota} хуулийн асуулт
                </p>
                <Link href={`/chat?erh=${id}`} className="btn-ghost mt-auto w-full" aria-label={`${PLANS[id].label} багц авах`}>
                  Авах
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-3xl text-[14px] leading-relaxed text-muted">
            Нэг удаа төлнө, автоматаар сунгагдахгүй. Багц Google-ээр нэвтэрсэн бүртгэлд тань хадгалагдана. Нэг л бичиг хэрэгтэй бол тусад нь, бүртгэлгүйгээр авч болно.{" "}
            <Link href="/terms#erh" className="link">
              Багцын нөхцөл
            </Link>
          </p>
        </section>
      )}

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
          {steps(drafting).map((s, i) => (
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
          {clause && (
            <p className="mt-6">
              <Link href="/zaalt" className="btn-primary">
                Өөрийн нэг заалтаа үнэгүй шалгуулах
              </Link>
            </p>
          )}
        </div>
      </section>

      <section id="jishee" aria-labelledby="jishee-h" className="container-page mt-16 scroll-mt-20 sm:mt-24">
        <h2 id="jishee-h" className={H2}>
          Та юу авах вэ?
        </h2>
        <DocSamples drafting={drafting} />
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
          {facts(drafting).map((f) => (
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
