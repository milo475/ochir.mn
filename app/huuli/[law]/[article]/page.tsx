import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { dayMn } from "@/lib/bichuuleh/text";
import { chatConfig } from "@/lib/chat/config";
import { getLibrary } from "@/lib/laws/deps";
import { articleHref, lawArticle, lawHref } from "@/lib/laws/open";

export const dynamic = "force-dynamic";

type Params = Promise<{ law: string; article: string }>;
const read = async (params: Params) => {
  const p = await params;
  const [code, number] = [decodeURIComponent(p.law), decodeURIComponent(p.article)];
  return { code, number, found: await lawArticle(getLibrary(), code, number) };
};
const nameOf = (number: string, title: string): string => `${number}${/^\d/.test(number) ? " дугаар зүйл" : ""}${title ? `. ${title}` : ""}`;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { code, number, found } = await read(params);
  if (!found) return { title: "Зүйл олдсонгүй" };
  const title = `${found.law.title}, ${nameOf(number, found.article.title)}`;
  const description = found.article.text.replace(/\s+/g, " ").slice(0, 155);
  return { title, description, alternates: { canonical: articleHref(code, number) }, openGraph: { title: `${title} | Vexo`, description, url: articleHref(code, number) } };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { code, number, found } = await read(params);
  if (!found) notFound();
  const { law, article, prev, next } = found;
  const soon = [...(article.changing ?? []), ...(article.pending ?? [])];
  return (
    <div className="container-page pt-8 sm:pt-12">
      <Breadcrumb
        items={[
          { href: "/huuli", label: "Хуулийн сан" },
          { href: lawHref(code), label: law.title },
          { href: articleHref(code, number), label: `${number}` },
        ]}
      />
      <article className="mx-auto mt-8 max-w-3xl">
        <p className="text-[14px] text-muted">
          <Link href={lawHref(code)} className="link">
            {law.title}
          </Link>
        </p>
        <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight sm:text-[34px]">{nameOf(number, article.title)}</h1>
        {soon.length > 0 && (
          <p className="mt-4 rounded-xl border border-line bg-surface px-4 py-3 text-[15px]">
            Энэ зүйлийн {[...new Set(soon.map((s) => s.num))].join(", ")} дахь хэсэг {dayMn(soon.map((s) => s.from).sort()[0] ?? "")}өөс өөрчлөгдөнө. Доор өнөөдөр мөрдөгдөж байгаа бичвэр нь байна.
          </p>
        )}
        <div className="mt-6 space-y-3 text-[16px] leading-relaxed">
          {article.paragraphs.map((p, i) => (
            <div key={`${p.num}-${i}`} id={p.num ? `p-${p.num}` : undefined} className="scroll-mt-24 rounded-lg px-1 target:bg-tertiary/20">
              <p>
                {p.num && <span className="font-semibold text-ink">{p.num}. </span>}
                {p.text}
              </p>
              {p.notes.map((n) => (
                <p key={n} className="mt-1 text-[13px] leading-snug text-muted">
                  {n}
                </p>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          {prev && (
            <Link href={articleHref(code, prev)} className="btn-ghost">
              ← {prev} дугаар зүйл
            </Link>
          )}
          {next && (
            <Link href={articleHref(code, next)} className="btn-ghost">
              {next} дугаар зүйл →
            </Link>
          )}
        </div>
        <div className="mt-8 space-y-2 border-t border-line pt-5 text-[14px] leading-relaxed text-muted">
          <p>
            Эх бичвэр:{" "}
            <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer" className="link">
              legalinfo.mn
            </a>
            . Албан ёсны эх сурвалж нь legalinfo.mn хэвээр. Зөрүү байвал тэр сайтынх нь хүчинтэй.
          </p>
          <p>Энэ хуудас хуулийн бичвэрийг л харуулна. Таны нөхцөлд хэрхэн хэрэглэгдэхийг энд дүгнээгүй.</p>
          {chatConfig().enabled && (
            <p>
              <Link href="/chat" className="link">
                Энэ заалтын утгыг AI чатаас асуух
              </Link>
            </p>
          )}
        </div>
      </article>
    </div>
  );
}
