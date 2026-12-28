import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Offers } from "@/components/chat/Answer";
import { Chat } from "@/components/chat/Chat";
import { accountConfig } from "@/lib/account/config";
import { currentAccount } from "@/lib/account/deps";
import { logged } from "@/lib/account/http";
import { draftConfig } from "@/lib/bichuuleh/config";
import { chatConfig } from "@/lib/chat/config";
import { chatOpen } from "@/lib/chat/deps";
import { chatStore } from "@/lib/chat/store-deps";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";

export const dynamic = "force-dynamic";

const description = "Гэрээ, ажил, түрээс, худалдан авалт, зээлийн асуултаа AI-тай чатлаарай. Хуулийн заалтыг албан тексттэй нь тулгаж үнэгүй хариулна.";
const title = "AI чат: хуулийн асуултаа үнэгүй асуух";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/chat" },
  openGraph: { title: `${title} | Эрх`, description, url: "/chat" },
};

const MAX_THREADS = 100;

/** Нэвтэрсэн хүний яриа; алдаа гарвал нэвтрээгүй мэт ажиллана */
async function load(id: string | undefined) {
  try {
    const me = await currentAccount(await headers());
    if (!me) return null;
    const [threads, turns] = await Promise.all([chatStore().list(me.id, MAX_THREADS), id ? chatStore().turns(id, me.id) : null]);
    return { threads: threads.map(({ id, title }) => ({ id, title })), thread: turns && id ? id : null, turns: turns ?? [] };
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
    <Chat
      key={me?.thread ?? "new"}
      open={open}
      signedIn={!!me}
      canLogin={accountConfig().open}
      threads={me?.threads ?? []}
      thread={me?.thread ?? null}
      turns={me?.turns ?? []}
      offers={offers}
      about={
        <details className="mt-4 text-[15px] leading-relaxed">
          <summary className="link inline-flex min-h-[44px] cursor-pointer items-center">Ямар хуулиас хайдаг вэ?</summary>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {LAW_SOURCES.map((l) => (
              <li key={l.code}>{l.title}</li>
            ))}
          </ul>
          <p className="mt-2">Иш татсан заалт бүрийг албан тексттэй нь программ тулгана. Эрүү, гэр бүл, өв залгамжлал, татварын хууль одоогоор алга тул тийм асуултад хуулийг таамаглахгүй, шууд хэлнэ.</p>
        </details>
      }
    />
  );
}
