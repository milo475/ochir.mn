import type { Severity, TranscriptPage, VerifiedLawRef, VerifiedReport } from "@/lib/geree/types";
import { articleLabel } from "@/lib/geree/mn";
import { CopyButton } from "./CopyButton";

export const DISCLAIMER =
  "Энэ бол AI-ийн шинжилгээ, хуулийн зөвлөгөө биш. Алдаа байж болно — чухал шийдвэр гаргахдаа гэрээ, хуулийн текстээ өөрөө нягтална уу.";

const SEVERITY: Record<Severity, { label: string; risk: string; dot: string; bar: string }> = {
  high: { label: "Өндөр", risk: "Өндөр эрсдэл", dot: "bg-tertiary", bar: "bg-tertiary" },
  medium: { label: "Дунд", risk: "Дунд эрсдэл", dot: "bg-accent", bar: "bg-accent" },
  low: { label: "Бага", risk: "Бага эрсдэл", dot: "bg-muted", bar: "bg-muted" },
};

/** Шалгаж чадахгүй зүйлс — тайлан бүрт */
const ALWAYS_NOT_CHECKED = [
  "Нөгөө талын найдвартай байдал, өмнөх түүх",
  "Бичиг баримт (гэрчилгээ, тамга, гарын үсэг) жинхэнэ эсэх",
  "Гэрээнээс гадуур амаар тохирсон зүйлс",
];

function SeverityTag({ s }: { s: Severity }) {
  return (
    <span className="tag border-line bg-surface text-ink">
      <span className={`h-2 w-2 rounded-full ${SEVERITY[s].dot}`} aria-hidden="true" />
      {SEVERITY[s].label}
    </span>
  );
}

function BasisTag({ basis }: { basis: "law" | "advice" }) {
  return basis === "law" ? (
    <span className="tag border-ink bg-ink text-surface">Хуульд заасан</span>
  ) : (
    <span className="tag border-line bg-bg text-ink">Зөвлөмж</span>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-[13px] font-semibold text-muted">{children}</p>;
}

/** Хуулийн албан ёсны текст — САНГААС (legalinfo.mn), AI-ийн үг биш */
function LawBlock({ law }: { law: VerifiedLawRef }) {
  return (
    <div className="rounded-lg border border-line bg-bg p-3.5">
      <p className="text-[14px] font-semibold text-ink">
        {law.lawTitle}, {articleLabel(law.articleNumber)}. {law.articleTitle}
      </p>
      <div className="mt-2 space-y-1.5 font-serif text-[15px] leading-relaxed text-ink">
        {law.paragraphs.map((p, i) => (
          <p key={i}>
            {p.num && <b className="font-sans text-[13px]">{p.num}. </b>}
            {p.text}
          </p>
        ))}
      </div>
      <a href={law.sourceUrl} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-block text-[13px]">
        legalinfo.mn дээр харах
      </a>
    </div>
  );
}

function Suggested({ text }: { text: string }) {
  return (
    <div>
      <Label>Санал болгох найруулга</Label>
      <div className="mt-1.5 rounded-lg border border-dashed border-ink/40 bg-surface p-3.5">
        <p className="font-serif text-[15px] leading-relaxed text-ink">{text}</p>
        <CopyButton text={text} className="mt-3" />
      </div>
    </div>
  );
}

export function ReportView({ report, transcript, typeLabel }: { report: VerifiedReport; transcript: TranscriptPage[] | null; typeLabel: string }) {
  const sev = SEVERITY[report.riskLevel];
  const notChecked = [...report.notChecked, ...ALWAYS_NOT_CHECKED];
  return (
    <article className="space-y-10">
      <section aria-labelledby="sum-h" className="card overflow-hidden">
        <div className={`h-1.5 ${sev.bar}`} aria-hidden="true" />
        <div className="p-5 sm:p-6">
          <p className="text-[13px] font-semibold text-muted">{typeLabel} · товч дүгнэлт</p>
          <h2 id="sum-h" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {report.findings.length ? sev.risk : "Ноцтой эрсдэл олдсонгүй"}
          </h2>
          {report.top.length > 0 && (
            <ol className="mt-4 space-y-2">
              {report.top.map((t, i) => (
                <li key={i} className="flex gap-3 text-[15px] leading-snug text-ink">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-bg text-[12px] font-bold">{i + 1}</span>
                  <span className="pt-0.5">{t}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-4 text-[13px] text-muted">
            {report.findings.length} эрсдэлтэй заалт · {report.missing.length} дутуу зүйл · {report.questions.length} асуулт
          </p>
        </div>
      </section>

      {report.findings.length > 0 && (
        <section aria-labelledby="find-h">
          <h2 id="find-h" className="text-xl font-bold">
            Эрсдэлтэй заалтууд
          </h2>
          <div className="mt-4 space-y-4">
            {report.findings.map((f) => (
              <div key={f.id} className="card space-y-4 p-5 sm:p-6">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <SeverityTag s={f.severity} />
                    <BasisTag basis={f.basis} />
                  </div>
                  <h3 className="mt-2 text-lg font-bold leading-snug">{f.title}</h3>
                </div>
                <div>
                  <Label>Гэрээнд</Label>
                  <div className="mt-1.5 space-y-2">
                    {f.quotes.map((q, i) => (
                      <blockquote key={i} className="border-l-[3px] border-accent bg-bg py-2.5 pl-3.5 pr-3">
                        <p className="font-serif text-[15px] leading-relaxed text-ink">«{q.text}»</p>
                        <p className="mt-1 text-[12px] font-semibold text-muted">х.{q.page}</p>
                      </blockquote>
                    ))}
                  </div>
                </div>
                <div>
                  <Label>Яагаад анхаарах вэ</Label>
                  <p className="mt-1 text-[15px] leading-relaxed text-text">{f.explanation}</p>
                </div>
                {f.law.length > 0 && (
                  <div>
                    <Label>Хууль</Label>
                    <div className="mt-1.5 space-y-2">
                      {f.law.map((l, i) => (
                        <LawBlock key={i} law={l} />
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <Label>Засах санал</Label>
                  <p className="mt-1 text-[15px] leading-relaxed text-text">{f.recommendation}</p>
                </div>
                {f.suggestedText && <Suggested text={f.suggestedText} />}
              </div>
            ))}
          </div>
        </section>
      )}

      {report.missing.length > 0 && (
        <section aria-labelledby="miss-h">
          <h2 id="miss-h" className="text-xl font-bold">
            Гэрээнд дутуу зүйлс
          </h2>
          <div className="mt-4 space-y-4">
            {report.missing.map((m) => (
              <div key={m.id} className="card space-y-3 p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <BasisTag basis={m.basis} />
                </div>
                <h3 className="text-lg font-bold leading-snug">{m.title}</h3>
                <p className="text-[15px] leading-relaxed text-text">{m.why}</p>
                {m.law.map((l, i) => (
                  <LawBlock key={i} law={l} />
                ))}
                {m.suggestedText && <Suggested text={m.suggestedText} />}
              </div>
            ))}
          </div>
        </section>
      )}

      {report.questions.length > 0 && (
        <section aria-labelledby="q-h">
          <h2 id="q-h" className="text-xl font-bold">
            Гарын үсэг зурахаас өмнө асуух асуултууд
          </h2>
          <ul className="card mt-4 divide-y divide-line">
            {report.questions.map((q, i) => (
              <li key={i} className="flex gap-3 p-4 text-[15px] leading-snug text-ink">
                <span className="font-bold text-muted" aria-hidden="true">
                  ?
                </span>
                {q}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="nc-h">
        <h2 id="nc-h" className="text-xl font-bold">
          Юуг шалгаагүй
        </h2>
        <ul className="mt-3 space-y-1.5 text-[15px] leading-snug text-text">
          {notChecked.map((n, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-muted" aria-hidden="true">
                —
              </span>
              {n}
            </li>
          ))}
        </ul>
      </section>

      {transcript && transcript.length > 0 && (
        <details className="card group p-5 sm:p-6">
          <summary className="cursor-pointer list-none text-lg font-bold text-ink">
            Бидний уншсан текст <span className="text-[13px] font-normal text-muted">({transcript.length} хуудас) — зурагтайгаа тулгаж шалгаарай</span>
          </summary>
          <div className="mt-4 space-y-5">
            {transcript.map((p) => (
              <div key={p.page}>
                <p className="text-[13px] font-semibold text-muted">х.{p.page}</p>
                <pre className="mt-1 whitespace-pre-wrap break-words font-serif text-[14px] leading-relaxed text-ink">{p.text}</pre>
              </div>
            ))}
          </div>
        </details>
      )}

      <p className="rounded-lg border border-line bg-surface p-4 text-[14px] leading-relaxed text-ink">{DISCLAIMER}</p>
    </article>
  );
}
