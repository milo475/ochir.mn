import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Chat, type Offers } from "@/components/chat/Chat";
import { GoogleLogin } from "@/components/account/GoogleLogin";
import { accountConfig } from "@/lib/account/config";
import { currentAccount } from "@/lib/account/deps";
import { logged } from "@/lib/account/http";
import { draftConfig } from "@/lib/bichuuleh/config";
import { chatConfig, PER_ACCOUNT, PER_GUEST } from "@/lib/chat/config";
import { chatOpen } from "@/lib/chat/deps";
import { chatStore } from "@/lib/chat/store-deps";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";

export const dynamic = "force-dynamic";

const description = "Гэрээ, ажил, түрээс, худалдан авалт, зээлийн асуултаа энгийн үгээр бичээрэй. AI хуулийн албан тексттэй тулгаж үнэгүй хариулна.";
export const metadata: Metadata = {
  title: "Хуулийн асуултаа AI-аас үнэгүй асуух",
  description,
  alternates: { canonical: "/chat" },
  openGraph: { title: "Хуулийн асуултаа AI-аас үнэгүй асуух | Эрх", description, url: "/chat" },
};

const MAX_THREADS = 100;

/** Нэвтэрсэн хүний яриа; алдаа гарвал нэвтрээгүй мэт ажиллана */
async function load(id: string | undefined) {
  try {
    const me = await currentAccount(await headers());
    if (!me) return null;
    const [threads, turns] = await Promise.all([chatStore().list(me.id, MAX_THREADS), id ? chatStore().turns(id, me.id) : null]);
    return { threads: threads.map((t) => ({ ...t, updatedAt: t.updatedAt.toISOString() })), thread: turns && id ? id : null, turns: turns ?? [] };
  } catch (e) {
    logged("chat", e);
    return null;
  }
}

export default async function ChatPage({ searchParams }: { searchParams: Promise<{ yaria?: string | string[] }> }) {
  if (!chatConfig().enabled) notFound();
  const { yaria } = await searchParams;
  const [me, open] = await Promise.all([load(typeof yaria === "string" ? yaria : undefined), chatOpen()]);
  const offers: Offers = {
    check_contract: { href: "/geree", label: "Гэрээгээ бүтнээр нь шалгуулах" },
    ...(draftConfig().enabled ? { write_contract: { href: "/geree-bichuuleh", label: "Гэрээ бичүүлэх" } } : {}),
    complaint_signed: { href: "/margaan", label: "Гэрээгээ оруулж шаардлага, нэхэмжлэл бичүүлэх" },
    complaint: { href: "/gomdol", label: "Шаардлага, нэхэмжлэл бичүүлэх" },
  };
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <h1 className="text-balance text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Хуулийн асуултаа үнэгүй асуух</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-text">
            Гэрээ, ажил, түрээс, худалдан авалт, зээлтэй холбоотой асуултаа энгийн үгээр бичээрэй. AI хуулийн заалтаас хайж хариулна. Иш татсан заалт бүрийг албан тексттэй нь программ тулгана.
          </p>
          <details className="mt-3 text-[15px] leading-relaxed">
            <summary className="link inline-flex min-h-[44px] cursor-pointer items-center">Ямар хуулиас хайдаг вэ?</summary>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {LAW_SOURCES.map((l) => (
                <li key={l.code}>{l.title}</li>
              ))}
            </ul>
            <p className="mt-2">Эрүү, гэр бүл, өв залгамжлал, татварын асуултад одоогоор бүрэн хариулж чадахгүй. Тийм үед таамаглахгүй, шууд хэлнэ.</p>
          </details>
        </div>
        <Chat key={me?.thread ?? "new"} open={open} signedIn={!!me} threads={me?.threads ?? []} thread={me?.thread ?? null} turns={me?.turns ?? []} offers={offers} />
        {!me && accountConfig().open && (
          <section className="rounded-xl bg-accent-soft p-4 sm:p-5" aria-labelledby="login-h">
            <h2 id="login-h" className="text-[16px] font-bold text-ink">
              Яриагаа хадгалах уу?
            </h2>
            <p className="mb-4 mt-1 text-[15px] leading-relaxed">
              Нэвтэрвэл асуулт, хариулт тань бүртгэлд үлдэж, өдөрт {PER_GUEST} биш {PER_ACCOUNT} хүртэл асуулт асууна.
            </p>
            <GoogleLogin to="/chat" />
          </section>
        )}
      </div>
    </div>
  );
}
