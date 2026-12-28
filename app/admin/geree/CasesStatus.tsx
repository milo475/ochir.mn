import { COLLECT, collectPause } from "@/lib/cases/collect";
import { casesEnabled, getCasesStore } from "@/lib/cases/deps";

const n = (x: number) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const fmt = new Intl.DateTimeFormat("mn-MN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });

/** Шүүхийн шийдвэрийн сангийн явц */
export async function CasesStatus() {
  const store = getCasesStore();
  const [c, states] = await Promise.all([store.counts(), store.states()]);
  const byType = new Map(states.map((s) => [s.type, s]));
  const pause = collectPause(store, new Date());
  const filling = COLLECT.filter((t) => !byType.get(t.type)?.filled).map((t) => t.name);
  return (
    <section className="card space-y-2 p-5 text-sm">
      <h2 className="text-base font-bold">Шүүхийн шийдвэрийн сан (shuukh.mn)</h2>
      <p className="text-ink">
        Уншсан: <b>{n(c.read)}</b> · Олдсон: {n(c.found)} · Уншигдаагүй үлдсэн: {n(c.failed)} · Хамгийн сүүлийн шийдвэр: {c.latest ?? "—"}
      </p>
      <p>
        {!casesEnabled()
          ? "Зогсоосон (CASES_ENABLED=0). Хэрэглэгчид харагдахгүй."
          : pause.on
            ? `Сайт хариу өгөхгүй байна, ${fmt.format(pause.until)}-д өөрөө дахин оролдоно.`
            : filling.length
              ? `Дүүргэж байна (10 секунд тутам нэг хуудас). Дутуу: ${filling.join(", ")}.`
              : "Дүүрсэн. Шинээр гарсныг өдөр бүр нэмж байна."}
      </p>
    </section>
  );
}
