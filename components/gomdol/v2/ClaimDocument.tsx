import type { ClaimModel } from "@/lib/gomdol/v2/docs";

/**
 * Нэхэмжлэл (эсвэл хөдөлмөрийн маргааны өргөдөл) — A4 хуудас. Бүрдэл, дараалал: Иргэний хэрэг шүүхэд хянан
 * шийдвэрлэх тухай хуулийн 62.1 (шүүх, талууд, шаардлага, үнэ, үндэслэл, нотлох баримт, хавсралт), 61.1 гарын үсэг.
 */
export function ClaimDocument({ m, id }: { m: ClaimModel; id?: string }) {
  return (
    <div className="doc-wrap">
      <article id={id} className="doc-sheet" aria-label={`${m.title}${m.subject ? ` — ${m.subject}` : ""}`}>
        <div className="doc-head">
          <div className="doc-sender">
            <p className="doc-date">
              {m.date}, {m.place}
            </p>
          </div>
          <p className="doc-addressee">{m.court}</p>
        </div>

        <h2 className="doc-title">{m.title}</h2>
        {m.subject && <p className="doc-subject">{m.subject}</p>}

        <div className="doc-body">
          {m.parties.map((p) => (
            <div key={p.role} className="doc-party">
              <p className="font-bold">{p.role}:</p>
              <dl>
                {p.lines.map(([k, v]) => (
                  <div key={k} className="doc-kv">
                    <dt>{k}:</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          {m.sections.map((s) => (
            <section key={s.heading} className="doc-section">
              <h3>{s.heading}:</h3>
              {s.items && (
                <ol>
                  {s.items.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ol>
              )}
              {s.paragraphs?.map((x, i) => (
                <p key={i}>{x}</p>
              ))}
            </section>
          ))}
        </div>

        <div className="doc-sign">
          <span>{m.signature.role}:</span>
          <span className="doc-sign-line" role="img" aria-label="гарын үсэг зурах зай" />
          <span>/{m.signature.name}/</span>
        </div>
        <p className="doc-footnote">AI загвар — хуулийн зөвлөгөө биш</p>
      </article>
    </div>
  );
}
