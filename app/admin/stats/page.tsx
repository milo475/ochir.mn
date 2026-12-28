import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { isAdmin } from "@/lib/auth";
import { getStats } from "@/lib/stats/deps";
import { funnel, lastDays, pages, type FunnelRow } from "@/lib/stats/report";
import { statDay, type StatService } from "@/lib/stats/stats";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Тоо — админ", robots: { index: false, follow: false } };

const DAYS = 14;
const SERVICES: { svc: StatService; title: string }[] = [
  { svc: "geree", title: "Гэрээ шалгах (/geree)" },
  { svc: "margaan", title: "Гэрээ хийсэн (/margaan)" },
  { svc: "gomdol", title: "Гомдол бичих (/gomdol)" },
  { svc: "bichuuleh", title: "Гэрээ бичүүлэх (/geree-bichuuleh)" },
];
const COLS: { k: keyof Omit<FunnelRow, "day">; label: string }[] = [
  { k: "opened", label: "Нээсэн" },
  { k: "started", label: "Эхэлсэн" },
  { k: "created", label: "Төлбөрийн алхам" },
  { k: "paid", label: "Төлсөн" },
  { k: "done", label: "Бичиг гарсан" },
];
const PAGE_LABEL: Record<string, string> = {
  "/": "Нүүр («Танд юу тохиолдов?»)",
  "/services/geree": "Гэрээ шалгах — танилцуулга",
  "/geree": "Гэрээ шалгах — маягт",
  "/services/gomdol": "Гомдол бичих — танилцуулга",
  "/gomdol": "Гомдол бичих — маягт",
  "/margaan": "Гэрээ хийсэн — маягт",
  "/services/geree-bichuuleh": "Гэрээ бичүүлэх — танилцуулга",
  "/geree-bichuuleh": "Гэрээ бичүүлэх — маягт",
};
const short = (day: string) => `${day.slice(5, 7)}/${day.slice(8, 10)}`;

/** Хэмжилт: өдрийн нийлбэр тоо — хэн болохыг хадгалдаггүй, туршилт ороогүй */
export default async function StatsAdminPage() {
  if (!(await isAdmin())) redirect("/admin");
  const days = lastDays(statDay(new Date()), DAYS);
  const rows = await getStats().range(days[days.length - 1]!, days[0]!);

  return (
    <div className="container-page min-h-dvh space-y-8 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Logo />
          </Link>
          <h1 className="text-lg font-semibold text-muted">Тоо — сүүлийн {DAYS} хоног</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/geree" className="btn-ghost min-h-[40px] text-sm">
            Гэрээ шалгалт
          </Link>
          <Link href="/admin/gomdol" className="btn-ghost min-h-[40px] text-sm">
            Гомдол
          </Link>
          <Link href="/admin" className="btn-ghost min-h-[40px] text-sm">
            Админ
          </Link>
        </div>
      </header>

      {SERVICES.map(({ svc, title }) => {
        const f = funnel(rows, days, svc);
        return (
          <section key={svc}>
            <h2 className="text-base font-bold">{title}</h2>
            <div className="card mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-right text-sm tabular-nums">
                <thead className="border-b border-line text-muted">
                  <tr>
                    <th className="p-3 text-left font-semibold">Өдөр</th>
                    {COLS.map((c) => (
                      <th key={c.k} className="p-3 font-semibold">
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {f.rows.map((r) => (
                    <tr key={r.day}>
                      <td className="p-3 text-left">{short(r.day)}</td>
                      {COLS.map((c) => (
                        <td key={c.k} className={r[c.k] ? "p-3 text-ink" : "p-3 text-muted"}>
                          {r[c.k]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-line font-bold text-ink">
                  <tr>
                    <td className="p-3 text-left">Нийт</td>
                    {COLS.map((c) => (
                      <td key={c.k} className="p-3">
                        {f.total[c.k]}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        );
      })}

      <section>
        <h2 className="text-base font-bold">Хуудас нээсэн</h2>
        <div className="card mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] text-right text-sm tabular-nums">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="p-3 text-left font-semibold">Хуудас</th>
                <th className="p-3 font-semibold">Өнөөдөр</th>
                <th className="p-3 font-semibold">{DAYS} хоногт</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pages(rows, days).map((p) => (
                <tr key={p.page}>
                  <td className="p-3 text-left">
                    {PAGE_LABEL[p.page] ?? p.page} <span className="text-muted">{p.page}</span>
                  </td>
                  <td className="p-3">{p.today}</td>
                  <td className="p-3">{p.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-sm text-muted">
        Өдөр бүрийн нийлбэр (Улаанбаатарын цагаар) — хэн болохыг (IP, cookie, төхөөрөмж) хадгалдаггүй, robot болон админы туршилт ороогүй. «Нээсэн», «Эхэлсэн» нь
        хөтчөөс ирдэг тул JavaScript хаасан хөтөч тоологдохгүй.
      </p>
    </div>
  );
}
