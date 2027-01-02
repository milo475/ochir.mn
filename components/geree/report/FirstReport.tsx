import { dateMn } from "@/lib/geree/date";
import { chapterWord } from "@/lib/geree/mn";
import type { Severity, TranscriptPage, VerifiedReport } from "@/lib/geree/types";
import { ALWAYS_NOT_CHECKED, LawBlock, Suggested, Transcript } from "./parts";

const DISCLAIMER =
  "Энэ бол AI-ийн шинжилгээ, хуулийн зөвлөгөө биш. Алдаа байж болно — чухал шийдвэр гаргахдаа гэрээ, хуулийн текстээ өөрөө нягтална уу.";

const SEVERITY: Record<Severity, { label: string; risk: string; mark: string }> = {
  high: { label: "өндөр", risk: "Өндөр", mark: "bg-tertiary" },
  medium: { label: "дунд", risk: "Дунд", mark: "bg-accent" },
  low: { label: "бага", risk: "Бага", mark: "bg-muted" },
};

const basisText = (b: "law" | "advice") => (b === "law" ? "хуульд заасан" : "зөвлөмж");

function Mark({ s }: { s: Severity }) {
  return <span className={`mr-1.5 inline-block h-[0.6em] w-[0.6em] align-baseline ${SEVERITY[s].mark}`} aria-hidden="true" />;
}

/** 2026 оны эцэс хүртэл AI-аар гаргасан тайлан (version 1). Шинээр үүсэхгүй, хуучин линкээр хэвээр нээгдэнэ */
export function FirstReport({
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
              <p className="font-bold">Vexo · Гэрээ шалгах</p>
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

      <Transcript pages={transcript} />
    </div>
  );
}
