import { tg } from "@/data/prices";
import { canReissue, isRefundable } from "@/lib/geree/delivery";
import { PAYMENT_MISMATCH } from "@/lib/geree/store";
import type { ActionSvc } from "./orders";
import { NewLink } from "./NewLink";
import { acceptOrder, refundOrder, retryOrder, undoRefundOrder } from "./order-actions";

interface Row {
  id: string;
  status: string;
  priceMnt: number;
  paidAt: Date | null;
  deliveredAt: Date | null;
  refundedAt: Date | null;
  error: string | null;
  test: boolean;
  passId?: string | null;
}

/** Таараагүй төлбөрийг хүлээж авсны дараа юу болох вэ */
const AFTER: Partial<Record<ActionSvc, string>> = { huulch: "Хуульчийн жагсаалтад орно.", pass: "Багц нь шууд эхэлнэ." };

function Action({ svc, id, action, label, cls = "btn-ghost" }: { svc: ActionSvc; id: string; action: (f: FormData) => Promise<void>; label: string; cls?: string }) {
  return (
    <form action={action}>
      <input type="hidden" name="svc" value={svc} />
      <input type="hidden" name="id" value={id} />
      <button className={`${cls} min-h-[36px] whitespace-nowrap text-sm`}>{label}</button>
    </form>
  );
}

/** Нэг захиалгад боломжтой үйлдлүүд. Бичиг нь гарсан захиалгад буцаалт огт харагдахгүй */
export function OrderActions({ svc, row }: { svc: ActionSvc; row: Row }) {
  if (row.refundedAt) return <Action svc={svc} id={row.id} action={undoRefundOrder} label="Буцаасныг болих" />;
  return (
    <div className="flex flex-wrap items-start gap-2 lg:shrink-0">
      {row.status === "FAILED" && <Action svc={svc} id={row.id} action={retryOrder} label="Дахин ажиллуулах" cls="btn-dark" />}
      {!row.paidAt && row.error === PAYMENT_MISMATCH && (
        <Confirm label="Төлсөн гэж үзэх" text={`Wire дээр ${tg(row.priceMnt)} орсныг шалгасан бол дарна. ${AFTER[svc] ?? "Бичгийг нь шууд бэлдэж эхэлнэ."}`}>
          <Action svc={svc} id={row.id} action={acceptOrder} label="Тийм, төлсөн" cls="btn-dark" />
        </Confirm>
      )}
      {isRefundable(row) && (
        <Confirm
          label={row.passId ? "Багцад нь буцаах" : "Буцаасан гэж тэмдэглэх"}
          text={
            row.passId
              ? "Энэ бичиг багцаас эхэлсэн тул буцаах мөнгө байхгүй. Захиалга зогсож, багцад нь нэг бичгийг буцааж нэмнэ."
              : `Энэ товч мөнгө шилжүүлэхгүй. ${tg(row.priceMnt)}-ийг Wire/QPay-ээс өөрөө буцаасны дараа дарна. ${svc === "pass" ? "Багц нь тэр дороо" : "Захиалга"} зогсож, орлогоос хасагдана.`
          }
        >
          <Action svc={svc} id={row.id} action={refundOrder} label={row.passId ? "Тийм, буцаах" : "Тийм, буцаасан"} cls="btn-dark" />
        </Confirm>
      )}
      {svc !== "huulch" && svc !== "pass" && canReissue(row) && <NewLink svc={svc} id={row.id} />}
    </div>
  );
}

function Confirm({ label, text, children }: { label: string; text: string; children: React.ReactNode }) {
  return (
    <details className="max-w-[280px]">
      <summary className="btn-ghost inline-flex min-h-[36px] cursor-pointer list-none whitespace-nowrap text-sm">{label}</summary>
      <div className="mt-2 space-y-2 rounded-lg border border-line bg-bg p-3 text-sm">
        <p>{text}</p>
        {children}
      </div>
    </details>
  );
}
