import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { tg } from "@/data/prices";
import { isRange, moneyReport, niceTicks, RANGES, rangeStart, type Money, type Range } from "@/lib/admin/money";
import { isAdmin } from "@/lib/auth";
import { usdMntRate } from "@/lib/geree/usage";
import { paidOrders, SERVICE } from "../orders";
import { MoneyCharts } from "./MoneyCharts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Орлого, ашиг — админ", robots: { index: false, follow: false } };

/** Тэнхлэгт хэд тутмын нэгийг бичих (утсан дээр давхцахгүй) */
const LABEL_EVERY: Record<Range, number> = { "7": 1, "30": 7, "12m": 3 };
const money = (n: number) => (n < 0 ? `−${tg(-n)}` : tg(n));
const ai = (m: Money) => `${m.approx ? "≈ " : ""}${money(m.ai)}`;

/** Орлого, AI зардал, ашиг — графикаар. Туршилт ороогүй, «Буцаасан» захиалгын орлогыг хассан */
export default async function MoneyAdminPage({ searchParams }: { searchParams: Promise<{ hugatsaa?: string | string[] }> }) {
  if (!(await isAdmin())) redirect("/admin");
  const { hugatsaa } = await searchParams;
  const range: Range = isRange(hugatsaa) ? hugatsaa : "30";
  const now = new Date();
  const rate = usdMntRate();
  const orders = await paidOrders(new Date(Math.min(rangeStart(range, now).getTime(), rangeStart("30", now).getTime())));
  const r = moneyReport(orders, range, now, rate);
  const week = moneyReport(orders, "7", now, rate);
  const tiles: { title: string; m: Money }[] = [
    { title: "Өнөөдөр", m: week.rows[week.rows.length - 1]! },
    { title: "Сүүлийн 7 хоног", m: week.total },
    { title: "Сүүлийн 30 хоног", m: moneyReport(orders, "30", now, rate).total },
  ];
  const ticks = niceTicks(Math.min(...r.rows.map((x) => x.profit)), Math.max(...r.rows.map((x) => Math.max(x.revenue, x.ai))));

  return (
    <div className="container-page min-h-dvh space-y-8 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Logo />
          </Link>
          <h1 className="text-lg font-semibold text-muted">Орлого, ашиг</h1>
        </div>
        <Link href="/admin" className="btn-ghost min-h-[40px] text-sm">
          Админ
        </Link>
      </header>

      <ul className="grid gap-3 sm:grid-cols-3">
        {tiles.map(({ title, m }) => (
          <li key={title} className="card p-5">
            <h2 className="text-sm font-semibold text-muted">{title}</h2>
            <p className="mt-1 text-3xl font-bold tracking-tight text-ink">{money(m.revenue)}</p>
            <p className="text-sm text-muted">орлого · {m.orders - m.refunded} захиалга</p>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm tabular-nums">
              <div className="flex justify-between gap-3">
                <dt>AI зардал</dt>
                <dd className="m-0 font-semibold text-ink">{ai(m)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>Ашиг</dt>
                <dd className="m-0 font-semibold text-ink">{money(m.profit)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>

      <section className="card p-5 sm:p-6" aria-labelledby="chart-h">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="chart-h" className="text-base font-bold">
            {range === "12m" ? "Сараар" : "Өдрөөр"}
          </h2>
          <nav aria-label="Хугацаа" className="flex gap-2">
            {(Object.keys(RANGES) as Range[]).map((k) => (
              <Link key={k} href={`/admin/orlogo?hugatsaa=${k}`} aria-current={k === range ? "page" : undefined} className={`${k === range ? "btn-dark" : "btn-ghost"} min-h-[36px] px-4 text-sm`}>
                {RANGES[k]}
              </Link>
            ))}
          </nav>
        </div>
        {r.total.orders === 0 && <p className="mt-4 text-sm text-muted">Энэ хугацаанд төлсөн захиалга алга.</p>}
        <div className="mt-6">
          <MoneyCharts
            key={range}
            points={r.rows.map(({ key, label, title, orders: n, revenue, ai: cost, profit }) => ({ key, label, title, orders: n, revenue, ai: cost, profit }))}
            ticks={ticks}
            every={LABEL_EVERY[range]}
          />
        </div>
      </section>

      <section>
        <h2 className="text-base font-bold">Үйлчилгээгээр — {RANGES[range]}</h2>
        <Table head="Үйлчилгээ" rows={r.services.map((s) => ({ key: s.svc, title: SERVICE[s.svc], m: s }))} total={r.total} />
      </section>

      <details>
        <summary className="cursor-pointer text-base font-bold text-ink">Графикийн тоог хүснэгтээр харах</summary>
        <Table head={range === "12m" ? "Сар" : "Өдөр"} rows={[...r.rows].reverse().map((x) => ({ key: x.key, title: x.title, m: x }))} total={r.total} />
      </details>

      <ul className="space-y-1 text-sm text-muted">
        <li>Ашиг = орлого − AI зардал. Wire/QPay-ийн шимтгэл, серверийн зардал, татвар энд ороогүй.</li>
        <li>Захиалгыг төлсөн өдрөөр нь тооцсон (Улаанбаатарын цагаар). «Буцаасан» захиалгын орлогыг хассан, AI зардал нь үлдсэн.</li>
        <li>
          AI зардал: Anthropic-ийн үнээр, 1$ = {tg(Math.round(rate))} ханшаар.{r.total.approx && " «≈» — хуучин захиалгын зардлыг токеноос ойролцоогоор тооцсон."}
          {r.unknownCost > 0 && ` ${r.unknownCost} захиалгын зардал мэдэгдэхгүй тул ороогүй.`}
        </li>
        {r.services.some((s) => s.svc === "huulch") && <li>Хуульчийн хяналтын орлогоос хуульчийн хөлс хасагдаагүй.</li>}
        {r.services.some((s) => s.svc === "pass") && <li>Багцын орлого «Багц» мөрөнд, багцаас эхлүүлсэн бичгийн AI зардал тухайн үйлчилгээнийхээ мөрөнд орно (тэнд орлого нь 0). AI чатын AI зардал энд ороогүй: үнэгүй, багцтай хүмүүсийнх хамтдаа Anthropic Console дээр харагдана.</li>}
        {r.testAi > 0 && <li>Админы туршилтад энэ хугацаанд {tg(r.testAi)}-ийн AI зардал гарсан — дээрх дүнд ороогүй.</li>}
      </ul>
    </div>
  );
}

function Table({ head, rows, total }: { head: string; rows: { key: string; title: string; m: Money }[]; total: Money }) {
  const cells = (m: Money) => [String(m.orders), String(m.refunded), money(m.revenue), ai(m), money(m.profit)];
  return (
    <div className="card mt-3 overflow-x-auto">
      <table className="w-full min-w-[620px] text-right text-sm tabular-nums">
        <thead className="border-b border-line text-muted">
          <tr>
            <th className="p-3 text-left font-semibold">{head}</th>
            {["Захиалга", "Буцаасан", "Орлого", "AI зардал", "Ашиг"].map((h) => (
              <th key={h} className="p-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="p-3 text-left">{r.title}</td>
              {cells(r.m).map((c, i) => (
                <td key={i} className={r.m.orders ? "whitespace-nowrap p-3 text-ink" : "whitespace-nowrap p-3 text-muted"}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-line font-bold text-ink">
          <tr>
            <td className="p-3 text-left">Нийт</td>
            {cells(total).map((c, i) => (
              <td key={i} className="whitespace-nowrap p-3">
                {c}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
