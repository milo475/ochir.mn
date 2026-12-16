import Link from "next/link";
import { PRICE, tg } from "@/data/prices";
import { gereeConfig } from "@/lib/geree/config";
import { gomdolConfig } from "@/lib/gomdol/config";
import { Reveal } from "@/components/Reveal";
import { serviceGroups, type ServiceGroup } from "@/lib/nav";
import { AddonsStrip } from "./AddonsStrip";

/** Нүүрний "хаалганууд" — бизнесийн 2 бүлэг × 3 (12/12) + «Хувь хүнд» (12/14), дэлгэрэнгүйг тус тусын хуудас руу */
type Door = { href: string; label: string; situation: string; text: string; link: string };

const doors: Record<ServiceGroup["id"], Door[]> = {
  delivery: [
    {
      href: "/services/delivery",
      label: "Хүргэлт",
      situation: "Өдөрт 15+ захиалгатай, хүргэлтийн жолоочгүй бол",
      text: `Төлбөр нь баталгаажсан захиалгыг тань бид өдөртөө хүргэнэ — барааг дэлгүүрээс тань авна. 1 хүргэлт ${PRICE.delivery}.`,
      link: "Хүргэлтийн хуудас",
    },
    {
      href: "/services/fleet",
      label: "Хүргэлтийн апп",
      situation: "Өөрийн жолоочтой, хэн хаана явааг мэдмээр бол",
      text: `Захиалгаа жолоочдоо өгнө — жолооч утсаараа хүргэж, хүлээн авагч линкээр хянана. ${PRICE.fleet.upTo5} / сараас.`,
      link: "Хүргэлтийн аппын хуудас",
    },
    {
      href: "/services/subscription",
      label: "Давтан хүргэлт",
      situation: "Сар бүр авдаг бараа зардаг бол",
      text: `Худалдан авагч тань нэг удаа бүртгүүлнэ — хүргэлт бүрийн өмнө SMS-ээр QPay-ээр төлж авна. ${PRICE.subscription} / сар.`,
      link: "Давтан хүргэлтийн хуудас",
    },
  ],
  digital: [
    {
      href: "/services/web",
      label: "Вэб сайт",
      situation: "Instagram-аас гадуур ч захиалга авмаар бол",
      text: `QPay-тэй онлайн дэлгүүр эсвэл 1–2 хоногт бэлэн landing хуудас. Сарын төлбөртэй — ${PRICE.web.landing}-с.`,
      link: "Вэб сайтын хуудас",
    },
    {
      href: "/services/system",
      label: "Систем",
      situation: "Захиалга, үлдэгдлээ Excel, дэвтэрт хөтөлж байвал",
      text: `Захиалга, агуулах, ажилтны эрх, тайланг нэг системд — утаснаас ч харна. ${PRICE.web.system} / сар.`,
      link: "Системийн хуудас",
    },
    {
      href: "/services/automation",
      label: "AI автоматжуулалт",
      situation: "Шөнийн 2 цагт ч чатад хариулмаар бол",
      text: "FB/IG хуудсанд тань тохируулж чатбот хийж өгнө — асуултад 24/7 хариулж, захиалгыг бүртгэдэг.",
      link: "Автоматжуулалтын хуудас",
    },
  ],
  // «Хувь хүнд» — хүний байдлаар 3 хаалга (2026-12-16)
  personal: [
    {
      href: "/services/geree",
      label: "Гэрээ хийх гэж байна",
      situation: "Гарын үсэг зурахаас өмнө",
      text: `Гэрээгээ утсаараа оруул — AI эрсдэлтэй заалт, дутуу зүйлийг хуулийн албан ёсны тексттэй нь гаргаж, нөгөө талд өгөх өөрчлөлтийн санал бэлдэнэ. Нэг гэрээ ${tg(gereeConfig().pricing.baseMnt)}-с.`,
      link: "Гэрээ шалгах хуудас",
    },
    {
      href: "/margaan",
      label: "Гэрээ хийсэн",
      situation: "Гарын үсэг зурсан, асуудал гарсан",
      text: `Гэрээгээ оруулаад асуултад хариулахад AI гэрээний заалтыг иш татсан тайлан, шаардлага, шүүхэд өгөх нэхэмжлэл бэлдэнэ. Нэг хэрэг ${tg(gomdolConfig().signedPriceMnt)}.`,
      link: "Гэрээгээ оруулах",
    },
    {
      href: "/services/gomdol",
      label: "Гэрээ хийгээгүй",
      situation: "Дэлгүүр, үйлчилгээ, амаар тохирсон ажил",
      text: `Асуултад алхам алхмаар хариулахад AI тайлан, эсрэг талд өгөх шаардлага, шүүхэд өгөх нэхэмжлэл бэлдэнэ — та уншаад өөрөө өгнө. Нэг хэрэг ${tg(gomdolConfig().priceMnt)}.`,
      link: "Гомдол бичих хуудас",
    },
  ],
};

export function ServiceDoors() {
  return (
    <section id="services" aria-labelledby="services-title" className="container-page mt-16 scroll-mt-24 sm:mt-24">
      <Reveal className="max-w-2xl">
        <h2 id="services-title" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Танд аль нь хэрэгтэй вэ?
        </h2>
      </Reveal>
      {serviceGroups.map((g, gi) => (
        <div key={g.id} className={gi === 0 ? "mt-10" : "mt-14"}>
          <Reveal>
            <h3 className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink">
              {g.label}
              {g.id === "personal" && <span className="tag border-accent text-accent-strong">Шинэ</span>}
            </h3>
          </Reveal>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">
            {doors[g.id].map((d) =>
              doors[g.id].length === 1 ? (
                // Бүлэгт ганц үйлчилгээ бол бүтэн өргөнөөр — гуравны нэг карт шиг дарагдахгүй
                <Reveal key={d.href} as="li" className="min-w-0 md:col-span-3">
                  <Link href={d.href} className="card card-hover grid h-full gap-3 p-6 md:grid-cols-2 md:gap-x-10 md:p-8">
                    <span className="flex flex-col">
                      <span className="text-sm text-muted">{d.label}</span>
                      <span className="mt-2 text-2xl font-bold leading-snug tracking-tight text-ink">{d.situation}</span>
                    </span>
                    <span className="flex flex-col">
                      <span className="text-[15px] leading-relaxed">{d.text}</span>
                      <span className="mt-6 self-start text-sm link">{d.link} →</span>
                    </span>
                  </Link>
                </Reveal>
              ) : (
                <Reveal key={d.href} as="li" className="min-w-0">
                  <Link href={d.href} className="card card-hover flex h-full flex-col p-6">
                    <span className="text-sm text-muted">{d.label}</span>
                    <span className="mt-2 text-xl font-bold leading-snug tracking-tight text-ink">{d.situation}</span>
                    <span className="mt-3 flex-1 text-[15px] leading-relaxed">{d.text}</span>
                    <span className="mt-6 self-start text-sm link">
                      {d.link} →
                    </span>
                  </Link>
                </Reveal>
              ),
            )}
          </ul>
          {/* Хүргэлтийн нэмэлт үйлчилгээ — хүргэлтийн бүлгийн доор */}
          {g.id === "delivery" && <AddonsStrip />}
        </div>
      ))}
    </section>
  );
}
