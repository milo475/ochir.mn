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
import { passOpen } from "@/lib/pass/config";
import { getPassDeps } from "@/lib/pass/deps";
import { isPlan } from "@/lib/pass/plans";
import { viewPass } from "@/lib/pass/service";
import { getLibrary } from "@/lib/laws/deps";

export const dynamic = "force-dynamic";

const description = "Гэрээ, ажил, гэр бүл, газар, татвар, торгууль, эрүү зэрэг хуулийн аль ч асуултаа AI-тай чатлаарай. Хуулийн заалтыг албан тексттэй нь тулгаж үнэгүй хариулна.";
const title = "AI чат: хуулийн асуултаа үнэгүй асуух";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/chat" },
  openGraph: { title: `${title} | Vexo`, description, url: "/chat" },
};

const MAX_THREADS = 100;

/** Нэвтэрсэн хүний яриа; алдаа гарвал нэвтрээгүй мэт ажиллана */
async function load(id: string | undefined) {
  try {
    const me = await currentAccount(await headers());
    if (!me) return null;
    const [threads, turns, pass] = await Promise.all([chatStore().list(me.id, MAX_THREADS), id ? chatStore().turns(id, me.id) : null, viewPass(getPassDeps(), me.id)]);
    return { threads: threads.map(({ id, title }) => ({ id, title })), thread: turns && id ? id : null, turns: turns ?? [], pass };
  } catch (e) {
    logged("chat", e);
    return null;
  }
}

export default async function ChatPage({ searchParams }: { searchParams: Promise<{ yaria?: string | string[]; erh?: string | string[] }> }) {
  if (!chatConfig().enabled) notFound();
  const { yaria, erh } = await searchParams;
  const [me, open, laws] = await Promise.all([
    load(typeof yaria === "string" ? yaria : undefined),
    chatOpen(),
    getLibrary()
      .laws()
      .catch((e) => (logged("chat", e), [])),
  ]);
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
      pass={me?.pass ?? null}
      onSale={open && passOpen()}
      erh={erh === "tulsun" ? "paid" : isPlan(erh) ? erh : null}
      about={
        <details className="mt-4 text-[15px] leading-relaxed">
          <summary className="link inline-flex min-h-[44px] cursor-pointer items-center">Ямар хуулиас хайдаг вэ?</summary>
          <p className="mt-1">
            legalinfo.mn дээрх, одоо мөрдөгдөж байгаа {laws.length} хууль, тогтоолоос хайна. Иш татсан заалт бүрийг албан тексттэй нь программ тулгана. Яам, агентлаг, нутгийн байгууллагын дүрэм,
            журам, шүүхийн тайлбар энд ороогүй. Хариулах заалт олдохгүй бол таамаглахгүй, шууд хэлнэ.
          </p>
          <ul className="mt-3 max-h-72 list-disc space-y-1 overflow-y-auto pl-5">
            {laws.map((l) => (
              <li key={l.code}>{l.title}</li>
            ))}
          </ul>
        </details>
      }
    />
  );
}
