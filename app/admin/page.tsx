import type { Metadata } from "next";
import Link from "next/link";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { logout } from "./actions";
import { Attention } from "./Attention";
import { FindPaid, type FindParams } from "./FindPaid";
import { LoginForm } from "./LoginForm";
import { LOGO_SRC } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Админ", robots: { index: false, follow: false } };

/**
 * Админы нүүр (2026-12-19): сайт зөвхөн «Хувь хүнд» болсон тул захиалгын жагсаалт хасагдсан
 * (хүргэлтийн захиалга хүргэлтийн сайтын админд). Энд нэвтрэх, хэсгүүд рүү орох, анхаарах захиалгууд.
 */
const SECTIONS = [
  { href: "/admin/orlogo", title: "Орлого, ашиг", text: "Өнөөдөр, 7 хоног, сараар — графикаар" },
  { href: "/admin/geree", title: "Гэрээ шалгалт", text: "Шалгалтууд, хуулийн сан, туршилт" },
  { href: "/admin/gomdol", title: "Гомдол", text: "«Гэрээ хийсэн», «Гэрээ хийгээгүй», туршилт" },
  { href: "/admin/bichuuleh", title: "Гэрээ бичүүлэх", text: "Захиалга, туршилт, бүх төрлийн бичиг" },
  { href: "/admin/chat", title: "AI чат", text: "Хязгааргүй турших, бүх хуулийн сангийн явц" },
  { href: "/admin/stats", title: "Сайтын хөгжил", text: "Хаана гарч байгаа, юу хайж байгаа, хаанаас ирсэн. Графикаар" },
];

export default async function AdminPage({ searchParams }: { searchParams: Promise<FindParams> }) {
  if (!adminConfigured()) {
    return (
      <Shell>
        <div className="card mx-auto mt-20 max-w-md p-8 text-center">
          <h1 className="text-xl font-bold">ADMIN_PASSWORD тохируулаагүй</h1>
          <p className="mt-2 text-sm text-muted">Орчны хувьсагчид ADMIN_PASSWORD нэмээд серверээ дахин асаана уу.</p>
        </div>
      </Shell>
    );
  }

  if (!(await isAdmin())) {
    return (
      <Shell>
        <div className="card mx-auto mt-20 max-w-sm p-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_SRC} width={64} height={64} alt="Vexo" className="mx-auto block rounded-xl" />
          <h1 className="mt-6 text-center text-xl font-bold">Админ нэвтрэх</h1>
          <LoginForm />
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Logo />
          </Link>
          <h1 className="text-lg font-semibold text-muted">Админ</h1>
        </div>
        <form action={logout}>
          <button className="btn-ghost min-h-[40px] text-sm">Гарах</button>
        </form>
      </header>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SECTIONS.map((s) => (
          <li key={s.href}>
            <Link href={s.href} className="card block h-full p-5 transition-colors hover:border-ink">
              <span className="text-lg font-bold text-ink">{s.title}</span>
              <span className="mt-1 block text-sm text-muted">{s.text}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Attention />
      <FindPaid params={await searchParams} />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="container-page min-h-dvh py-8">{children}</div>;
}
