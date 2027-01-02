import { headingOf, type ClauseModel, type ContractModel } from "@/lib/bichuuleh/compose";

function Sign({ role, name }: { role: string; name: string }) {
  return (
    <div className="doc-sign">
      <span>{role}:</span>
      <span className="doc-sign-line" role="img" aria-label="гарын үсэг зурах зай" />
      <span>/{name}/</span>
    </div>
  );
}

const Clause = ({ c }: { c: ClauseModel }) =>
  c.no ? (
  <p className="doc-numbered">
    <span>{c.no}.</span>
    <span>{c.text}</span>
  </p>
) : (
  <p>{c.text}</p>
);

/** Гарын үсэгтэй нэг хуудсанд хамт байх сүүлийн заалтын тоо (PDF-д ижил) */
export const CLOSING = 2;

/** Гэрээ, хавсралтууд — A4 хуудас. Дараалал нь lib/pdf/document.ts → contractPdf-тэй ижил */
export function ContractDocument({ m }: { m: ContractModel }) {
  const last = m.sections[m.sections.length - 1]!;
  return (
    <div className="doc-wrap doc-contract">
      <article className="doc-sheet" aria-label={m.title}>
        {m.head && (
          <div className="doc-letterhead">
            {m.head.to && <p className="doc-to">{m.head.to}</p>}
            <dl>
              {m.head.parties.map(([k, v], i) => (
                <div key={i} className="doc-kv">
                  <dt>{k}:</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <h2 className="doc-title">{m.title}</h2>
        <p className="doc-split">
          <span>{m.place}</span>
          <span>{m.date}</span>
        </p>
        <div className="doc-body">
          {m.preamble && <p>{m.preamble}</p>}
          {m.sections.map((s, i) => (
            <section key={i} className="doc-section">
              {s.heading && <h3>{headingOf(s)}</h3>}
              {(s === last ? s.clauses.slice(0, -CLOSING) : s.clauses).map((c) => (
                <Clause key={c.key} c={c} />
              ))}
            </section>
          ))}
          <div className="doc-closing">
            {last.clauses.slice(-CLOSING).map((c) => (
              <Clause key={c.key} c={c} />
            ))}
            {m.signatures.map((s) => (
              <div key={s.role} className="doc-signer">
                <p className="font-bold">{s.role.toUpperCase()}:</p>
                <dl>
                  {s.lines.map(([k, v]) => (
                    <div key={k} className="doc-kv">
                      <dt>{k}:</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <Sign role={s.role} name={s.name} />
              </div>
            ))}
          </div>
        </div>
      </article>
      {m.attachments.map((a) => (
        <article key={a.no} className="doc-sheet doc-attachment" aria-label={`Хавсралт ${a.no}. ${a.title}`}>
          <p className="italic">Хавсралт {a.no}</p>
          <div className="doc-body">
            <section className="doc-section">
              <h3>{a.title.toUpperCase()}</h3>
              {a.paragraphs.map((x, i) => (
                <p key={i} className="doc-plain">
                  {x}
                </p>
              ))}
              {a.items.map((x, i) => (
                <p key={i} className="doc-numbered">
                  <span>{i + 1}.</span>
                  <span>{x}</span>
                </p>
              ))}
            </section>
            {a.signatures.map((s) => (
              <Sign key={s.role} {...s} />
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
