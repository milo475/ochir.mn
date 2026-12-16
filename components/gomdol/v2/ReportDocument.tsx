import { lawHeading } from "@/lib/geree/mn";
import type { ReportBlock, ReportModel } from "@/lib/gomdol/v2/docs";

function Block({ b }: { b: ReportBlock }) {
  if (b.kind === "p") return <p>{b.text}</p>;
  if (b.kind === "quote") {
    return (
      <div className="doc-item">
        <p className="font-semibold">{b.lead}</p>
        <blockquote className="doc-quote">«{b.quote}»</blockquote>
        {b.note && <p>{b.note}</p>}
      </div>
    );
  }
  if (b.kind === "list") {
    const L = b.ordered ? "ol" : "ul";
    return (
      <L className={b.ordered ? "doc-list" : "doc-list doc-dash"}>
        {b.items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </L>
    );
  }
  return (
    <div className="doc-item">
      <p className="font-semibold">{b.lead}</p>
      {b.claim && <p>{b.claim}</p>}
      <div className="doc-law">
        <p className="doc-label">{lawHeading(b.law)}</p>
        {b.law.paragraphs.map((p) => (
          <p key={p.num || p.text.slice(0, 20)}>
            {p.num ? <span className="font-semibold">{p.num}. </span> : null}
            {p.text}
          </p>
        ))}
        <a href={b.law.sourceUrl} target="_blank" rel="noopener noreferrer" className="doc-link no-print">
          legalinfo.mn-д харах
        </a>
      </div>
    </div>
  );
}

/** Тайлан — «ГЭРЭЭ ШАЛГАСАН ТАЙЛАН»-тай ижил хуудас: толгой, 6 бүлэг (НЭГ … ЗУРГАА) */
export function ReportDocument({ m, id }: { m: ReportModel; id?: string }) {
  return (
    <div className="doc-wrap">
      <article id={id} className="doc-sheet doc-report" aria-label={`${m.title} — ${m.subtitle}`}>
        <div className="doc-head">
          <div className="doc-sender">
            <p className="font-bold">Ochir · Хувь хүнд</p>
            <p>AI шинжилгээ · ochirservice.com</p>
            <p className="doc-date">{m.date}</p>
          </div>
          <p className="doc-addressee doc-aside">{m.subtitle}</p>
        </div>
        <h2 className="doc-title">{m.title}</h2>
        <div>
          {m.chapters.map((c) => (
            <section key={c.heading} className="doc-chapter">
              <h3>{c.heading}</h3>
              {c.blocks.map((b, i) => (
                <Block key={i} b={b} />
              ))}
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
