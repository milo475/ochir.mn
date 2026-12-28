import { getStats } from "@/lib/stats/deps";
import { statDay } from "@/lib/stats/stats";
import { clauseConfig } from "@/lib/zaalt/config";

const DAYS = 30;

/** Нэг заалтын үнэгүй шалгалт: AI зардалтай тул хэдэн удаа ашигласныг харуулна */
export async function ClauseStatus() {
  const c = clauseConfig();
  const now = new Date();
  const today = statDay(now);
  const rows = await getStats().range(statDay(new Date(now.getTime() - (DAYS - 1) * 86_400_000)), today);
  const sum = (key: string, day?: string) => rows.filter((r) => r.key === key && (!day || r.day === day)).reduce((n, r) => n + r.count, 0);
  return (
    <section className="card space-y-2 p-5 text-sm">
      <h2 className="text-base font-bold">Нэг заалтын үнэгүй шалгалт</h2>
      <p className="text-ink">
        {c.enabled ? "Нээлттэй" : "Хаалттай (ZAALT_ENABLED=0)"} · Өнөөдөр: <b>{sum("zaalt:asked", today)}</b> / {c.dailyCap} (ZAALT_DAILY)
      </p>
      <p>
        Сүүлийн {DAYS} хоног: {sum("zaalt:asked")} удаа шалгасан, {sum("zaalt:done")} хариу өгсөн, өдрийн хязгаарт тулж {sum("zaalt:full")} хүн буцсан.
      </p>
    </section>
  );
}
