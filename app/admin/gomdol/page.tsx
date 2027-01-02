import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { Wizard } from "@/components/gomdol/v3/Wizard";
import { tg } from "@/data/prices";
import { isAdmin } from "@/lib/auth";
import { gereeConfig } from "@/lib/geree/config";
import { gomdolConfig } from "@/lib/gomdol/config";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { gomdolClosed, gomdolOpen } from "@/lib/gomdol/service";
import { FLOW_KEYS } from "@/lib/gomdol/v3/flow";
import { COMPLAINT_TYPE_LABEL, type ComplaintStatus } from "@/lib/gomdol/types";
import { usdMntRate } from "@/lib/geree/usage";
import { orderNo } from "@/lib/order-no";
import { AiCostCell, AiCostNote } from "../AiCost";
import { OrderActions } from "../OrderActions";
import { Shut } from "../Shut";
import { SignedTest } from "./TestForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Гомдол бичих — админ", robots: { index: false, follow: false } };

const STATUS: Record<ComplaintStatus, string> = {
  AWAITING_PAYMENT: "Төлбөр хүлээж",
  PAID: "Төлсөн",
  WRITING: "Бичиж",
  NEEDS_REVISION: "Засуулах",
  NEEDS_REUPLOAD: "Гэрээ дахин оруулах",
  DONE: "Дууссан",
  FAILED: "Амжилтгүй",
  EXPIRED: "Хугацаа дууссан",
  DELETED: "Устгасан",
};

const REASON = { config: "түлхүүр дутуу", disabled: "GOMDOL_ENABLED=1 биш", library: "хуулийн сан дутуу, өөрчлөгдсөн" } as const;

const fmt = new Intl.DateTimeFormat("mn-MN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });
const when = (d: Date | null) => (d ? fmt.format(d) : "—");
const yes = (ok: boolean) => (ok ? "✓ бэлэн" : "✗ алга");

/** Гомдол бичихийн админ — гомдлын агуулга (бичсэн текст, гомдол) ЭНД ХЭЗЭЭ Ч ХАРАГДАХГҮЙ */
export default async function GomdolAdminPage() {
  if (!(await isAdmin())) redirect("/admin");
  const gc = gereeConfig();
  const c = gomdolConfig();
  const d = getGomdolDeps();
  const rate = usdMntRate();
  const [shut, rows] = await Promise.all([gomdolClosed(d, true), d.store.listRecent(100)]);
  const [open, signed] = await Promise.all([gomdolOpen(d), gomdolOpen(d, "signed")]);
  const state = (x: typeof open) => (x.open ? "Нээлттэй" : `Хаалттай (${x.reason ? REASON[x.reason] : ""})`);

  return (
    <div className="container-page min-h-dvh space-y-8 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Logo />
          </Link>
          <h1 className="text-lg font-semibold text-muted">Гомдол бичих</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/geree" className="btn-ghost min-h-[40px] text-sm">
            Гэрээ шалгалт
          </Link>
          <Link href="/admin" className="btn-ghost min-h-[40px] text-sm">
            Админ
          </Link>
        </div>
      </header>

      <section className="card space-y-2 p-5 text-sm">
        <p className="text-base font-bold text-ink">Гэрээ хийгээгүй маргаан: {state(open)}</p>
        <p>
          Бэлэн {FLOW_KEYS.length} төрлөөс захиалж болох нь {FLOW_KEYS.length - shut.length}. AI хэрэглэхгүй. Заалт бүрийн эшилсэн хуулийг legalinfo.mn-ээс татсан сантай автоматаар тулгана.
        </p>
        <Shut items={shut.map((x) => ({ ...x, name: x.option }))} />
        <p className="pt-2 text-base font-bold text-ink">Гэрээ хийсэн маргаан: {state(signed)}</p>
        <p>
          ANTHROPIC_API_KEY: {gc.ai === "fake" ? "fake" : yes(!!gc.anthropicKey)} · WIRE_API_KEY: {gc.wire === "fake" ? "fake" : yes(!!gc.wireKey)} · Загвар: {c.model} · Үнэ:{" "}
          {tg(c.priceMnt)} · GOMDOL_ENABLED: {c.enabled ? "1" : "—"}
        </p>
        <p>AI зөвхөн гэрээг уншиж, заалтын байрыг олно. Дүгнэлт нь тогтсон дүрмээр, бичгүүд нь дээрх бэлэн заалтаас гарна.</p>
      </section>

      <section className="card p-5">
        <h2 className="text-base font-bold">Туршилт (төлбөргүй)</h2>
        <p className="mt-1 text-sm text-muted">Хаалттай үед ч ажиллана. AI хэрэглэхгүй тул зардал гарахгүй.</p>
        <div className="mt-4 max-w-2xl">
          <Wizard mode="test" closed={shut.map(({ kind, option, from }) => ({ kind, option, from }))} />
        </div>
        <details className="mt-6 max-w-2xl border-t border-line pt-4">
          <summary className="cursor-pointer text-[15px] font-semibold text-ink">«Гэрээ хийсэн» маргааны туршилт (жинхэнэ AI, зардал гарна)</summary>
          <div className="mt-3">
            <SignedTest />
          </div>
        </details>
      </section>

      <section>
        <h2 className="text-base font-bold">Сүүлийн гомдлууд ({rows.length})</h2>
        <AiCostNote rate={rate} />
        {rows.length === 0 ? (
          <p className="card mt-3 p-8 text-center text-muted">Гомдол алга.</p>
        ) : (
          <div className="card mt-3 overflow-x-auto">
            <table className="w-full min-w-[1160px] text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="p-3 font-semibold">Дугаар</th>
                  <th className="p-3 font-semibold">Үүссэн</th>
                  <th className="p-3 font-semibold">Гэрээ</th>
                  <th className="p-3 font-semibold">Төрөл</th>
                  <th className="p-3 font-semibold">Төлөв</th>
                  <th className="p-3 font-semibold">Дүн</th>
                  <th className="p-3 font-semibold">Төлсөн</th>
                  <th className="p-3 font-semibold">Засвар</th>
                  <th className="p-3 font-semibold">Токен (оролт/гаралт)</th>
                  <th className="p-3 font-semibold">AI зардал</th>
                  <th className="p-3 font-semibold">Алдаа</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((k) => (
                  <tr key={k.id}>
                    <td className="whitespace-nowrap p-3 font-semibold text-ink">{orderNo(k.id)}</td>
                    <td className="whitespace-nowrap p-3">
                      {when(k.createdAt)}
                      {k.test && <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-[11px] font-bold">туршилт</span>}
                    </td>
                    <td className="whitespace-nowrap p-3">{k.door === "signed" ? "Хийсэн" : "Хийгээгүй"}</td>
                    <td className="p-3">{COMPLAINT_TYPE_LABEL[k.type]}</td>
                    <td className="p-3 font-semibold text-ink">{k.refundedAt ? "Буцаасан" : STATUS[k.status]}</td>
                    <td className="whitespace-nowrap p-3">{k.passId ? "Багц" : tg(k.priceMnt)}</td>
                    <td className="whitespace-nowrap p-3">{when(k.paidAt)}</td>
                    <td className="p-3">{k.revisionUsed ? "ашигласан" : "—"}</td>
                    <td className="whitespace-nowrap p-3">{k.usage ? `${k.usage.inputTokens} / ${k.usage.outputTokens}` : "—"}</td>
                    <td className="whitespace-nowrap p-3">
                      <AiCostCell usage={k.usage} model={c.model} rate={rate} />
                    </td>
                    <td className="max-w-[220px] truncate p-3 text-muted" title={k.error ?? ""}>
                      {k.error ?? "—"}
                    </td>
                    <td className="p-3">
                      <OrderActions svc="gomdol" row={k} />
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
