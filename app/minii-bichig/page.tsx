import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { GoogleLogin } from "@/components/account/GoogleLogin";
import { AccountDocs } from "@/components/minii/AccountDocs";
import { MyDocs } from "@/components/minii/MyDocs";
import { accountConfig } from "@/lib/account/config";
import { currentAccount, getAccountDeps } from "@/lib/account/deps";
import { logged } from "@/lib/account/http";
import { listDocs } from "@/lib/account/service";
import { draftConfig } from "@/lib/bichuuleh/config";
import { chatConfig } from "@/lib/chat/config";

export const dynamic = "force-dynamic";

/** Хувийн хуудас: индекслэхгүй, referrer дамжуулахгүй */
export const metadata: Metadata = {
  title: "Миний бичгүүд",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const NOTICE: Record<string, string> = {
  bolison: "Нэвтрэлтийг болиулсан байна. Бүртгэлгүйгээр ч бүх үйлчилгээг ашиглаж болно.",
  aldaa: "Уучлаарай, нэвтэрч чадсангүй. Дахин оролдоно уу.",
};

async function load() {
  try {
    const me = await currentAccount(await headers());
    return me && { email: me.email, docs: await listDocs(getAccountDeps(), me.id) };
  } catch (e) {
    logged("burtgel", e);
    return "error" as const;
  }
}

export default async function MyDocsPage({ searchParams }: { searchParams: Promise<{ nevtrelt?: string | string[] }> }) {
  const { open } = accountConfig();
  const me = open ? await load() : null;
  const why = (await searchParams).nevtrelt;
  const notice = me === "error" ? "Уучлаарай, бүртгэлийг тань нээж чадсангүй. Хэсэг хугацааны дараа дахин оролдоно уу." : !me && typeof why === "string" ? NOTICE[why] : undefined;
  const signedIn = me && me !== "error" ? me : null;
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Миний бичгүүд</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-text">
            {signedIn ? (
              <>Бэлэн болсон бичгүүд өөрөө устгах хүртэл тань энд үлдэнэ. Гэрээ, гомдолд бөглөсөн нэр, регистр, хаяг зөвхөн бөглөсөн төхөөрөмж дээрээ байна.</>
            ) : (
              <>
                Энэ төхөөрөмжөөс захиалсан {draftConfig().launched ? "гэрээ, гэрээний" : "гэрээний"} шалгалт, гомдлын бичгүүд тань энд байна. Бичгүүд 30 хоногийн дараа устдаг тул хэвлэж эсвэл PDF болгож аваарай.
              </>
            )}
          </p>
          {signedIn && chatConfig().enabled && (
            <Link href="/chat" className="link mt-1 inline-flex min-h-[44px] items-center text-[15px]">
              AI-тай ярьсан яриагаа үзэх
            </Link>
          )}
        </div>
        {notice && (
          <p className="rounded-lg border border-line bg-surface px-3 py-2 text-[15px] text-ink" role="status">
            {notice}
          </p>
        )}
        {signedIn ? (
          <AccountDocs email={signedIn.email} docs={signedIn.docs} />
        ) : (
          <>
            <MyDocs />
            {open && (
              <section className="card p-5 sm:p-8" aria-labelledby="login-h">
                <h2 id="login-h" className="text-xl font-bold">
                  Бичгээ бүртгэлдээ хадгалах уу?
                </h2>
                <p className="mb-5 mt-2 text-[15px] leading-relaxed">
                  Нэвтэрвэл бичгүүд, AI-тай ярьсан яриа тань бүртгэлд тань үлдэж, өөр утас, компьютерээс ч нээгдэнэ. 30 хоногийн дараа устахгүй, өөрөө хүссэн үедээ устгана. Заавал бүртгүүлэх шаардлагагүй.
                </p>
                <GoogleLogin to="/minii-bichig" />
                <p className="mt-4 text-[13px] leading-relaxed text-muted">
                  Google-ээс зөвхөн имэйл хаягийг тань авна.{" "}
                  <Link href="/privacy#burtgel" className="link">
                    Нууцлалын бодлого
                  </Link>
                </p>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
