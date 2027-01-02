"use client";

import { useMemo, type ReactNode } from "react";
import { PdfButtons } from "../PdfButtons";
import { PRINT_A4_CSS, PrintStyle } from "../PrintStyle";
import { CopyButton } from "../geree/CopyButton";
import { PrintButton } from "../geree/PrintButton";
import { Law } from "../laws/Law";
import { contractText, hasBlanks, type ContractModel } from "@/lib/bichuuleh/compose";
import type { Answers, ContractDef, Details, FreeDoc, Person } from "@/lib/bichuuleh/types";
import { dateMn } from "@/lib/geree/date";
import type { VerifiedLawRef } from "@/lib/geree/types";
import { contractPdf } from "@/lib/pdf/document";
import { ContractDocument } from "./ContractDocument";
import { EXTRA_MAX } from "./details";

/** Бэлэн бичгийн хуудсын нийтлэг хэсгүүд: гэрээ бичүүлэх, гомдлын багц хоёулаа */
export const NOTICE = "no-print rounded-lg border border-accent/50 bg-accent-soft p-4 text-[15px] leading-relaxed text-ink";

export interface LawRow {
  law: VerifiedLawRef;
  cite?: string;
  /** Аль заалт түүнд тулгуурласан */
  at: string[];
}
export function Laws({ rows }: { rows: LawRow[] }) {
  if (!rows.length) return null;
  return (
    <details className="card no-print p-5 sm:p-6">
      <summary className="cursor-pointer text-lg font-bold">Хуулийн үндэслэл ({rows.length})</summary>
      <p className="mt-2 text-[14px] leading-relaxed text-muted">Заалт бүр дараах хуульд тулгуурласан. Дарж legalinfo.mn дээрх албан бичвэрийг нь уншаарай. Энэ жагсаалт хэвлэгдэхгүй.</p>
      <ul className="mt-3 space-y-3 text-[15px] leading-relaxed">
        {rows.map(({ law, cite, at }) => (
          <li key={cite ?? `${law.articleId}:${law.paragraphs[0]?.num ?? ""}`}>
            {law.articleTitle}
            {!!at.length && <span className="text-muted"> ({at.join(", ")})</span>}
            <Law law={law} cite={cite} />
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Бэлэн заалт бүрийн тулгуурласан хууль. Бичвэр нь бичиг гарсан өдрийнхөөрөө (`result.laws`) */
export function Basis({ m, laws }: { m: ContractModel; laws: Record<string, VerifiedLawRef> }) {
  const at = new Map<string, string[]>();
  for (const c of m.sections.flatMap((s) => s.clauses)) for (const ref of c.law) at.set(ref, [...(at.get(ref) ?? []), ...(c.no ? [c.no] : [])]);
  return <Laws rows={[...at].flatMap(([cite, no]) => (laws[cite] ? [{ law: laws[cite], cite, at: no }] : []))} />;
}

export function List({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="card no-print p-5 sm:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {note && <p className="mt-1 text-[14px] leading-relaxed text-muted">{note}</p>}
      <ul className="mt-3 space-y-3 text-[15px] leading-relaxed">{children}</ul>
    </section>
  );
}

/** Бичгийн энгийн тайлбар */
export function Explained({ title, items }: { title: string; items: readonly string[] }) {
  if (!items.length) return null;
  return (
    <List title={title}>
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </List>
  );
}

/** Хүнд анхааруулах зүйл, хуулийн албан бичвэртэйгээ */
export function Cautions({ title = "Танд анхааруулах зүйл", items }: { title?: string; items: readonly { text: string; law?: VerifiedLawRef | null; cite?: string }[] }) {
  if (!items.length) return null;
  return (
    <List title={title}>
      {items.map((c) => (
        <li key={c.text}>
          <p>{c.text}</p>
          {c.law && <Law law={c.law} cite={c.cite} />}
        </li>
      ))}
    </List>
  );
}

/** Хийх зүйлсийн тэмдэглэх жагсаалт */
export function Todo({ title, items }: { title: string; items: readonly string[] }) {
  if (!items.length) return null;
  return (
    <List title={title}>
      {items.map((x) => (
        <li key={x} className="flex gap-3">
          <span aria-hidden className="mt-1 h-4 w-4 shrink-0 rounded border border-ink" />
          <span>{x}</span>
        </li>
      ))}
    </List>
  );
}

/** Бичиг өөрөө: харах, PDF, Word татах, хэвлэх, хуулах. Файл нь зөвхөн төхөөрөмж дээр үүснэ */
export function PaperView({ m, date }: { m: ContractModel; date: string }) {
  const doc = useMemo(() => contractPdf(m, dateMn(date)), [m, date]);
  return (
    <>
      <PrintStyle css={PRINT_A4_CSS} />
      {hasBlanks(m) && <p className="no-print mb-3 text-[14px] leading-relaxed text-muted">Зураастай хэсгийг дээрх маягтаар, эсвэл хэвлэсний дараа гараар бөглөөрэй.</p>}
      <ContractDocument m={m} />
      <PdfButtons doc={doc} />
      <div className="no-print mt-2 flex flex-wrap items-center gap-2">
        <PrintButton />
        <CopyButton text={contractText(m)} label="Текстийг хуулах" className="!min-h-[44px]" />
      </div>
    </>
  );
}

/** Нэр, регистр, хаяг, утас, данс — зөвхөн энэ төхөөрөмжид */
export function DetailsForm({ def, answers, doc, paper, details, onChange }: { def: ContractDef; answers: Answers; doc?: FreeDoc; paper: boolean; details: Details; onChange: (d: Details) => void }) {
  const own = def.side(answers);
  const { form = "contract", roles } = doc ?? def;
  const party = (k: "a" | "b") => {
    // Захидалд нөгөө талын регистр, итгэмжлэлд утас нь ордоггүй
    const other = k !== own ? form : "contract";
    const set = (f: keyof Person, v: string) => onChange({ ...details, [k]: { ...details[k], [f]: v } });
    return (
      <fieldset key={k} className="space-y-3">
        <legend className="text-[15px] font-bold text-ink">
          {roles[k]} {k === own ? "(та)" : "(нөгөө тал)"}
        </legend>
        <Field label="Овог, нэр" value={details[k].name} onChange={(v) => set("name", v)} placeholder="Овог, эцэг (эх)-ийн нэр, нэр" />
        {other !== "letter" && <Field label="Регистрийн дугаар" value={details[k].rd} onChange={(v) => set("rd", v)} max={20} />}
        <Field label="Хаяг" value={details[k].address} onChange={(v) => set("address", v)} />
        {other !== "deed" && <Field label={other === "letter" ? "Утас (мэдэж байвал)" : "Утас"} value={details[k].phone} onChange={(v) => set("phone", v)} max={40} />}
      </fieldset>
    );
  };
  const both: ("a" | "b")[] = own === "a" ? ["a", "b"] : ["b", "a"];
  return (
    <section className="card no-print space-y-5 p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-bold">Нэр, хаягаа бөглөх</h2>
        <p className="mt-1 text-[14px] leading-relaxed text-muted">
          Бичмэгц доорх {paper ? "бичигт" : "гэрээнд"} орно. Энэ мэдээлэл зөвхөн энэ төхөөрөмж дээр хадгалагдана, бидэн рүү явахгүй. Хоосон үлдээвэл хэвлээд гараар бөглөж болно.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">{both.filter((k) => roles[k]).map(party)}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        {def.privateFields(answers).map((f) => (
          <Field key={f.key} label={f.label} placeholder={f.placeholder} max={f.multiline ? EXTRA_MAX : 100} multiline={f.multiline} value={details.extra[f.key] ?? ""} onChange={(v) => onChange({ ...details, extra: { ...details.extra, [f.key]: v } })} />
        ))}
        <Field label={paper ? "Бичиг үйлдсэн газар" : "Гэрээ хийх газар"} value={details.place} max={100} onChange={(v) => onChange({ ...details, place: v })} />
        <Field label={paper ? "Огноо" : "Гэрээний огноо"} type="date" value={details.date} onChange={(v) => onChange({ ...details, date: v })} />
      </div>
    </section>
  );
}

export function Field({ label, value, onChange, placeholder, max = 200, type = "text", multiline }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; max?: number; type?: "text" | "date"; multiline?: boolean }) {
  return (
    <label className={multiline ? "block sm:col-span-2" : "block"}>
      <span className="text-[14px] font-semibold">{label}</span>
      {multiline ? (
        <textarea className="field mt-1 min-h-[110px]" autoComplete="off" rows={4} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="field mt-1" type={type} autoComplete="off" value={value} maxLength={type === "text" ? max : undefined} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}
