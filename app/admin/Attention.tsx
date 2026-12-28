import { tg } from "@/data/prices";
import { attention, explainError, type AttentionKind } from "@/lib/admin/attention";
import { getDeps } from "@/lib/geree/deps";
import { gereeOpen } from "@/lib/geree/service";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { gomdolOpen } from "@/lib/gomdol/service";
import { OrderActions } from "./OrderActions";
import { actionSvc, owedOrders, SERVICE } from "./orders";

const KIND: Record<AttentionKind, { title: string; text: string }> = {
  mismatch: { title: "Төлбөр таараагүй", text: "" },
  refund: { title: "Төлсөн хүний бүртгэл алга", text: "" },
  stopped: { title: "Зогссон — таны шийдвэр хэрэгтэй", text: "Автомат оролдлого дууссан. Дахин ажиллуулах эсвэл төлбөрийг нь буцаах хэрэгтэй." },
  lawyer: { title: "Хуульчийн хариуг хүлээж байна", text: "Хуульч /huulch хуудсанд хариулна. Хариулж чадахгүй бол төлбөрийг нь буцаана." },
  delayed: { title: "Удааширсан", text: "Систем бичиг гартал өөрөө дахин оролдож байна." },
  customer: { title: "Хэрэглэгчийг хүлээж байна", text: "Зураг уншигдаагүй эсвэл мэдээлэл дутуу. Хэрэглэгч үнэгүй дахин илгээнэ." },
};
const REASON = { config: "түлхүүр дутуу", disabled: "тохиргоогоор хаасан", library: "хуулийн сан дутуу" } as const;

function waited(ms: number): string {
  const min = Math.max(0, Math.floor(ms / 60_000));
  if (min < 60) return `${min} минут`;
  if (min < 48 * 60) return `${Math.floor(min / 60)} цаг ${min % 60} минут`;
  return `${Math.floor(min / 1440)} хоног`;
}

/** Мөнгө төлсөн ч бичгээ аваагүй захиалга, хаалттай үйлчилгээ — эзний өдөр бүр харах жагсаалт */
export async function Attention() {
  const now = new Date();
  const [check, signed, none, owed] = await Promise.all([gereeOpen(getDeps()), gomdolOpen(getGomdolDeps(), "signed"), gomdolOpen(getGomdolDeps(), "none"), owedOrders()]);
  const items = attention(owed, now);
  const orders = new Map(owed.map((o) => [`${o.svc}:${o.id}`, o]));
  const system = [
    ...([["geree", check], ["margaan", signed], ["gomdol", none]] as const).flatMap(([svc, s]) => (s.open ? [] : [`«${SERVICE[svc]}» хаалттай байна: ${s.reason ? REASON[s.reason] : ""}. Шинэ захиалга авахгүй.`])),
    ...(process.env.ORDER_WEBHOOK_URL ? [] : ["Утсанд очих мэдэгдэл тохируулаагүй (ORDER_WEBHOOK_URL). Асуудал гарвал зөвхөн энэ хуудсанд харагдана."]),
  ];

  return (
    <section className="mt-8" aria-labelledby="attention-h">
      <h2 id="attention-h" className="text-base font-bold text-ink">
        Анхаарах{items.length > 0 && ` (${items.length})`}
      </h2>
      {system.length > 0 && (
        <ul className="card mt-3 space-y-1.5 p-4 text-sm text-ink">
          {system.map((s) => (
            <li key={s}>⚠️ {s}</li>
          ))}
        </ul>
      )}
      {items.length === 0 ? (
        <p className="card mt-3 p-4 text-sm text-muted">Хүлээгдсэн захиалга алга. Төлсөн хүн бүр бичгээ авсан, эсвэл яг одоо бэлдэж байна.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {items.map((o) => (
            <li key={`${o.svc}:${o.id}`} className="card flex flex-col items-start gap-4 p-4 text-sm lg:flex-row lg:justify-between">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-base font-bold text-ink">{KIND[o.kind].title}</p>
                <p className="text-ink">
                  <b className="font-semibold">{o.orderNo}</b> · {SERVICE[o.svc]} · {o.passId ? "багцаас" : tg(o.priceMnt)} · {o.paidAt ? "төлснөөс" : "үүссэнээс"} хойш {waited(now.getTime() - (o.paidAt ?? o.createdAt).getTime())}
                </p>
                <p>
                  {(o.kind === "customer" ? [KIND.customer.text, o.resubmits > 0 ? `Одоогоор ${o.resubmits} удаа дахин илгээсэн.` : ""] : [explainError(o.error), KIND[o.kind].text]).filter(Boolean).join(" ")}
                </p>
              </div>
              <OrderActions svc={actionSvc(o.svc)} row={orders.get(`${o.svc}:${o.id}`)!} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
