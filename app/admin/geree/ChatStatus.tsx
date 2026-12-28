import { accountConfig } from "@/lib/account/config";
import { accountStore } from "@/lib/account/store-deps";
import { chatConfig, TALK_DAILY } from "@/lib/chat/config";
import { getStats } from "@/lib/stats/deps";
import { statDay } from "@/lib/stats/stats";

const DAYS = 30;

/** AI чат (зардалтай) ба бүртгэл: зөвхөн тоо, хүний асуулт, имэйлийг админд ч харуулахгүй */
export async function ChatStatus() {
  const c = chatConfig();
  const { open } = accountConfig();
  const now = new Date();
  const today = statDay(now);
  const [rows, accounts] = await Promise.all([getStats().range(statDay(new Date(now.getTime() - (DAYS - 1) * 86_400_000)), today), accountStore().count()]);
  const sum = (key: string, day?: string) => rows.filter((r) => r.key === key && (!day || r.day === day)).reduce((n, r) => n + r.count, 0);
  return (
    <section className="card space-y-2 p-5 text-sm">
      <h2 className="text-base font-bold">AI чат, бүртгэл</h2>
      <p className="text-ink">
        {c.enabled ? "Нээлттэй" : "Хаалттай (CHAT_ENABLED=0)"} · Өнөөдөр: <b>{sum("chat:asked", today)}</b> / {c.dailyCap} хуулийн асуулт (CHAT_DAILY), нийт мессеж <b>{sum("talk:asked", today)}</b> / {TALK_DAILY}
      </p>
      <p>
        Сүүлийн {DAYS} хоног: {sum("talk:asked")} мессеж, үүнээс {sum("chat:asked")} хуулийн асуулт, {sum("chat:done")} хариу өгсөн, өдрийн хязгаарт тулж {sum("chat:full") + sum("talk:full")} удаа буцсан.
      </p>
      <p>
        Google-ээр нэвтрэх: {open ? "нээлттэй" : "хаалттай (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET бөглөөгүй)"} · Бүртгэл: <b>{accounts}</b>
      </p>
    </section>
  );
}
