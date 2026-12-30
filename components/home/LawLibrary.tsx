import Link from "next/link";
import type { LibraryFacts } from "@/lib/home/library";

const num = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0");

/** Хуулийн сангийн хэмжээ: тоо нь сангаас шууд, гараар бичихгүй (lib/home/library.ts) */
export function LawLibrary({ facts, chat }: { facts: LibraryFacts; chat: boolean }) {
  const items = [
    { n: num(facts.laws), t: "хууль, тогтоол", d: "Одоо мөрдөгдөж байгаа" },
    { n: num(facts.articles), more: "гаруй", t: "хуулийн зүйл", d: "legalinfo.mn-ийн албан эх" },
    { n: "7", more: "хоног тутам", t: "шинэчилнэ", d: "Хууль бүрийг эхтэй нь дахин тулгана" },
  ];
  return (
    <section id="huuliin-san" aria-labelledby="library-h" className="mt-16 scroll-mt-20 bg-bg py-11 sm:mt-24 sm:py-16">
      <div className="container-page">
        <h2 id="library-h" className="text-[24px] font-semibold leading-tight tracking-[-0.012em] sm:text-[28px]">
          Монголын хуулиуд нэг дор
        </h2>
        <ul className="mt-6 grid gap-x-10 gap-y-6 sm:mt-8 md:grid-cols-3">
          {items.map((x) => (
            <li key={x.t}>
              <p className="font-display text-[38px] font-semibold leading-[1.1] tracking-[-0.012em] text-ink md:text-[34px] lg:text-[42px] xl:text-[46px]">
                {x.n}
                {x.more && ` ${x.more}`}
              </p>
              <p className="mt-2 text-[17px] font-semibold leading-snug text-ink">{x.t}</p>
              <p className="mt-0.5 text-[15px] leading-snug text-muted">{x.d}</p>
            </li>
          ))}
        </ul>
        {chat && (
          <Link href="/chat" className="link mt-5 inline-flex min-h-[44px] items-center text-[15px]">
            Хуулийн асуултаа үнэгүй асуух
          </Link>
        )}
      </div>
    </section>
  );
}
