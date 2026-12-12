/**
 * «Систем» хуудасны hero — нэг өдрийн самбарын жишээ (зохиомол өгөгдөл,
 * «жишээ» шошготой). Захиалга, үлдэгдэл, ажилтны эрх нэг дэлгэцэнд.
 */
const kpis: { label: string; value: string; alert?: boolean }[] = [
  { label: "Өнөөдрийн захиалга", value: "48" },
  { label: "Хүргэгдсэн", value: "41" },
  { label: "Дуусах дөхсөн бараа", value: "3", alert: true },
];

type Tone = "wait" | "go" | "done";
const orders: { no: string; who: string; items: string; status: string; tone: Tone }[] = [
  { no: "1024", who: "Номин", items: "2 бараа", status: "Савлаж байна", tone: "wait" },
  { no: "1023", who: "Бат-Эрдэнэ", items: "1 бараа", status: "Хүргэлтэнд", tone: "go" },
  { no: "1022", who: "Сараа", items: "3 бараа", status: "Хүргэгдсэн", tone: "done" },
  { no: "1021", who: "Тэмүүлэн", items: "1 бараа", status: "Төлбөр хүлээж буй", tone: "wait" },
];

const roles = ["Менежер", "Нярав", "Борлуулагч", "Жолооч"];

const TONE: Record<Tone, string> = {
  wait: "border-line bg-bg text-muted",
  go: "border-transparent bg-accent-soft text-accent-strong",
  done: "border-ink text-ink",
};

export function SystemMock() {
  return (
    <figure aria-label="Жишээ: системийн өнөөдрийн самбар" className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <span className="text-sm font-semibold text-ink">Өнөөдөр</span>
        <span className="tag border-line text-muted">жишээ</span>
      </div>
      <dl className="grid grid-cols-3 gap-px bg-line">
        {kpis.map((k) => (
          <div key={k.label} className="bg-surface px-4 py-4">
            <dt className="text-xs leading-snug text-muted">{k.label}</dt>
            <dd className={`mt-1 text-2xl font-bold tabular-nums ${k.alert ? "text-accent-strong" : "text-ink"}`}>{k.value}</dd>
          </div>
        ))}
      </dl>
      <ul className="divide-y divide-line border-t border-line">
        {orders.map((o) => (
          <li key={o.no} className="flex items-center gap-3 px-5 py-3 text-sm">
            <span className="w-11 shrink-0 tabular-nums text-muted">№{o.no}</span>
            <span className="min-w-0 flex-1 truncate text-text">
              {o.who} <span className="text-muted">· {o.items}</span>
            </span>
            <span className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE[o.tone]}`}>{o.status}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2 border-t border-line bg-bg px-5 py-3 text-xs">
        <span className="text-muted">Эрх:</span>
        {roles.map((r) => (
          <span key={r} className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-text">
            {r}
          </span>
        ))}
      </div>
    </figure>
  );
}
