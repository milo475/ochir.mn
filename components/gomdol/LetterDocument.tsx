import type { LetterModel } from "@/lib/gomdol/letter";

/**
 * Гомдлын албан бичиг — A4 цаасан хуудас шиг. Бүрдлийн байрлал (Төрийн албан хэрэг хөтлөх үндсэн заавар,
 * Өргөдөл, гомдлыг шийдвэрлэх тухай хууль 10.1): гаргагч, хаяг, огноо — зүүн дээд; хүлээн авагч — баруун дээд;
 * баримтын нэр — голлож; тэргүү — бичвэрийн өмнө зүүн талд; хавсралтын тэмдэглэл — бичвэрийн дараа;
 * гарын үсэг (гаргасан, гарын үсэг, тайлал) — хамгийн доор. Захын зай, үсгийн хэмжээ globals.css «.doc-*».
 */
export function LetterDocument({ m, id, className = "" }: { m: LetterModel; id?: string; className?: string }) {
  return (
    <div className={`doc-wrap ${className}`}>
      <article id={id} className="doc-sheet" aria-label={`${m.title}${m.subject ? ` — ${m.subject}` : ""}`}>
        <div className="doc-head">
          <div className="doc-sender">
            <p>{m.sender.role}:</p>
            <p className="font-bold">{m.sender.name}</p>
            <p>Хаяг: {m.sender.address}</p>
            <p>Утас: {m.sender.phone}</p>
            {m.sender.email && <p>И-мэйл: {m.sender.email}</p>}
            <p className="doc-date">{m.date}</p>
          </div>
          <p className="doc-addressee">{m.addressee}</p>
        </div>

        <h2 className="doc-title">{m.title}</h2>
        {m.subject && <p className="doc-subject">{m.subject}</p>}

        <div className="doc-body">
          {m.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {m.demandsIntro && <p>{m.demandsIntro}</p>}
          {m.demands.length > 0 && (
            <ol>
              {m.demands.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ol>
          )}
          {m.closing.map((c, i) => (
            <p key={`c${i}`}>{c}</p>
          ))}
        </div>

        {m.attachments.length > 0 && (
          <div className="doc-attach">
            <p>Хавсралт:</p>
            <ol>
              {m.attachments.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ol>
          </div>
        )}

        <div className="doc-sign">
          <span>{m.signature.role}:</span>
          <span className="doc-sign-line" role="img" aria-label="гарын үсэг зурах зай" />
          <span>/{m.signature.name}/</span>
        </div>
      </article>
    </div>
  );
}
