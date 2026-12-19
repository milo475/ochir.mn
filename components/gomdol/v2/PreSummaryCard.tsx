import { tg } from "@/data/prices";
import { lawGenitive } from "@/lib/gomdol/letter";
import { COURTS_SOURCE, SIMPLIFIED_NOTE } from "@/lib/gomdol/v2/courts";
import { FEE_SOURCE } from "@/lib/gomdol/v2/fee";
import type { PreSummary } from "@/lib/gomdol/v2/presummary";

type Row = { label: string; lines: string[] };

function rows(p: PreSummary): Row[] {
  const out: Row[] = [];
  const amount = p.valueMnt !== null ? tg(p.valueMnt) : p.nonMoney ? "Мөнгөн бус шаардлага — үнийг шүүх тогтооно" : "Дүн бичээгүй";
  if (p.labor) {
    out.push({ label: "Шаардах дүн", lines: [amount] });
    out.push({ label: "Хаана хандах", lines: [`Эхлээд ${p.laborWhere} — хуулиар эхлээд тэнд хандана.`] });
  } else {
    out.push({ label: "Нэхэмжлэлийн үнэ", lines: [amount] });
    if (p.feeMnt !== null) {
      out.push({
        label: "Улсын тэмдэгтийн хураамж (тооцоо)",
        lines: [
          tg(p.feeMnt),
          `${lawGenitive(FEE_SOURCE.law)} ${FEE_SOURCE.paragraph}-д заасны дагуу. Шүүх эцэслэн тогтооно.${p.nonMoney ? " Мөнгөн бус шаардлагын хураамжийг шүүх тогтооно." : ""}`,
        ],
      });
    }
    out.push({
      label: "Шүүхэд өгөх бол",
      lines: p.courts
        ? [p.courts.civil, ...(p.courts.simplified ? [`${p.courts.simplified} — ${SIMPLIFIED_NOTE}`] : [])]
        : [`Аймаг, сумын анхан шатны шүүхийг ${lawGenitive(COURTS_SOURCE.law)} хавсралтаас (legalinfo.mn) харна.`],
    });
  }
  out.push({ label: "Танд байгаа баримт", lines: [p.evidence.length ? p.evidence.join("; ") : "Жагсаагаагүй"] });
  out.push({ label: "Төлсний дараа", lines: [`${p.docs.join(", ")} — ихэвчлэн ${p.minutes} минут`] });
  return out;
}

/** «Хянах» алхам: төлөхөөс өмнөх үнэгүй товч дүн — кодоор тооцсон, AI-гүй */
export function PreSummaryCard({ p }: { p: PreSummary }) {
  return (
    <section className="rounded-xl border border-ink/15 bg-surface p-4 sm:p-5" aria-labelledby="pre-summary-title">
      <h3 id="pre-summary-title" className="text-[17px] font-bold text-ink">
        Таны хэргийн товч дүн (үнэгүй)
      </h3>
      <dl className="mt-3 space-y-3">
        {rows(p).map((r) => (
          <div key={r.label}>
            <dt className="text-[13px] font-semibold text-muted">{r.label}</dt>
            {r.lines.map((l, i) => (
              <dd key={i} className={i === 0 ? "mt-0.5 text-[15px] text-ink" : "mt-0.5 text-[13px] leading-relaxed text-muted"}>
                {l}
              </dd>
            ))}
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">Таны хариултаар урьдчилан тооцсон. Эцсийн бичгийг AI таны хариултаар бичнэ.</p>
    </section>
  );
}
