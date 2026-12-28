import { accountConfig } from "@/lib/account/config";
import { accountStore } from "@/lib/account/store-deps";
import { chatConfig, TALK_DAILY } from "@/lib/chat/config";
import { getStats } from "@/lib/stats/deps";
import { statDay } from "@/lib/stats/stats";
import { tg } from "@/data/prices";
import { orderNo } from "@/lib/order-no";
import { passOpen } from "@/lib/pass/config";
import { PLANS } from "@/lib/pass/plans";
import { passStore } from "@/lib/pass/store-deps";
import { OrderActions } from "../OrderActions";
import { passRow } from "../orders";

const DAYS = 30;
const PASSES = 50;
const date = new Intl.DateTimeFormat("mn-MN", { dateStyle: "short", timeZone: "Asia/Ulaanbaatar" });

/** AI чат (зардалтай) ба бүртгэл: зөвхөн тоо, хүний асуулт, имэйлийг админд ч харуулахгүй */
export async function ChatStatus() {
  const c = chatConfig();
  const { open } = accountConfig();
  const now = new Date();
  const today = statDay(now);
  const [rows, accounts, passes] = await Promise.all([getStats().range(statDay(new Date(now.getTime() - (DAYS - 1) * 86_400_000)), today), accountStore().count(), passStore().recent(PASSES)]);
  const sum = (key: string, day?: string) => rows.filter((r) => r.key === key && (!day || r.day === day)).reduce((n, r) => n + r.count, 0);
  return (
    <section className="card space-y-2 p-5 text-sm">
      <h2 className="text-base font-bold">AI чат, бүртгэл</h2>
      <p className="text-ink">
        {c.enabled ? "Нээлттэй" : "Хаалттай (CHAT_ENABLED=0)"} · Өнөөдөр: <b>{sum("chat:asked", today)}</b> / {c.dailyCap} үнэгүй хуулийн асуулт (CHAT_DAILY), нийт мессеж <b>{sum("talk:asked", today)}</b> / {TALK_DAILY}
      </p>
      <p>
        Сүүлийн {DAYS} хоног: {sum("talk:asked")} мессеж, үүнээс {sum("chat:asked")} хуулийн асуулт, {sum("chat:done")} хариу өгсөн, өдрийн хязгаарт тулж {sum("chat:full") + sum("talk:full")} удаа буцсан.
      </p>
      <p>
        Google-ээр нэвтрэх: {open ? "нээлттэй" : "хаалттай (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET бөглөөгүй)"} · Бүртгэл: <b>{accounts}</b>
      </p>
      <p>
        Багц зарж байгаа: {passOpen() ? "тийм" : "үгүй (CHAT_PASS=0, эсвэл нэвтрэлт хаалттай)"} · Багцтай хүмүүс сүүлийн {DAYS} хоногт <b>{sum("pass:asked")}</b> хуулийн асуулт асуусан.
      </p>
      {passes.length > 0 && (
        <details>
          <summary className="cursor-pointer font-semibold text-ink">Худалдаж авсан багцууд (сүүлийн {PASSES} хүртэл)</summary>
          <p className="mt-2 text-muted">7 хоногийн дотор, нэг ч асуулт, бичиг ашиглаагүй бол бүтэн буцаана гэж амласан.</p>
          <ul className="mt-2 divide-y divide-line">
            {passes.map((p) => (
              <li key={p.id} className="flex flex-col items-start gap-3 py-3 lg:flex-row lg:justify-between">
                <p>
                  <b className="font-semibold text-ink">{orderNo(p.id)}</b> · {PLANS[p.plan].label} · {tg(p.priceMnt)} · төлсөн {date.format(p.paidAt!)} · {date.format(p.startsAt!)}–{date.format(p.endsAt!)} · <b className="text-ink">{p.usedTotal}</b> асуулт асуусан, <b className="text-ink">{p.docsUsed}</b>/{p.docs} бичиг ашигласан
                </p>
                <OrderActions svc="pass" row={passRow(p)} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
