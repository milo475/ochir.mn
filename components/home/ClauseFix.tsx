import type { ReactNode } from "react";
import { SAMPLE_REPORT } from "@/components/geree/landing/sample";
import { tg } from "@/data/prices";

/** Жишээ гэрээний түрээс (FinePrint 2.1) ба хоцорсон хоног — мөнгөний зөрүүг харуулахад */
const RENT = 1_200_000;
const DAYS = 30;
const late = (percentPerDay: number) => tg(Math.round((RENT * percentPerDay * DAYS) / 100));

/** Текст доторх нэг хэсгийг тодруулна; олдохгүй бол текстээ хэвээр нь үлдээнэ */
function Marked({ text, part, className }: { text: string; part: string; className: string }) {
  const at = text.indexOf(part);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className={`rounded px-0.5 ${className}`}>{part}</mark>
      {text.slice(at + part.length)}
    </>
  );
}

function Panel({ step, title, tone, children, foot }: { step: number; title: string; tone: string; children: ReactNode; foot: ReactNode }) {
  return (
    <li className={`flex min-w-0 flex-col rounded-xl border-2 p-4 sm:p-6 ${tone}`}>
      <h3 className="flex items-center gap-3 text-[17px] font-bold leading-snug">
        <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-[14px] text-surface">
          {step}
        </span>
        {title}
      </h3>
      <p className="mt-3 flex-1 font-serif text-[17px] sm:mt-4 sm:text-[18px] leading-relaxed text-ink">{children}</p>
      <div className="mt-4 border-t border-line pt-3 text-[15px] sm:mt-5 sm:pt-4 leading-snug">{foot}</div>
    </li>
  );
}

/** «Өмнө нь → дараа нь»: жишээ тайлангийн эхний заалт (components/geree/landing/sample) — үг нь тэндээс, тоог нь кодоор */
export function ClauseFix() {
  const f = SAMPLE_REPORT.findings[0]!;
  const law = f.law[0]!;
  const rule = law.paragraphs.find((p) => p.num === "232.6")!;
  const loss = (n: string, className = "") => (
    <>
      {DAYS} хоног хоцорвол <span className={`mt-1 block text-[28px] font-bold leading-tight tracking-tight ${className}`}>{n}</span>
    </>
  );
  return (
    <>
      <ol className="mt-6 grid gap-3 sm:gap-4 lg:grid-cols-3">
        <Panel step={1} title="Гэрээнд ингэж бичсэн байсан" tone="border-tertiary/50 bg-surface" foot={loss(late(1), "text-tertiary")}>
          «…
          <Marked text={f.quotes[0]!.text} part="1 хувиар" className="bg-tertiary/20 text-ink" />»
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
          <Marked text={rule.text} part="0,5 хувиас хэтрэхгүй" className="bg-accent-soft text-ink" />
        </Panel>
        <Panel step={3} title="Ингэж засуулахыг санал болгоно" tone="border-ink bg-surface" foot={loss(late(0.5), "text-ink")}>
          <Marked text={f.suggestedText!} part="0,5 хувиар" className="bg-accent text-accent-ink" />
        </Panel>
      </ol>
      <p className="mt-4 max-w-3xl text-[14px] leading-relaxed text-muted">
        Жишээ гэрээ зохиомол. Сарын {tg(RENT)} түрээсээ {DAYS} хоног хоцроосон үеийн алдангийг тооцов.
      </p>
    </>
  );
}
