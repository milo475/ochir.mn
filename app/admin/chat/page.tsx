import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { isAdmin } from "@/lib/auth";
import { LibraryStatus } from "../geree/LibraryStatus";
import { TestChat } from "./TestChat";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "AI чат туршилт — админ", robots: { index: false, follow: false } };

export default async function ChatAdminPage() {
  if (!(await isAdmin())) redirect("/admin");
  return (
    <div className="container-page min-h-dvh space-y-8 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Logo />
          </Link>
          <h1 className="text-lg font-semibold text-muted">AI чат туршилт</h1>
        </div>
        <Link href="/admin" className="btn-ghost min-h-[40px] text-sm">
          Админ
        </Link>
      </header>
      <section className="card space-y-4 p-5">
        <div>
          <h2 className="font-semibold">Туршилт (төлбөргүй, жинхэнэ AI)</h2>
          <p className="mt-1 text-sm text-muted">Зочдын өдрийн үнэгүй асуултаас хасагдахгүй, хаана ч хадгалагдахгүй. Anthropic-ийн зардал гарна.</p>
        </div>
        <TestChat />
      </section>
      <LibraryStatus />
    </div>
  );
}
