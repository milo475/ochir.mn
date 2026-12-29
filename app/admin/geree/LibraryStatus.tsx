import { CORE_CODE, usesOf } from "@/lib/laws/collect";
import { getLawsStore } from "@/lib/laws/deps";
import { niceTitle } from "@/lib/laws/rules";

const fmt = new Intl.DateTimeFormat("mn-MN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });
const WHY = { future: "мөрдөгдөж эхлээгүй", unknown_date: "мөрдөх өдөр нь тодорхойгүй", old: "шинэ найруулгаар солигдсон", skip: "хэрэглэхгүй гэж тэмдэглэсэн" } as const;

/** Чат, «Өөр гэрээ, бичиг»-т хэрэглэдэг бүх хуулийн сангийн явц */
export async function LibraryStatus() {
  const rows = (await getLawsStore().all()).filter((r) => r.listed);
  const use = usesOf(rows, new Date());
  const used = rows.filter((r) => use.get(r.id)?.use);
  const own = used.filter((r) => !CORE_CODE.has(r.id));
  const ready = own.filter((r) => r.syncedAt && r.articleCount > 0);
  const failed = own.filter((r) => r.error);
  const last = Math.max(0, ...rows.map((r) => r.syncedAt?.getTime() ?? 0));
  const next = rows.flatMap((r) => {
    const u = use.get(r.id);
    return u?.use && u.next ? [`${niceTitle(r.title)} (${u.next.at})`] : [];
  });
  const out = rows.flatMap((r) => {
    const u = use.get(r.id);
    return u && !u.use ? [{ id: r.id, title: niceTitle(r.title), why: WHY[u.why], at: r.effectiveAt }] : [];
  });
  return (
    <section className="card space-y-2 p-5 text-sm">
      <h2 className="text-base font-bold">Бүх хуулийн сан (чат, «Өөр гэрээ, бичиг»)</h2>
      {rows.length === 0 ? (
        <p>Хоосон. Сервер ажиллаж эхэлмэгц legalinfo.mn-ээс өөрөө дүүргэнэ, 2 цаг орчим болно.</p>
      ) : (
        <>
          <p className="text-ink">
            Мөрдөгдөж байгаа: <b>{used.length}</b> · Бэлэн: <b>{ready.length + used.length - own.length}</b> · Хараахан уншаагүй: {own.length - ready.length} · Сүүлд уншсан: {last ? fmt.format(new Date(last)) : "—"}
          </p>
          <p>Хуулийн жагсаалт, текстийг legalinfo.mn-ээс өөрөө шинэчилж байна.</p>
        </>
      )}
      {next.length > 0 && <p>Удахгүй шинэ найруулга мөрдөгдөх: {next.join(", ")}</p>}
      {failed.length > 0 && (
        <details>
          <summary className="cursor-pointer font-semibold text-ink">Уншихад алдаа гарсан: {failed.length}</summary>
          <ul className="mt-1 list-disc pl-5">
            {failed.map((r) => (
              <li key={r.id}>
                {niceTitle(r.title)}: {r.error} {r.syncedAt ? "(өмнөх хуулбар хэвээр)" : "(чатад алга)"}
              </li>
            ))}
          </ul>
        </details>
      )}
      {out.length > 0 && (
        <details>
          <summary className="cursor-pointer font-semibold text-ink">Одоо хэрэглэхгүй байгаа: {out.length}</summary>
          <ul className="mt-1 list-disc pl-5">
            {out.map((r) => (
              <li key={r.id}>
                {r.title}: {r.why}
                {r.at ? ` (${r.at})` : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
