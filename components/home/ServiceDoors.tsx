import Link from "next/link";
import type { ServiceSlug } from "@/data/packages";
import { PRICE } from "@/data/prices";
import { Reveal } from "@/components/Reveal";
import { AddonsStrip } from "./AddonsStrip";

/** Нүүрний "хаалганууд" — дэлгэрэнгүйг тус тусын хуудас руу */
const doors: { slug: ServiceSlug; label: string; situation: string; text: string; link: string }[] = [
  {
    slug: "delivery",
    label: "Хүргэлт",
    situation: "Өдөрт 15+ захиалгатай, хүргэлтийн жолоочгүй бол",
    text: `Төлбөр нь баталгаажсан захиалгыг тань бид өдөртөө хүргэнэ — барааг дэлгүүрээс тань авна. 1 хүргэлт ${PRICE.delivery}.`,
    link: "Хүргэлтийн хуудас",
  },
  {
    slug: "fleet",
    label: "Хүргэлтийн апп",
    situation: "Өөрийн жолоочтой, хэн хаана явааг мэдмээр бол",
    text: `Захиалгаа жолоочдоо өгнө — жолооч утсаараа хүргэж, хүлээн авагч линкээр хянана. ${PRICE.fleet.upTo5} / сараас.`,
    link: "Хүргэлтийн аппын хуудас",
  },
  {
    slug: "subscription",
    label: "Давтан хүргэлт",
    situation: "Сар бүр авдаг бараа зардаг бол",
    text: `Худалдан авагч тань нэг удаа бүртгүүлнэ — хүргэлт бүрийн өмнө SMS-ээр QPay-ээр төлж авна. ${PRICE.subscription} / сар.`,
    link: "Давтан хүргэлтийн хуудас",
  },
  {
    slug: "web",
    label: "Вэб & систем",
    situation: "Instagram-аас гадуур ч захиалга авмаар бол",
    text: `QPay-тэй онлайн дэлгүүр эсвэл 1–2 хоногт бэлэн landing хуудас. Сарын төлбөртэй — ${PRICE.web.landing}-с.`,
    link: "Вэб & системийн хуудас",
  },
  {
    slug: "automation",
    label: "AI автоматжуулалт",
    situation: "Шөнийн 2 цагт ч чатад хариулмаар бол",
    text: "FB/IG хуудсанд тань тохируулж чатбот хийж өгнө — асуултад 24/7 хариулж, захиалгыг бүртгэдэг.",
    link: "Автоматжуулалтын хуудас",
  },
];

export function ServiceDoors() {
  return (
    <section id="services" aria-labelledby="services-title" className="container-page mt-16 scroll-mt-24 sm:mt-24">
      <Reveal className="max-w-2xl">
        <h2 id="services-title" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Танд аль нь хэрэгтэй вэ?
        </h2>
      </Reveal>
      {/* Хүргэлтийн хоёр сонголт (бид хүргэнэ / та өөрийн жолоочоор) эхний мөрөнд хосоороо, бусад нь доор гурвуулаа */}
      <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        {doors.map((d, i) => (
          <Reveal key={d.slug} className={`min-w-0 ${i < 2 ? "lg:col-span-3" : i === doors.length - 1 ? "md:col-span-2 lg:col-span-2" : "lg:col-span-2"}`}>
            <Link href={`/services/${d.slug}`} className="card card-hover flex h-full flex-col p-6">
              <span className="text-sm text-muted">{d.label}</span>
              <span className="mt-2 text-xl font-bold leading-snug tracking-tight text-ink">{d.situation}</span>
              <span className="mt-3 flex-1 text-[15px] leading-relaxed">{d.text}</span>
              <span className="mt-6 self-start text-sm link">
                {d.link} →
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
      <AddonsStrip />
    </section>
  );
}
