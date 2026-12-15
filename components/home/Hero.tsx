import Link from "next/link";
import { IsometricCity } from "@/components/IsometricCity";
import { InstagramIcon, MessengerIcon } from "@/components/SocialIcons";
import { tg } from "@/data/prices";
import { gereeConfig } from "@/lib/geree/config";
import { serviceGroups, type ServiceGroup } from "@/lib/nav";
import { instagramDmUrl, messengerUrl } from "@/lib/site";

/** Нүүрний дээд хэсэгт 3 бүлэг бүгд (хувь хүнийх ч) шууд харагдана (12/15) — бүлэг бүр хэнд вэ */
const groupLead: Record<ServiceGroup["id"], string> = {
  delivery: "Онлайн дэлгүүрт, Улаанбаатарт",
  digital: "Бизнесээ онлайнд гаргах",
  personal: "Өдөр тутмын хэрэгцээнд",
};

export function Hero() {
  const gereeFrom = tg(gereeConfig().pricing.baseMnt);
  return (
    <section>
      <div className="container-page pb-0 pt-12 sm:pt-16 lg:pt-20">
        <div className="mx-auto max-w-[760px] text-center">
          <p className="inline-flex items-center rounded-full border border-line px-3 py-1 text-xs text-muted">Бизнест ч, хувь хүнд ч</p>
          <h1 className="mt-5 text-balance text-[36px] font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[56px]">
            Хүргэлт, вэб, AI, <span className="whitespace-nowrap">хувь хүний</span> хэрэгцээ —{" "}
            <span className="text-accent-strong">нэг дор</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-balance text-[16px] leading-relaxed text-text sm:text-lg">
            Онлайн бизнест хүргэлт, вэб сайт, систем, чатбот. <span className="whitespace-nowrap">Хувь хүнд</span> гэрээ
            шалгах зэрэг өдөр тутмын хэрэгцээнд тусална.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/order" className="btn-primary">
              Багцаа сонгох
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10m-4-4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <a href={messengerUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost sm:w-60">
              <MessengerIcon className="h-[18px] w-[18px]" />
              Messenger-ээр бичих
            </a>
            <a href={instagramDmUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost sm:w-60">
              <InstagramIcon className="h-[18px] w-[18px]" />
              Instagram-аар бичих
            </a>
          </div>
        </div>
        <nav aria-label="Үйлчилгээний бүлгүүд" className="mx-auto mt-10 grid max-w-[960px] gap-3 sm:grid-cols-3">
          {serviceGroups.map((g) => (
            <div key={g.id} className="card p-5">
              <p className="flex items-center gap-2 text-base font-bold text-ink">
                {g.label}
                {g.id === "personal" && <span className="tag border-accent text-accent-strong">Шинэ</span>}
              </p>
              <p className="mt-1 text-sm text-muted">{groupLead[g.id]}</p>
              {g.id === "personal" && (
                <p className="mt-3 text-[15px] leading-relaxed">
                  Гэрээгээ гарын үсэг зурахаас өмнө AI-аар шалгуулна. Нэг гэрээ {gereeFrom}-с.
                </p>
              )}
              <ul className="mt-3 space-y-2">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link href={it.href} className="link text-[15px]">
                      {it.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="canvas mx-auto mt-10 max-w-[1200px] px-4 pb-4 pt-5 sm:mt-12 sm:px-6 sm:pt-6">
          <IsometricCity />
        </div>
      </div>
    </section>
  );
}
