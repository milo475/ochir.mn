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
    <section id="huuliin-san" aria-labelledby="library-h" className="container-page mt-10 scroll-mt-20 sm:mt-14">
      <div className="rounded-2xl bg-ink p-5 text-surface sm:p-8">
        <h2 id="library-h" className="text-[20px] font-bold leading-tight tracking-tight text-surface sm:text-2xl">
          Монголын хуулиуд нэг дор
        </h2>
        <ul className="mt-4 grid grid-cols-[auto_1fr] gap-y-4 sm:mt-6 sm:grid-cols-3">
          {items.map((x) => (
            <li key={x.t} className="border-surface/20 even:border-l even:pl-4 first:pr-4 last:col-span-2 last:border-t last:pt-4 sm:px-6 sm:first:pl-0 sm:last:col-span-1 sm:last:border-l sm:last:border-t-0 sm:last:pr-0 sm:last:pt-0">
              <p className="flex items-baseline gap-x-1.5 whitespace-nowrap leading-none">
                <span className="text-[27px] font-bold tracking-tight text-accent min-[360px]:text-[30px] sm:text-[32px] lg:text-[44px]">{x.n}</span>
                {x.more && <span className="text-[14px] font-semibold sm:text-[15px] lg:text-[17px]">{x.more}</span>}
              </p>
              <p className="mt-1.5 text-[16px] font-semibold leading-snug sm:text-[17px]">{x.t}</p>
              <p className="mt-0.5 text-[14px] leading-snug text-surface/75 sm:text-[15px]">{x.d}</p>
            </li>
          ))}
        </ul>
        {chat && (
          <Link href="/chat" className="mt-3 inline-flex min-h-[44px] items-center text-[15px] font-semibold text-accent underline underline-offset-4 focus-visible:outline-surface sm:mt-5">
            Хуулийн асуултаа үнэгүй асуух
          </Link>
        )}
      </div>
    </section>
  );
}
