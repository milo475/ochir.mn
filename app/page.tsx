import Link from "next/link";
import { sampleReport } from "@/components/geree/landing/sample";
import { samplePapers } from "@/components/gomdol/landing/sample";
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
import { CONTRACT_OPTIONS } from "@/lib/bichuuleh/catalog";
import { gereeConfig } from "@/lib/geree/config";
import { CHECK_OPTIONS } from "@/lib/geree/options";
import { tierLabels } from "@/lib/geree/price";
import { gomdolConfig } from "@/lib/gomdol/config";
import { PROBLEM_OPTIONS } from "@/lib/gomdol/v2/options";
import { keepNote } from "@/lib/account/config";
import { chatConfig } from "@/lib/chat/config";
import { clauseConfig } from "@/lib/zaalt/config";
import { DOOR_CHOICES, restOf, type ChoiceDoor } from "@/lib/home/choices";
import { libraryFacts } from "@/lib/home/library";
import { OLD_NAME, SITE_NAME, SITE_URL, phone, phoneHref } from "@/lib/site";

// Үнэ, «Гэрээ бичүүлэх» нээлттэй эсэх env-ээс (gereeConfig, gomdolConfig, draftConfig) ажиллах үед уншигдана
export const dynamic = "force-dynamic";

/**
 * Нүүр (2026-12-23, байрлал 2026-12-30): анх орсон хүн эхлээд сайт юу хийдгийг (гарчиг), гурван үйлчилгээ, үнийг
 * (самбар), дараа нь өөрт тохирохыг («Танд юу тохиолдов?»), хэрхэн явагдах, юу авахаа харна. Байдлуудыг цэсний үйлчилгээний нэрээр бүлэглэсэн —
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
}
interface Group {
  id?: string;
  service: string;
  when: string;
  /** Эхний дэлгэцийн самбарт: юу хийж өгөх, хамгийн бага үнэ, хаашаа очих */
  panel: { text: string; price: string; href: string };
  doors: Door[];
}

const steps = (drafting: boolean) => [
  { t: "Зургаа оруулаарай, эсвэл асуултад хариулаарай", d: "Утсаараа хийж болно. Асуултад хариулахад ихэвчлэн 10 минут хүрэхгүй." },
  { t: "Төлбөрөө төлөөрэй", d: "QPay эсвэл банкны аппаар нэг удаа төлнө. Бүртгүүлэх шаардлагагүй." },
  { t: "Бэлэн бичгээ аваарай", d: drafting ? "Ихэвчлэн хэдэн минутад бэлэн болно. Уншиж шалгаад, хэвлэж эсвэл PDF болгоорой. Гэрээнд хоёр тал гарын үсэг зурна, бусад бичгээ өөрөө өгнө." : "Ихэвчлэн хэдэн минутад бэлэн болно. Уншиж шалгаад, хэвлэж эсвэл PDF болгоод өөрөө өгөөрэй." },
];

const facts = (drafting: boolean) => [
  { t: "Бичгийг хуульч биш, програм бүрдүүлдэг", d: "Гэрээ, гомдол, нэхэмжлэлийг хуультай тулгаж урьдчилан бичсэн заалтаас програм бүрдүүлнэ. AI зөвхөн оруулсан гэрээг тань уншихад, чатад хуулийг тайлбарлахад ашиглагдана. Загвар, мэдээлэл гэж үзээрэй: хуулийн зөвлөгөөг орлохгүй тул чухал шийдвэр гаргахаасаа өмнө хуульчаас асуугаарай." },
  { t: "Гомдлоо нэг удаа үнэгүй дахин бичүүлнэ", d: "Бичгүүд бэлэн болсны дараа хариултаа засаад дахин гаргуулж болно." },
  ...(drafting ? [{ t: "Бичүүлсэн гэрээгээ үнэгүй засаж болно", d: "Гэрээ бичүүлсэн бол дүн, хугацаа, сонголтоо 30 хоногийн турш хэдэн ч удаа өөрөө засаж болно." }] : []),
  { t: "Бичгүүд тань 30 хоногийн дараа устна", d: `Зөвхөн танд өгсөн нууц линкээр нээгдэнэ. Хүссэн үедээ «Одоо устгах» дарж болно.${keepNote()}` },
  { t: "Бичиг гарахгүй бол мөнгийг тань буцаана", d: "Зураг уншигдахгүй, мэдээлэл дутуу бол үнэгүй дахин илгээж болно. Тэгээд ч бичиг гарахгүй бол бидэнд хэлээрэй, төлбөрийг тань буцаана. Бэлэн болсон бичгийн төлбөрийг буцаадаггүй." },
];

/** Эхний дэлгэцийн гурван баталгаа — доорх «Ямар хуульд үндэслэдэг вэ?», `facts`-ийн товчлол. Шинэ амлалт энд нэмэхгүй */
const ASSURANCES = [
  "Хуулийн ишлэл бүрийг legalinfo.mn-тэй тулгадаг",
  "Бичиг гарахгүй бол бидэнд хэлээрэй, төлбөрийг буцаана",
  "Бичиг тань 30 хоногийн дараа устна",
];

const H2 = "text-[30px] font-semibold leading-[1.14] tracking-[-0.012em] text-balance sm:text-[40px]";

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** Жагсаалтын мөрийн толгой: нэр, үйлчилгээ, үнэ. Бүхэлдээ холбоос */
function RowLink({ href, name, service, price, priceNote }: { href: string; name: string; service: string; price: string; priceNote?: string }) {
  return (
    <Link href={href} className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[1fr_auto_auto] sm:gap-x-6">
      <span className="min-w-0">
        <h3 className="text-[19px] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4 sm:text-[20px]">{name}</h3>{" "}
        <span className="mt-0.5 block text-[15px] text-muted">{service}</span>
      </span>{" "}
      <span className="col-start-1 text-[17px] font-semibold text-ink sm:col-start-2 sm:text-right">
        {price}
        {priceNote && <span className="ml-2 text-[14px] font-normal text-muted sm:ml-0 sm:block">{priceNote}</span>}
      </span>
      <Arrow className="col-start-2 row-span-2 row-start-1 text-ink transition-transform group-hover:translate-x-1 sm:col-start-3 sm:row-span-1" />
    </Link>
  );
}

function DoorRow({ d, service }: { d: Door; service: string }) {
  return (
    <li className="border-t border-line py-6 sm:py-7">
      <RowLink href={d.href} name={d.name} service={service} price={d.price} priceNote={d.priceNote} />
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed">
        {d.does} <span className="font-semibold text-ink">Та авна:</span> {d.get.join(", ")}.
      </p>
      <ul aria-label="Төрлөө сонгох" className="mt-4 flex flex-wrap gap-2">
        {DOOR_CHOICES[d.href].map((x) => (
          <li key={x.type}>
            <Link
              href={`${d.href}?type=${x.type}`}
              aria-label={`${x.label}: ${d.name}`}
              className="flex min-h-[44px] items-center gap-2 rounded border border-line bg-surface px-3 text-[14px] font-semibold leading-tight text-ink transition-colors hover:border-ink hover:bg-bg"
            >
              <TypeIcon type={x.type} className="h-[19px] w-[19px] shrink-0 text-accent-strong" />
              {x.label}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">{d.note ?? `Бас: ${restOf(d.href).join(" · ")}. ${d.href === "/geree" ? "Өөр ямар ч гэрээг" : "Өөр ямар ч асуудлыг"} жагсаалтаас сонгож, эсвэл өөрөө бичиж болно`}</p>
      {d.free && (
        <Link href={d.free.href} className="link mt-1 inline-flex min-h-[44px] items-center text-[15px]">
          {d.free.label}
        </Link>
      )}
    </li>
  );
}

export default async function HomePage() {
  const [library, sample, papers] = await Promise.all([libraryFacts(), sampleReport(), samplePapers()]);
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
      `Хувь хүнд зориулсан хуулийн бичиг баримтын үйлчилгээ: гарын үсэг зурахаас өмнө гэрээ шалгах; ${drafting ? "гэрээ, өргөдөл, итгэмжлэл зэрэг бичиг бичих; " : ""}гэрээ хийсэн эсвэл бичгээр гэрээгүй маргаанд тайлан, шаардлага, нэхэмжлэл бичих.`,
  };
  // Бүгд нэг хэрэгт гардаг бичгүүд — нэрсийг доорх «Та юу авах вэ?» хэсэг тайлбарлана
  const three = ["тайлан", "шаардлага", "нэхэмжлэл"];
  const complaintMin = `${tg(Math.min(c.priceMnt, c.signedPriceMnt))}-өөс`;
  const groups: Group[] = [
    {
      service: "Гэрээ шалгах",
      when: "Гарын үсэг зурахаас өмнө",
      panel: {
        text: `Ямар ч гэрээний зургийг оруулаарай: ${CHECK_OPTIONS.length} төрлөөс сонгоно, эсвэл нэрийг нь өөрөө бичнэ. Эрсдэлтэй заалт, дутуу зүйлийг олж, яаж засуулахыг хэлнэ.`,
        price: `${tg(Math.min(pricing.baseMnt, pricing.largeMnt))}-өөс`,
        href: "/geree",
      },
      doors: [
        {
          href: "/geree",
          name: drafting ? "Бэлэн гэрээнд гарын үсэг зурах гэж байна" : "Гэрээ хийх гэж байна",
          does: "Гэрээнийхээ зургийг оруулаарай. Эрсдэлтэй заалт, дутуу зүйлийг олж, яаж засуулахыг хэлж өгнө.",
          get: ["тайлан", "гэрээг засуулах санал"],
          price: tg(pricing.baseMnt),
          priceNote: `${tierLabels(pricing).large} бол ${tg(pricing.largeMnt)}`,
          ...(clause ? { free: { href: "/zaalt", label: "Эхлээд нэг заалтаа үнэгүй шалгуулах" } } : {}),
        },
      ],
    },
    ...(drafting
      ? [
          {
            service: "Гэрээ бичүүлэх",
            when: "Бэлэн гэрээ байхгүй үед",
            panel: {
              text: `Юу тохирсноо асуултад хариулж хэлээрэй. ${CONTRACT_OPTIONS.length} төрлийн гэрээнээс сонгоно, эсвэл нэрийг нь өөрөө бичнэ.`,
              price: tg(draftMnt),
              href: "/geree-bichuuleh",
            },
            doors: [
              {
                href: "/geree-bichuuleh" as const,
                name: "Бэлэн гэрээ байхгүй, бичүүлэх гэж байна",
                does: "Юу тохирсноо асуултад хариулж хэлээрэй. Үндсэн заалтыг нь хуультай тулгасан гэрээ гарна. Нэрээ бөглөөд хоёулаа гарын үсэг зурна.",
                note: "Нэхэмжлэл, гомдол, өргөдөл, итгэмжлэл зэрэг өөр бичгийг ч өөрийн үгээр хэлээд бичүүлж болно",
                get: ["гэрээ", "хавсралт", "энгийн тайлбар"],
                price: tg(draftMnt),
              },
            ],
          },
        ]
      : []),
    {
      id: "gomdol-bichih",
      service: "Гомдол бичих",
      when: "Асуудал гарсны дараа",
      panel: {
        text: `Юу болсныг хэлээрэй: ${PROBLEM_OPTIONS.length} төрлийн асуудлаас сонгоно, эсвэл өөрөө бичнэ. Шаардлага, нэхэмжлэлийг хуулийн үндэслэлтэй нь бэлдэж өгнө.`,
        price: complaintMin,
        href: "#gomdol-bichih",
      },
      doors: [
        {
          href: "/margaan",
          name: "Гэрээ хийсэн, асуудал гарсан",
          does: "Гэрээгээ оруулаад асуултад хариулаарай. Гэрээний заалтыг тань иш татсан бичиг бэлдэж өгнө.",
          get: three,
          price: tg(c.signedPriceMnt),
        },
        {
          href: "/gomdol",
          name: "Гэрээ хийгээгүй, асуудал гарсан",
          does: "Юу болсныг асуултад хариулж хэлээрэй. Бичгээр хийсэн гэрээ байхгүй ч зүгээр.",
          get: three,
          price: tg(c.priceMnt),
        },
      ],
    },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="on-dark overflow-hidden bg-ink text-surface">
        <div className="container-page relative pb-[60px] pt-7 md:pb-[200px] md:pt-16">
          <div className="relative z-10">
            <h1 className="max-w-[640px] text-[clamp(31px,9.6vw,42px)] font-semibold leading-[1.13] tracking-[-0.012em] text-balance lg:text-[52px] xl:text-[64px]">
              {drafting ? "Гэрээ бичиж, шалгаж, гомдол бичиж өгье." : "Гэрээг тань шалгаж, гомдол бичиж өгье."}
            </h1>
            <p className="mt-4 max-w-[500px] text-[17px] leading-relaxed text-surface/80 md:mt-6 md:max-lg:max-w-[360px] lg:text-[19px]">
              Зургаа оруулах эсвэл асуултад хариулахад хуулийн үндэслэлтэй бичгийг бэлдэж өгнө.
            </p>
            <div className="mt-6 flex flex-col gap-3 md:mt-9 md:max-w-[310px] xl:max-w-none xl:flex-row">
              <Link href="/geree" className="btn-primary min-h-[54px] px-6 text-[16px]">
                Гэрээ шалгуулах <Arrow />
              </Link>
              {chat ? (
                <Link href="/chat" className="btn min-h-[54px] whitespace-nowrap border border-surface/45 !px-4 sm:!px-6 text-[16px] hover:border-surface hover:bg-surface/10">
                  Хуулийн асуулт үнэгүй асуух
                </Link>
              ) : (
                <a href="#gomdol-bichih" className="btn min-h-[54px] whitespace-nowrap border border-surface/45 !px-4 sm:!px-6 text-[16px] hover:border-surface hover:bg-surface/10">
                  Гомдол бичүүлэх
                </a>
              )}
            </div>
          </div>
          {/* Шударга ёсны хөшөө: логоны дүрс, дэвсгэргүй (public/brand/justice-*.webp) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/justice-1024.webp"
            srcSet="/brand/justice-640.webp 640w, /brand/justice-1024.webp 1024w"
            sizes="(min-width: 1280px) 580px, (min-width: 768px) 46vw, 320px"
            width={1024}
            height={1024}
            alt=""
            fetchPriority="high"
            className="pointer-events-none mx-auto -mb-[60px] mt-6 h-auto w-[min(320px,86%)] [mask-image:linear-gradient(#000_62%,transparent_96%)] md:absolute md:bottom-0 md:right-6 md:m-0 md:w-[46%] lg:w-[50%] xl:w-[580px]"
          />
        </div>
      </section>

      <section aria-label="Үйлчилгээ, үнэ" className="container-page relative z-10 -mt-[60px] md:-mt-[118px]">
        <ul className={`grid rounded bg-surface shadow-[0_24px_60px_-28px_rgb(var(--ink-rgb)/0.45)] max-md:border max-md:border-line ${groups.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {groups.map((g) => (
            <li key={g.service} data-panel={g.service} className="group relative flex flex-col border-line p-5 max-md:[&+li]:border-t md:p-6 md:[&+li]:border-l lg:p-8">
              <h2 className="text-[24px] font-semibold leading-tight tracking-[-0.012em] lg:text-[27px]">{g.service}</h2>
              <p className="mt-1 text-[15px] font-medium text-accent-strong">{g.when}</p>
              <p className="mt-3 flex-1 text-[15px] leading-relaxed">{g.panel.text}</p>
              <p className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4 font-semibold text-ink md:mt-6 md:max-lg:text-[15px]">
                <span className="whitespace-nowrap">{g.panel.price}</span>
                {/* Холбоос картыг бүхэлд нь хамарна */}
                <Link href={g.panel.href} className="inline-flex items-center gap-2 after:absolute after:inset-0">
                  <span className="sr-only">{g.service}: </span>
                  Эхлэх
                  <Arrow className="transition-transform group-hover:translate-x-1" />
                </Link>
              </p>
            </li>
          ))}
        </ul>
        {/* Багцын үнэ нүүрэнд ил: үйлчилгээний үнийн яг доор (эзний хүсэлт 2026-12-30) */}
        {passOpen() && (
          <section id="bagts" aria-labelledby="bagts-h" className="on-dark mt-5 scroll-mt-20 rounded bg-ink p-5 text-surface md:mt-6 lg:p-8">
            <h2 id="bagts-h" className="text-[24px] font-semibold leading-tight tracking-[-0.012em] text-surface lg:text-[27px]">
              Багц: бичиг, AI чат хамтдаа
            </h2>
            <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-surface/80">
              Хэд хэдэн бичиг, олон хуулийн асуулттай бол тохиромжтой. Нэг бичиг гэдэг нь {docsAre(drafting)}, алийг нь ч сонгож болно.
            </p>
            <ul className="mt-5 grid sm:grid-cols-3 sm:gap-4">
              {PLAN_IDS.map((id) => (
                <li key={id} className="flex items-center justify-between gap-4 border-t border-surface/20 py-4 sm:flex-col sm:items-stretch sm:rounded sm:border sm:p-5">
                  <div>
                    <h3 className="text-[16px] font-semibold text-surface">{PLANS[id].label}</h3>
                    <p className="mt-0.5 whitespace-nowrap font-display text-[29px] font-semibold leading-tight text-accent lg:text-[34px]">{tg(PLANS[id].priceMnt)}</p>
                    <p className="mt-1 text-[14px] leading-snug text-surface/85 sm:text-[15px]">
                      {PLANS[id].docs} бичиг, {PLANS[id].quota} хуулийн асуулт
                    </p>
                  </div>
                  <Link href={`/chat?erh=${id}`} className="btn-primary shrink-0 sm:mt-auto sm:w-full" aria-label={`${PLANS[id].label} багц авах`}>
                    Авах
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-surface/75 sm:mt-4">
              Нэг удаа төлнө, автоматаар сунгагдахгүй. Багц Google-ээр нэвтэрсэн бүртгэлд тань хадгалагдана. Нэг л бичиг хэрэгтэй бол тусад нь, бүртгэлгүйгээр авч болно.{" "}
              <Link href="/terms#erh" className="whitespace-nowrap font-semibold text-surface underline decoration-accent decoration-2 underline-offset-4">
                Багцын нөхцөл
              </Link>
            </p>
          </section>
        )}
        <ul className="mt-6 grid gap-x-8 gap-y-2 text-[15px] leading-snug md:mt-8 md:grid-cols-3">
          {ASSURANCES.map((x) => (
            <li key={x} className="flex gap-2.5">
              <svg viewBox="0 0 20 20" className="mt-px h-[18px] w-[18px] shrink-0 text-accent-strong" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m4 10.5 4 4 8-9" />
              </svg>
              {x}
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 text-[15px] md:mt-4">
          <p>
            Асуух зүйл байвал:{" "}
            <a href={phoneHref} className="link inline-flex min-h-[44px] items-center whitespace-nowrap px-1">
              {phone}
            </a>
          </p>
          <a href="#jishee" className="link inline-flex min-h-[44px] items-center">
            Жишээ бичиг үзэх
          </a>
          <p className="text-[14px] leading-snug text-muted">Бүртгүүлэх шаардлагагүй. Програмын бүрдүүлсэн загвар, хуулийн зөвлөгөө биш.</p>
        </div>
      </section>

      <section id="songolt" aria-labelledby="songolt-h" className="container-page mt-16 grid scroll-mt-20 gap-x-16 gap-y-6 sm:mt-24 lg:grid-cols-[300px_1fr] xl:grid-cols-[340px_1fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 id="songolt-h" className={H2}>
            Танд юу тохиолдов?
          </h2>
          <p className="mt-3 text-[16px] text-muted">Өөрт тохирохоо сонгоорой, шууд эхэлнэ.</p>
        </div>
        <div className="min-w-0">
          {groups.map((g) => (
            <div key={g.service} id={g.id} data-service={g.service} className="scroll-mt-20">
              <ul>
                {g.doors.map((d) => (
                  <DoorRow key={d.href} d={d} service={`${g.service} · ${g.when.toLocaleLowerCase("mn")}`} />
                ))}
              </ul>
            </div>
          ))}
          {chat && (
            <div className="border-t border-line py-6 sm:py-7">
              <RowLink href="/chat" name="Зүгээр л хуулийн асуулт байна" service="AI чат" price="Үнэгүй" />
            </div>
          )}
          <div className="border-t border-line py-6 sm:py-7">
            <RowLink href="/huuli" name="Хуулийг өөрөө уншиж, хаймаар байна" service="Хуулийн сан" price="Үнэгүй" />
          </div>
          <div className="border-t border-line py-6 sm:py-7">
            <RowLink href="/zaavar" name="Хураамж, алданги, хугацаагаа тооцмоор байна" service="Заавар, тооцоолуур" price="Үнэгүй" />
          </div>
          <div className="border-t border-line" />
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <DoorChooser drafting={drafting} />
            <Link href="/minii-bichig" className="link inline-block py-2 text-[15px]">
              Өмнө захиалсан бичгээ нээх
            </Link>
          </div>
        </div>
      </section>

      {library && <LawLibrary facts={library} chat={chat} />}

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

      <section aria-labelledby="fix-h" className="mt-16 bg-bg py-14 sm:mt-24 sm:py-20">
        <div className="container-page">
          <h2 id="fix-h" className={H2}>
            Гэрээний нэг заалт ингэж засагдана
          </h2>
          <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-text">Тайланд анхаарах заалтыг энгийн үгээр тайлбарлаж, хуульд хамаатай бол албан эхийг нь, засуулах үгийг нь хамт бичиж өгнө.</p>
          <ClauseFix report={sample} />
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
        <DocSamples drafting={drafting} report={sample} papers={papers} />
      </section>

      <section aria-labelledby="laws-h" className="on-dark mt-16 bg-ink py-14 text-surface sm:mt-24 sm:py-20">
        <div className="container-page">
          <h2 id="laws-h" className={`${H2} text-surface`}>
            Ямар хуульд үндэслэдэг вэ?
          </h2>
          <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-surface/85">
            Бичигт орсон хуулийн заалт бүрийг legalinfo.mn дээрх албан ёсны тексттэй програм тулгана. Таараагүйг нь бичигт оруулдаггүй. Нэр дээр нь дарвал албан эх нь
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
