import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { SearchBox } from "@/components/laws/SearchBox";
import { dayMn } from "@/lib/bichuuleh/text";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import { getLibrary } from "@/lib/laws/deps";
import { lawUrl } from "@/lib/laws/list";
import { articleHref, lawContents, lawHref } from "@/lib/laws/open";

export const dynamic = "force-dynamic";

type Params = Promise<{ law: string }>;
const codeOf = async (params: Params): Promise<string> => decodeURIComponent((await params).law);
/** Албан эх сурвалж дахь хуудас */
export const sourceOf = (code: string): string => LAW_SOURCES.find((s) => s.code === code)?.url ?? lawUrl(code.slice(1));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const code = await codeOf(params);
  const c = await lawContents(getLibrary(), code);
  if (!c) return { title: "Хууль олдсонгүй" };
  const description = `${c.law.title}: ${c.articles.length} зүйл, хүчин төгөлдөр найруулгаар. Үнэгүй уншиж, хайгаарай.`;
  return { title: c.law.title, description, alternates: { canonical: lawHref(code) }, openGraph: { title: `${c.law.title} | Vexo`, description, url: lawHref(code) } };
}

export default async function LawPage({ params }: { params: Params }) {
  const code = await codeOf(params);
  const c = await lawContents(getLibrary(), code);
  if (!c) notFound();
  return (
    <div className="container-page pt-8 sm:pt-12">
      <Breadcrumb
        items={[
          { href: "/huuli", label: "Хуулийн сан" },
          { href: lawHref(code), label: c.law.title },
        ]}
      />
      <div className="mx-auto mt-8 max-w-3xl">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">{c.law.title}</h1>
        <p className="mt-2 text-[15px] text-muted">
          {c.articles.length} зүйл. Өнөөдөр мөрдөгдөж байгаа найруулга.{" "}
          <a href={sourceOf(code)} target="_blank" rel="noopener noreferrer" className="link">
            legalinfo.mn дээр үзэх
          </a>
        </p>
        {c.law.nextAt && <p className="mt-3 rounded-xl border border-line bg-surface px-4 py-3 text-[15px]">Энэ хуулийн шинэ найруулга {dayMn(c.law.nextAt)}өөс мөрдөгдөнө. Тэр өдрөөс эхлэн энд шинэ бичвэр нь харагдана.</p>}
        <div className="mt-6">
          <SearchBox />
        </div>
        <ol className="mt-8 divide-y divide-line rounded-xl border border-line bg-surface">
          {c.articles.map((a) => (
            <li key={a.number}>
              <Link href={articleHref(code, a.number)} className="flex gap-3 px-4 py-3 text-[15px] leading-snug hover:bg-bg">
                <span className="w-12 shrink-0 font-semibold text-ink">{a.number}</span>
                <span>{a.title}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
