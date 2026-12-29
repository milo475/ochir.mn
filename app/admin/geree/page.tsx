import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { tg } from "@/data/prices";
import { isAdmin } from "@/lib/auth";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import { lawLibraryStatus } from "@/lib/geree/laws/sync";
import { tierLabels } from "@/lib/geree/price";
import { gereeOpen } from "@/lib/geree/service";
import { CONTRACT_TYPE_LABEL, type CheckStatus } from "@/lib/geree/types";
import { usdMntRate } from "@/lib/geree/usage";
import { orderNo } from "@/lib/order-no";
import { AiCostCell, AiCostNote } from "../AiCost";
import { OrderActions } from "../OrderActions";
import { syncLawsNow } from "./actions";
import { CasesStatus } from "./CasesStatus";
import { LibraryStatus } from "./LibraryStatus";
import { LawyerStatus } from "./LawyerStatus";
import { ChatStatus } from "./ChatStatus";
import { ClauseStatus } from "./ClauseStatus";
import { TestUpload } from "./TestUpload";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Гэрээ шалгалт — админ", robots: { index: false, follow: false } };

const STATUS: Record<CheckStatus, string> = {
  AWAITING_PAYMENT: "Төлбөр хүлээж",
  PAID: "Төлсөн",
  READING: "Уншиж",
  NEEDS_REUPLOAD: "Дахин оруулах",
  ANALYZING: "Шалгаж",
  DONE: "Дууссан",
  FAILED: "Амжилтгүй",
  EXPIRED: "Хугацаа дууссан",
  DELETED: "Устгасан",
};

const fmt = new Intl.DateTimeFormat("mn-MN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });
const when = (d: Date | null) => (d ? fmt.format(d) : "—");
const yes = (ok: boolean) => (ok ? "✓ бэлэн" : "✗ алга");

/** Гэрээ шалгагчийн админ — гэрээний агуулга (текст, тайлан) ЭНД ХЭЗЭЭ Ч ХАРАГДАХГҮЙ */
export default async function GereeAdminPage() {
  if (!(await isAdmin())) redirect("/admin");
  const c = gereeConfig();
  const d = getDeps();
  const [open, lib, checks] = await Promise.all([gereeOpen(d), lawLibraryStatus(d.store), d.store.listRecent(100)]);
  const sources = new Map(lib.sources.map((s) => [s.code, s]));
  const rate = usdMntRate();
  const fakes = c.store === "memory" || c.ai === "fake" || c.wire === "fake";

  return (
    <div className="container-page min-h-dvh space-y-8 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Logo />
          </Link>
          <h1 className="text-lg font-semibold text-muted">Гэрээ шалгалт</h1>
        </div>
        <Link href="/admin" className="btn-ghost min-h-[40px] text-sm">
          Админ
        </Link>
      </header>

      <section className="card space-y-2 p-5 text-sm">
        <p className="text-base font-bold text-ink">
          Төлөв: {open.open ? "Нээлттэй" : `Түр хаалттай (${open.reason === "config" ? "түлхүүр дутуу" : "хуулийн сан бэлэн биш"})`}
        </p>
        <p>
          ANTHROPIC_API_KEY: {c.ai === "fake" ? "fake" : yes(!!c.anthropicKey)} · WIRE_API_KEY: {c.wire === "fake" ? "fake" : yes(!!c.wireKey)} · Загвар: {c.model} · Үнэ:{" "}
          {tierLabels(c.pricing).base} {tg(c.pricing.baseMnt)}, {tierLabels(c.pricing).large} {tg(c.pricing.largeMnt)}
        </p>
        <p>Хуулийн сан: {lib.ready ? "бүрэн" : `${lib.missing.length} шаардлагатай зүйл дутуу`}</p>
        {fakes && <p className="font-semibold text-tertiary">Локал туршилтын горим (GEREE_DEV_FAKES)</p>}
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold">Хуулийн сан (legalinfo.mn)</h2>
          <form action={syncLawsNow}>
            <button className="btn-dark min-h-[40px] text-sm">Бүгдийг шинэчлэх</button>
          </form>
        </div>
        <ul className="mt-4 divide-y divide-line text-sm">
          {LAW_SOURCES.map((src) => {
            const s = sources.get(src.code);
            return (
              <li key={src.code} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <a href={src.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline decoration-accent underline-offset-2">
                    {src.title}
                  </a>
                  <p className="text-muted">
                    {s?.articleCount ?? 0} зүйл · шинэчилсэн {when(s?.syncedAt ?? null)}
                    {s?.error && (
                      <span className="text-tertiary">
                        {" "}
                        · алдаа ({when(s.errorAt)}): {s.error}
                      </span>
                    )}
                  </p>
                </div>
                <form action={syncLawsNow}>
                  <input type="hidden" name="code" value={src.code} />
                  <button className="btn-ghost min-h-[36px] text-sm">Шинэчлэх</button>
                </form>
              </li>
            );
          })}
        </ul>
      </section>

      <ClauseStatus />

      <ChatStatus />

      <LibraryStatus />

      <LawyerStatus />

      <CasesStatus />

      <section className="card p-5">
        <h2 className="text-base font-bold">Туршилт (төлбөргүй, жинхэнэ AI)</h2>
        <p className="mt-1 text-sm text-muted">Wire-гүйгээр шууд ажиллана. Anthropic-ийн зардал гарна.</p>
        <div className="mt-4 max-w-2xl">
          <TestUpload />
        </div>
      </section>

      <section>
        <h2 className="text-base font-bold">Сүүлийн шалгалтууд ({checks.length})</h2>
        <AiCostNote rate={rate} />
        {checks.length === 0 ? (
          <p className="card mt-3 p-8 text-center text-muted">Шалгалт алга.</p>
        ) : (
          <div className="card mt-3 overflow-x-auto">
            <table className="w-full min-w-[1120px] text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="p-3 font-semibold">Дугаар</th>
                  <th className="p-3 font-semibold">Үүссэн</th>
                  <th className="p-3 font-semibold">Төрөл</th>
                  <th className="p-3 font-semibold">Төлөв</th>
                  <th className="p-3 font-semibold">Хуудас</th>
                  <th className="p-3 font-semibold">Дүн</th>
                  <th className="p-3 font-semibold">Төлсөн</th>
                  <th className="p-3 font-semibold">Оролдлого</th>
                  <th className="p-3 font-semibold">Токен (оролт/гаралт)</th>
                  <th className="p-3 font-semibold">AI зардал</th>
                  <th className="p-3 font-semibold">Алдаа</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {checks.map((k) => (
                  <tr key={k.id}>
                    <td className="whitespace-nowrap p-3 font-semibold text-ink">{orderNo(k.id)}</td>
                    <td className="whitespace-nowrap p-3">
                      {when(k.createdAt)}
                      {k.test && <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-[11px] font-bold">туршилт</span>}
                    </td>
                    <td className="p-3">{CONTRACT_TYPE_LABEL[k.type]}</td>
                    <td className="p-3 font-semibold text-ink">{k.refundedAt ? "Буцаасан" : STATUS[k.status]}</td>
                    <td className="p-3">{k.pageCount}</td>
                    <td className="whitespace-nowrap p-3">{k.passId ? "Багц" : tg(k.priceMnt)}</td>
                    <td className="whitespace-nowrap p-3">{when(k.paidAt)}</td>
                    <td className="p-3">{k.attempts}</td>
                    <td className="whitespace-nowrap p-3">{k.usage ? `${k.usage.inputTokens} / ${k.usage.outputTokens}` : "—"}</td>
                    <td className="whitespace-nowrap p-3">
                      <AiCostCell usage={k.usage} model={c.model} rate={rate} />
                    </td>
                    <td className="max-w-[220px] truncate p-3 text-muted" title={k.error ?? ""}>
                      {k.error ?? "—"}
                    </td>
                    <td className="p-3">
                      <OrderActions svc="geree" row={k} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
