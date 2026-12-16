import { dateMn } from "@/lib/geree/date";
import { chapterWord, lawHeading } from "@/lib/geree/mn";
import type { Severity, TranscriptPage, VerifiedLawRef, VerifiedReport } from "@/lib/geree/types";
import { CopyButton } from "./CopyButton";

export const DISCLAIMER =
  "Энэ бол AI-ийн шинжилгээ, хуулийн зөвлөгөө биш. Алдаа байж болно — чухал шийдвэр гаргахдаа гэрээ, хуулийн текстээ өөрөө нягтална уу.";

const SEVERITY: Record<Severity, { label: string; risk: string; mark: string }> = {
  high: { label: "өндөр", risk: "Өндөр", mark: "bg-tertiary" },
  medium: { label: "дунд", risk: "Дунд", mark: "bg-accent" },
  low: { label: "бага", risk: "Бага", mark: "bg-muted" },
};

/** Шалгаж чадахгүй зүйлс — тайлан бүрт */
const ALWAYS_NOT_CHECKED = [
  "Нөгөө талын найдвартай байдал, өмнөх түүх",
  "Бичиг баримт (гэрчилгээ, тамга, гарын үсэг) жинхэнэ эсэх",
  "Гэрээнээс гадуур амаар тохирсон зүйлс",
];

const basisText = (b: "law" | "advice") => (b === "law" ? "хуульд заасан" : "зөвлөмж");

function Mark({ s }: { s: Severity }) {
  return <span className={`mr-1.5 inline-block h-[0.6em] w-[0.6em] align-baseline ${SEVERITY[s].mark}`} aria-hidden="true" />;
}

/** Хуулийн албан ёсны текст — САНГААС (legalinfo.mn), AI-ийн үг биш */
function LawBlock({ law }: { law: VerifiedLawRef }) {
  return (
    <div className="doc-law">
      <p className="font-bold">{lawHeading(law)}</p>
      {law.paragraphs.map((p, i) => (
        <p key={i}>
          {p.num && <b>{p.num}. </b>}
          {p.text}
        </p>
      ))}
      <a href={law.sourceUrl} target="_blank" rel="noopener noreferrer" className="doc-link no-print">
        legalinfo.mn дээр харах
      </a>
    </div>
  );
}

function Suggested({ text }: { text: string }) {
  return (
    <div className="doc-suggest">
      <p className="doc-label">Санал болгох найруулга:</p>
      <p className="doc-clause">{text}</p>
      <CopyButton text={text} className="no-print mt-2 font-sans" />
    </div>
  );
}

/**
 * Гэрээ шалгасан тайлан — баримт бичгийн хэлбэрээр (A4 хуудас): толгойд бэлтгэсэн, огноо, гэрээний төрөл;
 * голлосон нэр; бүлгүүд «НЭГ. …», заалтууд «2.1.» гэж дугаарлагдана (гэрээ, журам бичдэг шиг).
 */
export function ReportView({
  report,
  transcript,
  typeLabel,
  date,
  pages,
}: {
  report: VerifiedReport;
  transcript: TranscriptPage[] | null;
  typeLabel: string;
  date?: string;
  pages?: number;
}) {
  const sev = SEVERITY[report.riskLevel];
  const notChecked = [...report.notChecked, ...ALWAYS_NOT_CHECKED];
  // Бүлгүүд: 1 товч дүгнэлт, дараа нь байгаа хэсгүүд дараалан (хоосон хэсэг дугаар эзлэхгүй)
  let chapter = 0;
  const next = () => chapterWord(++chapter);
  const findCh = 2;
  const missCh = report.findings.length > 0 ? 3 : 2;

  return (
    <div className="space-y-6">
      <div className="doc-wrap">
        <article className="doc-sheet doc-report" aria-labelledby="rep-title">
          <div className="doc-head">
            <div>
              <p className="font-bold">Ochir · Гэрээ шалгах</p>
              <p>AI шинжилгээ · ochirservice.com</p>
              {date && <p className="doc-date">{dateMn(date)}</p>}
            </div>
            <div className="doc-aside">
              <p>Гэрээний төрөл: {typeLabel}</p>
              {pages ? <p>Хуудасны тоо: {pages}</p> : null}
            </div>
          </div>

          <h2 id="rep-title" className="doc-title">
            ГЭРЭЭ ШАЛГАСАН ТАЙЛАН
          </h2>

          <section className="doc-chapter" aria-labelledby="sum-h">
            <h3 id="sum-h">{next()}. ТОВЧ ДҮГНЭЛТ</h3>
            <p>
              Эрсдэлийн түвшин: <Mark s={report.riskLevel} />
              <b>{report.findings.length ? sev.risk : "Ноцтой эрсдэл олдсонгүй"}</b>
            </p>
            {report.top.length > 0 && (
              <>
                <p>Хамгийн чухал нь:</p>
                <ol className="doc-list">
                  {report.top.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ol>
              </>
            )}
            <p>
              Нийт {report.findings.length} эрсдэлтэй заалт, {report.missing.length} дутуу зүйл, {report.questions.length} асуулт.
            </p>
          </section>

          {report.findings.length > 0 && (
            <section className="doc-chapter" aria-labelledby="find-h">
              <h3 id="find-h">{next()}. ЭРСДЭЛТЭЙ ЗААЛТУУД</h3>
              {report.findings.map((f, i) => (
                <div key={f.id} className="doc-item">
                  <h4>
                    {findCh}.{i + 1}. {f.title}
                  </h4>
                  <p className="doc-meta">
                    <Mark s={f.severity} />
                    Эрсдэл: {SEVERITY[f.severity].label} · Үндэслэл: {basisText(f.basis)}
                  </p>
                  <p className="doc-label">Гэрээнд:</p>
                  {f.quotes.map((q, j) => (
                    <blockquote key={j} className="doc-quote">
                      «{q.text}» <span className="doc-page">({q.page}-р хуудас)</span>
                    </blockquote>
                  ))}
                  <p className="doc-label">Яагаад анхаарах вэ:</p>
                  <p>{f.explanation}</p>
                  {f.law.length > 0 && (
                    <>
                      <p className="doc-label">Хууль:</p>
                      {f.law.map((l, j) => (
                        <LawBlock key={j} law={l} />
                      ))}
                    </>
                  )}
                  <p className="doc-label">Засах санал:</p>
                  <p>{f.recommendation}</p>
                  {f.suggestedText && <Suggested text={f.suggestedText} />}
                </div>
              ))}
            </section>
          )}

          {report.missing.length > 0 && (
            <section className="doc-chapter" aria-labelledby="miss-h">
              <h3 id="miss-h">{next()}. ГЭРЭЭНД ДУТУУ ЗҮЙЛС</h3>
              {report.missing.map((m, i) => (
                <div key={m.id} className="doc-item">
                  <h4>
                    {missCh}.{i + 1}. {m.title}
                  </h4>
                  <p className="doc-meta">Үндэслэл: {basisText(m.basis)}</p>
                  <p>{m.why}</p>
                  {m.law.map((l, j) => (
                    <LawBlock key={j} law={l} />
                  ))}
                  {m.suggestedText && <Suggested text={m.suggestedText} />}
                </div>
              ))}
            </section>
          )}

          {report.questions.length > 0 && (
            <section className="doc-chapter" aria-labelledby="q-h">
              <h3 id="q-h">{next()}. ГАРЫН ҮСЭГ ЗУРАХААС ӨМНӨ АСУУХ АСУУЛТУУД</h3>
              <ol className="doc-list">
                {report.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ol>
            </section>
          )}

          <section className="doc-chapter" aria-labelledby="nc-h">
            <h3 id="nc-h">{next()}. ЮУГ ШАЛГААГҮЙ</h3>
            <ul className="doc-list doc-dash">
              {notChecked.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </section>

          <p className="doc-note">Анхааруулга: {DISCLAIMER}</p>
        </article>
      </div>

      {transcript && transcript.length > 0 && (
        <details className="card no-print group p-5 sm:p-6">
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
    </div>
  );
}
