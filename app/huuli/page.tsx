import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { LegalAid } from "@/components/laws/LegalAid";
import { SearchBox } from "@/components/laws/SearchBox";
import { chatConfig } from "@/lib/chat/config";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import { LEGAL_AID_LAWS } from "@/lib/guide/steps";
import { lawProblems, lawTexts } from "@/lib/laws/cited";
import { getLibrary } from "@/lib/laws/deps";
import { PAGE, lawHref, parseQuery, searchLaws, stem, type Hit } from "@/lib/laws/open";

export const dynamic = "force-dynamic";

const DESCRIPTION = "Монгол Улсын хүчин төгөлдөр хуулиудыг үнэгүй, хязгааргүй уншиж, үгээр нь хайгаарай. Эх бичвэр нь legalinfo.mn-ийнх, долоо хоног тутам шинэчлэгдэнэ.";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string }> }): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: "Хуулийн сан",
    description: DESCRIPTION,
    alternates: { canonical: "/huuli" },
    openGraph: { title: "Хуулийн сан | Vexo", description: DESCRIPTION, url: "/huuli" },
    // Хайлтын үр дүнгийн хуудсыг хайлтын системд бүртгүүлэхгүй
    ...(q ? { robots: { index: false, follow: true } } : {}),
  };
}

function Result({ h }: { h: Hit }) {
  return (
    <li className="card p-4 sm:p-5">
      <Link href={h.href} className="block">
        <p className="text-[13px] text-muted">{h.lawTitle}</p>
        <h3 className="mt-0.5 text-[16px] font-bold leading-snug text-ink">
          {h.number} {/^\d/.test(h.number) ? "дугаар зүйл" : ""}
          {h.title ? `. ${h.title}` : ""}
        </h3>
        {h.part && (
          <p className="mt-1.5 text-[15px] leading-relaxed">
            <span className="font-semibold">{h.part.num}.</span> {h.part.text}
          </p>
        )}
      </Link>
    </li>
  );
}

export default async function LawsPage({ searchParams }: { searchParams: Promise<{ q?: string; p?: string }> }) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim();
  const page = Math.max(1, Math.min(3, Number(sp.p) || 1));
  const library = getLibrary();
  const now = new Date();
  const [laws, found, aidTexts, aidOld] = await Promise.all([library.laws(), q ? searchLaws(library, q, now) : null, lawTexts(library, LEGAL_AID_LAWS), lawProblems(library, "guide:aid", now)]);
  // Хуулийн үг нь шалгаснаас хойш өөрчлөгдсөн бол тайлбарыг харуулахгүй
  const aid = aidOld.length ? {} : aidTexts;
  const stems = parseQuery(q).all.map(stem);
  // Зүйлийг нь шууд таньсан бол зөвхөн тэр хуулийг, үгүй бол нэр нь таарсан хуулиудыг санал болгоно
  const named = found?.direct && found.law ? [found.law] : q && stems.length ? laws.filter((l) => stems.every((s) => l.title.toLowerCase().includes(s))).slice(0, 8) : [];
  const core = new Set<string>(LAW_SOURCES.map((s) => s.code));
  const shown = found ? found.hits.slice((page - 1) * PAGE, page * PAGE) : [];
  const more = found ? found.hits.length > page * PAGE : false;
  const chat = chatConfig().enabled;

  return (
    <div className="container-page pt-8 sm:pt-12">
      <Breadcrumb items={[{ href: "/huuli", label: "Хуулийн сан" }]} />
      <div className="mx-auto mt-8 max-w-3xl">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight sm:text-5xl">Хуулийн сан</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-muted sm:text-lg">
          Хүчин төгөлдөр {laws.length} хуулийг үнэгүй, хязгааргүй уншиж, хайгаарай. Эх бичвэр нь legalinfo.mn-ийнх бөгөөд долоо хоног тутам тулгаж шинэчилдэг.
        </p>
        <div className="mt-6">
          <SearchBox q={q} />
        </div>

        {found && (
          <section className="mt-8" aria-live="polite">
            {found.direct && (
              <ul className="mb-4">
                <Result h={found.direct} />
              </ul>
            )}
            {named.length > 0 && (
              <div className="mb-5">
                <h2 className="text-[15px] font-bold">Нэр нь таарсан хууль</h2>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {named.map((l) => (
                    <li key={l.code}>
                      <Link href={lawHref(l.code)} className="inline-block rounded-full border border-line bg-surface px-3.5 py-2 text-[14px] text-ink hover:border-ink">
                        {l.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {shown.length > 0 ? (
              <>
                <h2 className="text-[15px] font-bold">
                  «{q}»: {found.total >= 200 ? "200-аас олон" : found.total} зүйл олдлоо
                </h2>
                <ul className="mt-3 space-y-3">
                  {shown.map((h) => (
                    <Result key={h.href} h={h} />
                  ))}
                </ul>
                <div className="mt-5 flex gap-3">
                  {page > 1 && (
                    <Link href={`/huuli?q=${encodeURIComponent(q)}&p=${page - 1}`} className="btn-ghost">
                      Өмнөх
                    </Link>
                  )}
                  {more && page < 3 && (
                    <Link href={`/huuli?q=${encodeURIComponent(q)}&p=${page + 1}`} className="btn-ghost">
                      Дараах
                    </Link>
                  )}
                </div>
                {found.total > PAGE * 3 && <p className="mt-3 text-[14px] text-muted">Олон зүйл олдсон тул эхний {PAGE * 3}-ыг харууллаа. Үг нэмж нарийсгаарай.</p>}
              </>
            ) : (
              !found.direct &&
              named.length === 0 && (
                <div className="card p-5 text-[15px] leading-relaxed">
                  <p className="font-bold">«{q}» гэсэн үгтэй зүйл олдсонгүй.</p>
                  <p className="mt-1">Үгээ цөөлж, хуульд бичигддэг үгээр хайгаад үзээрэй. Жишээ нь «ажлаас халах» биш «хөдөлмөрийн гэрээ цуцлах».</p>
                  {chat && (
                    <Link href="/chat" className="link mt-2 inline-block">
                      Өөрийн үгээр AI чатаас асуух
                    </Link>
                  )}
                </div>
              )
            )}
          </section>
        )}

        <section className="mt-10">
          <h2 className="text-xl font-bold">Хамгийн их хэрэглэгддэг хууль</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {laws
              .filter((l) => core.has(l.code))
              .map((l) => (
                <li key={l.code}>
                  <Link href={lawHref(l.code)} className="card card-hover block px-4 py-3.5">
                    <span className="block text-[15px] font-semibold text-ink">{l.title}</span>
                    {l.articles ? <span className="text-[13px] text-muted">{l.articles} зүйл</span> : null}
                  </Link>
                </li>
              ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-bold">Бүх хууль, цагаан толгойн дарааллаар</h2>
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
            {laws
              .filter((l) => !core.has(l.code))
              .map((l) => (
                <li key={l.code}>
                  <Link href={lawHref(l.code)} className="flex items-baseline justify-between gap-3 px-4 py-3 text-[15px] hover:bg-bg">
                    <span className="text-ink">{l.title}</span>
                    {l.articles ? <span className="shrink-0 text-[13px] text-muted">{l.articles}</span> : null}
                  </Link>
                </li>
              ))}
          </ul>
        </section>

        <p className="mt-10 text-[15px]">
          <Link href="/zaavar" className="link">
            Үнэгүй тооцоолуур, аль шүүхэд хандах, дараагийн алхмууд
          </Link>
        </p>
        <div className="mt-6">
          <LegalAid laws={aid} />
        </div>
        <p className="mt-6 text-[13px] leading-relaxed text-muted">
          Энд байгаа бичвэр нь legalinfo.mn-ээс авсан хуулийн эх бичвэр. Албан ёсны эх сурвалж нь legalinfo.mn хэвээр. Зөрүү байвал тэр сайтынх нь хүчинтэй.
        </p>
      </div>
    </div>
  );
}
