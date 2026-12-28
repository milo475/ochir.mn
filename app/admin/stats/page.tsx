import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { niceTicks } from "@/lib/admin/money";
import { isAdmin } from "@/lib/auth";
import { advice, ENOUGH } from "@/lib/stats/advice";
import { dashboard, funnelStages, isStatRange, periods, STAT_RANGES, type Dashboard, type Metric, type StatRange } from "@/lib/stats/dashboard";
import { getStats } from "@/lib/stats/deps";
import { CONTACT_LABEL, DEVICE_LABEL, PAGE_LABEL, SERVICE_LABEL, SOURCE_LABEL } from "@/lib/stats/labels";
import { funnel, pages, type FunnelRow } from "@/lib/stats/report";
import { DEPTHS, SEARCH_KEEP_DAYS, STAT_SERVICES, statDay, type StatPage, type StatService } from "@/lib/stats/stats";
import { Bars, BLUE, Empty, Hours, MoreBars, onBlue, ORANGE, Panel, percent } from "./parts";
import { TrendCharts } from "./TrendCharts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Сайтын хөгжил — админ", robots: { index: false, follow: false } };

/** Тэнхлэгт хэд тутмын нэгийг бичих (утсан дээр давхцахгүй) */
const LABEL_EVERY: Record<StatRange, number> = { "7": 1, "30": 7, "12w": 3 };
const COLS: { k: keyof Omit<FunnelRow, "day">; label: string }[] = [
  { k: "opened", label: "Нээсэн" },
  { k: "started", label: "Эхэлсэн" },
  { k: "created", label: "Төлбөрийн алхам" },
  { k: "paid", label: "Төлсөн" },
  { k: "done", label: "Бичиг гарсан" },
];
const short = (day: string) => `${day.slice(5, 7)}/${day.slice(8, 10)}`;
const full = (day: string) => day.replaceAll("-", "/");
/** Тэнхлэгийн дээд утга: тэгш, дунд нь бүхэл тоо гарна */
const top = (values: (number | null)[]) => {
  const t = niceTicks(0, Math.max(4, ...values.map((v) => v ?? 0))).at(-1)!;
  return t % 2 ? t + 1 : t;
};
/** Бичгээ авсан, төлж дууссан хүн ч энд гардаг — алдаа биш */
const NORMAL_EXIT = (p: StatPage) => p.endsWith("/*") || p === "/minii-bichig";

/** Сайтын хөгжил: хаана гарч байгаа, юу хүсэж байгаа, хаанаас ирсэн. Өдрийн нийлбэр тоо — хэн болохыг хадгалдаггүй */
export default async function StatsAdminPage({ searchParams }: { searchParams: Promise<{ hugatsaa?: string | string[]; uilchilgee?: string | string[] }> }) {
  if (!(await isAdmin())) redirect("/admin");
  const q = await searchParams;
  const range: StatRange = isStatRange(q.hugatsaa) ? q.hugatsaa : "30";
  const svc: StatService | null = STAT_SERVICES.find((s) => s === q.uilchilgee) ?? null;
  const today = statDay(new Date());
  const { now, before } = periods(range, today);
  const stats = getStats();
  const [rows, since] = await Promise.all([stats.range(before.at(-1)!, now[0]!), stats.since()]);
  const d = dashboard({ rows, since, range, today });
  const notes = advice(d, funnelStages(rows, now, STAT_SERVICES));
  const shown = svc ? [svc] : STAT_SERVICES;
  const stages = funnelStages(rows, now, shown);
  const href = (r: StatRange, s: StatService | null) => `/admin/stats?hugatsaa=${r}${s ? `&uilchilgee=${s}` : ""}`;
  const none = <Empty>{since.entry ? "Энэ хугацаанд бүртгэгдээгүй." : "Цуглуулж эхлээгүй байна. Эхний зочин орж ирмэгц энд харагдана."}</Empty>;

  return (
    <div className="container-page min-h-dvh space-y-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Logo />
          </Link>
          <h1 className="text-lg font-semibold text-muted">Сайтын хөгжил</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/orlogo" className="btn-ghost min-h-[40px] text-sm">
            Орлого
          </Link>
          <Link href="/admin" className="btn-ghost min-h-[40px] text-sm">
            Админ
          </Link>
        </div>
      </header>

      <nav aria-label="Хугацаа" className="flex flex-wrap gap-2">
        {(Object.keys(STAT_RANGES) as StatRange[]).map((k) => (
          <Pill key={k} href={href(k, svc)} on={k === range}>
            {STAT_RANGES[k]}
          </Pill>
        ))}
      </nav>

      {!d.full && (
        <p className="card p-4 text-sm text-ink" role="status">
          {since.entry
            ? `Зочлолт, гарсан хуудас, маягтын алхам, хайлт, эх сурвалжийг ${full(since.entry)} өдрөөс цуглуулж байна. Түүнээс өмнөх өдрүүдэд энэ тоо байхгүй.`
            : "Зочлолт, гарсан хуудас, маягтын алхам, хайлт, эх сурвалжийн тоо хараахан алга. Сайтын энэ хувилбар ажиллаж эхэлсэн өдрөөс цуглуулна."}
          {since.view && ` Хуудас нээсэн, эхэлсэн, төлсөн тоо ${full(since.view)} өдрөөс байгаа.`}
        </p>
      )}
      {d.dropped > 0 && (
        <p className="card p-4 text-sm text-ink" role="status">
          ⚠️ Энэ хугацаанд нэг хаягаас хэт олон хандсан {d.dropped} тохиолдлыг бүрэн тоолоогүй. Олон хүн нэг интернэтийн хаягаар орвол бодит тоо үүнээс их байж болно.
        </p>
      )}

      <section className="card p-5 sm:p-6" aria-labelledby="sum-h">
        <h2 id="sum-h" className="text-base font-bold">
          Товч дүгнэлт
        </h2>
        {notes.length ? (
          <ul className="mt-3 space-y-3">
            {notes.map((n) => (
              <li key={n.text} className="border-l-2 border-accent pl-4 text-[15px] leading-relaxed text-ink">
                {n.text}
                {n.todo && <span className="block text-text">→ {n.todo}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">Дүгнэлт гаргахад тоо хараахан цөөн байна. Нэг зүйл дээр {ENOUGH}-оос олон тохиолдол бүртгэгдэхээр энд юу анхаарахыг хэлнэ.</p>
        )}
      </section>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile title="Зочлолт" m={d.visits} />
        <Tile title="Маягт эхэлсэн" m={d.started} of={d.full ? d.visits.now : null} />
        <Tile title="Төлсөн" m={d.paid} of={d.full ? d.visits.now : null} />
        <Tile title="Чат, утас дарсан" m={d.contacts} of={d.full ? d.visits.now : null} />
      </ul>

      <Panel id="trend-h" title={range === "12w" ? "Өсөлт: долоо хоногоор" : "Өсөлт: өдрөөр"}>
        <TrendCharts
          key={range}
          points={d.trend}
          tops={{ visits: top(d.trend.map((p) => p.visits)), started: top(d.trend.map((p) => p.started)), paid: top(d.trend.map((p) => p.paid)) }}
          every={LABEL_EVERY[range]}
        />
      </Panel>

      <H id="leave">Хаана гараад явж байна вэ</H>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel id="exit-h" title="Сүүлд үзсэн хуудас" hint="Үүнээс цааш юу ч нээгээгүй. Хувь нь тухайн хуудсыг нээснээс хэд нь гарсныг хэлнэ.">
          {d.exits.some((e) => e.left) ? (
            <MoreBars
              items={d.exits.filter((e) => e.left).map((e) => ({ key: e.page, label: PAGE_LABEL[e.page] + (NORMAL_EXIT(e.page) ? " (дууссан хүн ч энд гарна)" : ""), value: e.left, note: `${e.seen} нээснээс ${percent(e.left, e.seen)}` }))}
              show={7}
              more="Бусад хуудас"
            />
          ) : (
            none
          )}
        </Panel>
        <Panel id="depth-h" title="Хуудсыг хэр доош үзсэн" hint="Нээсэн хүнээс хэдэн хувь нь хуудасны тэр хэсэгт хүрсэн.">
          {d.depth.length ? <Depth depth={d.depth} /> : none}
        </Panel>
      </div>

      <nav aria-label="Маягт" className="flex flex-wrap gap-2 pt-2">
        <Pill href={`${href(range, null)}#form-h`} on={!svc}>
          Бүх маягт
        </Pill>
        {STAT_SERVICES.map((s) => (
          <Pill key={s} href={`${href(range, s)}#form-h`} on={s === svc}>
            {SERVICE_LABEL[s]}
          </Pill>
        ))}
      </nav>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel id="form-h" className="scroll-mt-4" title="Маягт нээснээс бичгээ авах хүртэл" hint={svc ? SERVICE_LABEL[svc] : "Дөрвөн үйлчилгээ нийлээд. Хувь нь өмнөх алхмаас хэд нь үлдсэнийг хэлнэ."}>
          {stages.some((s) => s.count) ? (
            <Bars items={stages.map((s, i) => ({ key: s.label, label: s.label, value: s.count, note: i ? percent(s.count, stages[i - 1]!.count) : undefined }))} />
          ) : (
            <Empty>Энэ хугацаанд маягт нээгээгүй байна.</Empty>
          )}
        </Panel>
        <Panel id="step-h" title="Яг аль алхам дээр зогссон" hint="Алхамд хүрсэн ч цааш яваагүй тоо. Хамгийн олон нь улбар шараар.">
          <Steps steps={d.steps} services={shown} none={none} />
        </Panel>
      </div>

      <H id="want">Хүмүүс юу хүсэж байна вэ</H>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel id="pick-h" title="Сонгосон асуудал, гэрээ" hint="Маягт эхлэхдээ сонгосон төрөл.">
          {d.picks.length ? <MoreBars items={d.picks.map((p) => ({ key: `${p.svc}:${p.label}`, label: `${p.label} · ${SERVICE_LABEL[p.svc]}`, value: p.count }))} show={8} more="Бусад төрөл" /> : none}
        </Panel>
        <Panel id="faq-h" title="Нээж уншсан асуулт" hint="Төлөхөөсөө өмнө юуг мэдэхийг хүссэн нь.">
          {d.questions.length ? <MoreBars items={d.questions.map((x) => ({ key: x.label, label: x.label, value: x.count }))} show={8} more="Бусад асуулт" /> : none}
        </Panel>
        <Panel id="miss-h" title="Хайгаад хариу олоогүй үг" hint="Сайтад дутуу байгаа мэдээлэл. Эхлээд эндээс нэмээрэй.">
          {d.misses.length ? <MoreBars items={d.misses.map((x) => ({ key: x.label, label: x.label, value: x.count, color: ORANGE }))} show={10} more="Бусад үг" /> : none}
        </Panel>
        <Panel id="search-h" title="Хайгаад хариу олсон үг" hint="«Асуулт, хариулт» хуудасны хайлтаас.">
          {d.searches.length ? <MoreBars items={d.searches.map((x) => ({ key: x.label, label: x.label, value: x.count }))} show={10} more="Бусад үг" /> : none}
        </Panel>
      </div>

      <H id="from">Хаанаас, хэзээ, юугаар орж ирж байна вэ</H>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel id="src-h" title="Хаанаас ирсэн" hint="Хажууд нь: ирсэн даруйдаа маягт эхэлсэн тоо.">
          {d.sources.length ? <Bars items={d.sources.map((s) => ({ key: s.source, label: SOURCE_LABEL[s.source], value: s.visits, note: `${s.started} эхэлсэн` }))} /> : none}
        </Panel>
        <Panel id="hour-h" title="Хэзээ орж ирдэг" hint="Зочлолтын тоо, Улаанбаатарын цагаар. Пост, зар тавих цагаа эндээс сонгоорой.">
          {d.hours.flat().some(Boolean) ? <Hours hours={d.hours} /> : none}
        </Panel>
        <Panel id="dev-h" title="Ямар төхөөрөмжөөр">
          {d.devices.length ? <Bars items={d.devices.map((x) => ({ key: x.device, label: DEVICE_LABEL[x.device], value: x.visits, note: percent(x.visits, d.devices.reduce((a, y) => a + y.visits, 0)) }))} /> : none}
        </Panel>
        <Panel id="contact-h" title="Чат, утас дарсан" hint="Дарсан тоо. Бичсэн, залгасныг нь сайт мэдэхгүй.">
          {d.contactKinds.length ? (
            <>
              <Bars items={d.contactKinds.map((c) => ({ key: c.kind, label: CONTACT_LABEL[c.kind], value: c.count }))} />
              <h3 className="mt-5 text-sm font-semibold text-muted">Аль хуудаснаас</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {d.contactPages.slice(0, 5).map((c) => (
                  <li key={c.page} className="flex justify-between gap-4">
                    <span>{PAGE_LABEL[c.page]}</span>
                    <b className="font-semibold tabular-nums text-ink">{c.count}</b>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            none
          )}
        </Panel>
      </div>

      <details>
        <summary className="cursor-pointer text-base font-bold text-ink">Тоог хүснэгтээр харах</summary>
        <div className="mt-3 space-y-6">
          <Table
            head={range === "12w" ? "Долоо хоног" : "Өдөр"}
            cols={["Зочлолт", "Маягт эхэлсэн", "Төлсөн"]}
            rows={[...d.trend].reverse().map((p) => ({ key: p.key, title: p.title, cells: [p.visits, p.started, p.paid].map((v) => v ?? "–") }))}
          />
          {shown.map((s) => {
            const f = funnel(rows, now, s);
            return (
              <div key={s}>
                <h3 className="text-sm font-bold">{SERVICE_LABEL[s]}</h3>
                <Table
                  head="Өдөр"
                  cols={COLS.map((c) => c.label)}
                  rows={f.rows.filter((r) => COLS.some((c) => r[c.k])).map((r) => ({ key: r.day, title: short(r.day), cells: COLS.map((c) => r[c.k]) }))}
                  total={COLS.map((c) => f.total[c.k])}
                />
              </div>
            );
          })}
          <div>
            <h3 className="text-sm font-bold">Хуудас нээсэн</h3>
            <Table head="Хуудас" cols={["Өнөөдөр", STAT_RANGES[range]]} rows={pages(rows, now).map((p) => ({ key: p.page, title: PAGE_LABEL[p.page], cells: [p.today, p.total] }))} />
          </div>
        </div>
      </details>

      <ul className="space-y-1 text-sm text-muted">
        <li>Өдөр бүрийн нийлбэр тоо (Улаанбаатарын цагаар). Хэн болохыг (IP, cookie, төхөөрөмж) хадгалдаггүй тул хүн биш, удаа тоолно: нэг хүн хоёр удаа орвол хоёр зочлолт.</li>
        <li>Robot, админы туршилт, админаар нэвтэрсэн төхөөрөмж ороогүй. JavaScript хаасан хөтөч тоологдохгүй. Төлбөрөөс буцаж ирсэн, хадгалсан линкээ нээснийг шинэ зочлолт гэж тооцохгүй.</li>
        <li>Хайсан үгийг {SEARCH_KEEP_DAYS} хоног хадгална. Утас, регистр шиг олон цифртэй, урт бичвэрийг огт хадгалахгүй.</li>
      </ul>
    </div>
  );
}

const H = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="pt-4 text-xl font-bold tracking-tight">
    {children}
  </h2>
);

function Pill({ href, on, children }: { href: string; on: boolean; children: ReactNode }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={`${on ? "btn-dark" : "btn-ghost"} min-h-[40px] px-4 text-sm`}>
      {children}
    </Link>
  );
}

function Tile({ title, m, of }: { title: string; m: Metric; of?: number | null }) {
  const diff = m.now !== null && m.before !== null ? m.now - m.before : null;
  return (
    <li className="card p-4 sm:p-5">
      <h2 className="text-sm font-semibold text-muted">{title}</h2>
      <p className="mt-1 text-3xl font-bold tracking-tight text-ink">{m.now ?? "–"}</p>
      <p className="mt-1 text-sm text-text">
        {m.now === null ? "Цуглуулж эхлээгүй" : diff === null ? "Харьцуулах өмнөх тоо алга" : diff === 0 ? `Өмнөхтэй ижил (${m.before})` : `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff)} · өмнө нь ${m.before}`}
      </p>
      {!!of && m.now !== null && <p className="text-sm text-muted">зочлолтын {percent(m.now, of)}</p>}
    </li>
  );
}

function Steps({ steps, services, none }: { steps: Dashboard["steps"]; services: readonly StatService[]; none: ReactNode }) {
  const many = services.length > 1;
  const all = services.flatMap((s) => steps[s].map((x) => ({ svc: s, ...x })));
  if (!all.length) return none;
  const worst = [...all].sort((a, b) => b.left - a.left).filter((x) => x.left > 0);
  return (
    <>
      {worst.length ? (
        <Bars
          items={worst.slice(0, 7).map((x, i) => ({ key: `${x.svc}:${x.id}`, label: many ? `${x.label} · ${SERVICE_LABEL[x.svc]}` : x.label, value: x.left, note: `${x.reached} хүрснээс ${percent(x.left, x.reached)}`, color: i ? BLUE : ORANGE }))}
        />
      ) : (
        <Empty>Эхэлсэн хүн бүр цааш явсан.</Empty>
      )}
      <details className="mt-5">
        <summary className="cursor-pointer text-sm font-semibold text-ink">Бүх алхмыг дарааллаар нь</summary>
        <Table
          head="Алхам"
          cols={["Хүрсэн", "Зогссон", "Алдаа гарсан"]}
          rows={all.map((x) => ({ key: `${x.svc}:${x.id}`, title: many ? `${x.label} · ${SERVICE_LABEL[x.svc]}` : x.label, cells: [x.reached, x.left, x.blocked] }))}
        />
      </details>
    </>
  );
}

function Depth({ depth }: { depth: Dashboard["depth"] }) {
  const names = ["Эхэн", "Дунд", "¾", "Төгсгөл"];
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full min-w-[300px] border-separate border-spacing-[2px] text-sm tabular-nums">
        <thead className="text-xs text-muted">
          <tr>
            <th className="pb-1 text-left font-semibold">Хуудас (нээсэн)</th>
            {names.map((n, i) => (
              <th key={n} title={`${DEPTHS[i]}%`} className="w-[17%] pb-1 text-center font-semibold">
                {n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {depth.map((d) => (
            <tr key={d.page}>
              <th scope="row" className="py-1 pr-2 text-left font-normal text-ink">
                {PAGE_LABEL[d.page]} <span className="text-muted">({d.seen})</span>
              </th>
              {d.reached.map((n, i) => {
                const a = 0.1 + 0.9 * (n / d.seen);
                return (
                  <td key={i} className={`rounded-[3px] py-2 text-center ${onBlue(a)} ${n ? "" : "bg-bg"}`} style={n ? { background: `rgb(28 95 176 / ${a})` } : undefined}>
                    {percent(n, d.seen)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Table({ head, cols, rows, total }: { head: string; cols: string[]; rows: { key: string; title: string; cells: (number | string)[] }[]; total?: number[] }) {
  return (
    <div className="card mt-3 overflow-x-auto">
      <table className="w-full min-w-[420px] text-right text-sm tabular-nums">
        <thead className="border-b border-line text-muted">
          <tr>
            <th className="p-3 text-left font-semibold">{head}</th>
            {cols.map((c) => (
              <th key={c} className="p-3 font-semibold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="p-3 text-left">{r.title}</td>
              {r.cells.map((c, i) => (
                <td key={i} className={c ? "p-3 text-ink" : "p-3 text-muted"}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={cols.length + 1} className="p-3 text-left text-muted">
                Энэ хугацаанд бүртгэгдээгүй.
              </td>
            </tr>
          )}
        </tbody>
        {total && (
          <tfoot className="border-t border-line font-bold text-ink">
            <tr>
              <td className="p-3 text-left">Нийт</td>
              {total.map((c, i) => (
                <td key={i} className="p-3">
                  {c}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
