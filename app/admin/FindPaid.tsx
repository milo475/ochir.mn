import { tg } from "@/data/prices";
import { FIND_DAYS, parseFind } from "@/lib/admin/find-paid";
import { canReissue } from "@/lib/geree/delivery";
import { NewLink } from "./NewLink";
import { actionSvc, findPaidOrders, SERVICE } from "./orders";

export interface FindParams {
  dugaar?: string | string[];
  odor?: string | string[];
  tsag?: string | string[];
  dun?: string | string[];
}

const LIMIT = 50;
const fmt = new Intl.DateTimeFormat("mn-MN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ulaanbaatar" });
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";

/** Линкээ алдсан хүний төлсөн захиалгыг олж, шинэ линк гаргана */
export async function FindPaid({ params }: { params: FindParams }) {
  const i = { no: one(params.dugaar), day: one(params.odor), time: one(params.tsag), amount: one(params.dun) };
  const q = parseFind(i, new Date());
  const found = q ? await findPaidOrders(q) : [];

  return (
    <section className="mt-8 scroll-mt-4" id="haih" aria-labelledby="find-h">
      <h2 id="find-h" className="text-base font-bold text-ink">
        Линкээ алдсан хүний захиалга хайх
      </h2>
      <form action="/admin#haih" className="card mt-3 space-y-3 p-4 text-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Захиалгын дугаар" name="dugaar" value={i.no} placeholder="OS-7K3F9Q" />
          <Field label="Төлсөн өдөр" name="odor" value={i.day} type="date" />
          <Field label="Төлсөн цаг (ойролцоогоор)" name="tsag" value={i.time} type="time" />
          <Field label="Дүн" name="dun" value={i.amount} placeholder="15000" numeric />
        </div>
        <p className="text-muted">
          Мэддэгээ л бөглөөрэй. Цаг нь Улаанбаатарынх: өмнөх 1, дараах 2 цагийг хамт хайна. Өдөр бичээгүй бол сүүлийн {FIND_DAYS} хоногоос, цаг
          дангаараа бол өнөөдрөөс хайна.
        </p>
        <button className="btn-dark min-h-[44px] w-full text-sm sm:w-auto">Хайх</button>
      </form>

      {q && found.length === 0 && (
        <p className="card mt-3 p-4 text-sm text-muted" role="status">
          Тохирох төлсөн захиалга олдсонгүй. Дүн эсвэл цагийг нь хоослоод дахин хайгаарай.
        </p>
      )}
      {found.length > 0 && (
        <>
          <p className="mt-3 text-sm text-muted" role="status">
            {found.length} захиалга олдлоо{found.length > LIMIT && `. Сүүлийн ${LIMIT}-г харуулж байна, өдөр, цагаа нарийсгаарай`}
          </p>
          <ul className="mt-2 space-y-3">
            {found.slice(0, LIMIT).map((o) => (
              <li key={`${o.svc}:${o.id}`} className="card flex flex-col items-start gap-3 p-4 text-sm sm:flex-row sm:justify-between">
                <div className="space-y-1">
                  <p className="text-base font-bold text-ink">
                    {o.orderNo}
                    {o.test && <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-[11px] font-bold">туршилт</span>}
                  </p>
                  <p className="text-ink">
                    {SERVICE[o.svc]} · {tg(o.priceMnt)}
                  </p>
                  <p>Төлсөн: {fmt.format(o.paidAt)}</p>
                </div>
                {o.svc === "huulch" ? (
                  <p className="text-muted">Хариу нь тухайн гэрээ, гомдлынх нь линк дээр гарна</p>
                ) : o.svc === "pass" ? (
                  <p className="text-muted">{o.refundedAt ? "Төлбөрийг нь буцаасан" : "Багц нь төлсөн хүний бүртгэлд байна, линк хэрэггүй"}</p>
                ) : canReissue(o) ? (
                  <NewLink svc={actionSvc(o.svc)} id={o.id} />
                ) : (
                  <p className="text-muted">{o.refundedAt ? "Төлбөрийг нь буцаасан" : "Бичиг нь устсан"} тул шинэ линк гарахгүй</p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Field({ label, name, value, type = "text", placeholder, numeric }: { label: string; name: string; value: string; type?: string; placeholder?: string; numeric?: boolean }) {
  return (
    <label className="block min-w-0">
      <span className="font-semibold text-ink">{label}</span>
      <input className="field mt-1 min-w-0" name={name} type={type} defaultValue={value} placeholder={placeholder} inputMode={numeric ? "numeric" : undefined} autoComplete="off" />
    </label>
  );
}
