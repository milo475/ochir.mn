import type { ReactNode } from "react";
import { CONTRACT_PERCENT, LEGAL_PERCENT, SAMPLE_LATE_DAYS, SAMPLE_RENT_MNT, lateFee } from "@/components/geree/landing/late-fee";
import { tg } from "@/data/prices";
import type { CheckReport } from "@/lib/geree/check/types";

/** Текст доторх нэг хэсгийг тодруулна; олдохгүй бол текстээ хэвээр нь үлдээнэ */
function Marked({ text, part, className }: { text: string; part: string; className: string }) {
  const at = text.indexOf(part);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className={`whitespace-nowrap rounded px-1 ${className}`}>{part}</mark>
      {text.slice(at + part.length)}
    </>
  );
}

function Panel({ step, title, tone, children, foot }: { step: number; title: string; tone: string; children: ReactNode; foot: ReactNode }) {
  return (
    <li className={`flex min-w-0 flex-col rounded-xl border p-4 sm:p-6 ${tone}`}>
      <h3 className="flex items-center gap-3 text-[17px] font-bold leading-snug">
        <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-[14px] text-surface">
          {step}
        </span>
        {title}
      </h3>
      <p className="mt-3 flex-1 font-display text-[19px] font-semibold leading-[1.45] sm:mt-4 sm:text-[21px] text-ink">{children}</p>
      <div className="mt-4 border-t border-line pt-3 text-[15px] sm:mt-5 sm:pt-4 leading-snug">{foot}</div>
    </li>
  );
}

/** «Өмнө нь → дараа нь»: жишээ тайлангийн алдангийн заалт (components/geree/landing/sample). Үг нь тэндээс, тоог нь кодоор */
export function ClauseFix({ report }: { report: CheckReport }) {
  const f = report.items.find((x) => x.id === "penalty.daily")!;
  const quote = report.reading.clauses.find((c) => c.id === f.clauses[0])!.quote.replace(/^[\d.]+\s*/, "");
  const law = report.laws["232.6"]!;
  const rule = law.paragraphs[0]!;
  const loss = (n: string, className = "") => (
    <>
      {SAMPLE_LATE_DAYS} хоног хоцорвол <span className={`mt-1 block text-[28px] font-bold leading-tight tracking-tight ${className}`}>{n}</span>
    </>
  );
  return (
    <>
      <ol className="mt-6 grid gap-3 sm:gap-4 lg:grid-cols-3">
        <Panel step={1} title="Гэрээнд ингэж бичсэн байсан" tone="border-tertiary/50 bg-surface" foot={loss(lateFee(CONTRACT_PERCENT), "text-tertiary")}>
          «
          <Marked text={quote} part="1 хувиар" className="bg-tertiary/20 text-ink" />»
        </Panel>
        <Panel
          step={2}
          title="Хуульд ингэж заасан"
          tone="border-line bg-surface"
          foot={
            <a href={law.sourceUrl} target="_blank" rel="noopener noreferrer" className="link inline-block py-1">
              {law.lawTitle}, {rule.num}
            </a>
          }
        >
          <Marked text={rule.text} part="0,5 хувиас хэтрэхгүй" className="bg-accent/30 text-ink" />
        </Panel>
        <Panel step={3} title="Ингэж засуулахыг санал болгоно" tone="border-ink bg-surface" foot={loss(lateFee(LEGAL_PERCENT), "text-ink")}>
          <Marked text={f.text!} part="0,5 хувийн" className="bg-accent text-accent-ink" />
        </Panel>
      </ol>
      <p className="mt-4 max-w-3xl text-[14px] leading-relaxed text-muted">
        Жишээ гэрээ зохиомол. Сарын {tg(SAMPLE_RENT_MNT)} түрээсээ {SAMPLE_LATE_DAYS} хоног хоцроосон үеийн алдангийг тооцов.
      </p>
    </>
  );
}
