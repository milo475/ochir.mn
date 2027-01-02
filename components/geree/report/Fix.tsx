"use client";

import { useState } from "react";
import { Chip } from "@/components/wizard/Question";
import type { Fix } from "@/lib/geree/check/fix";
import { CHECK_KINDS, kindLabel, type CheckKey } from "@/lib/geree/check/kinds";
import type { CheckReport, Found, Lack, ReadField } from "@/lib/geree/check/types";

/** Засварыг серверт хадгалж, тайланг шинэчилнэ. Болоогүй бол хүнд хэлэх үг буцаана */
export type OnFix = (f: Fix) => Promise<string | null>;

/** Гэрээнд бичигдээгүй гэсэн хариу */
const NOT_SAID = { v: "", label: "Бичигдээгүй" };
const UNIT = { percent: "хувь", money: "төгрөг" } as const;

function useRun(onFix: OnFix) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (f: Fix) => {
    setBusy(true);
    setError(await onFix(f));
    setBusy(false);
  };
  return { busy, run, error: error && <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 px-3 py-2 text-[14px] text-ink" role="alert">{error}</p> };
}

function Fields({ fields, value, unsure, onChange }: { fields: readonly ReadField[]; value: Readonly<Record<string, string>>; unsure?: ReadonlySet<string>; onChange: (id: string, v: string) => void }) {
  return fields.map((f) => {
    const v = value[f.id] ?? "";
    return (
      <fieldset key={f.id} className="space-y-2">
        <legend className="text-[15px] font-semibold text-ink">
          {f.label}
          {unsure?.has(f.id) && <span className="ml-2 rounded bg-accent-soft px-1.5 py-0.5 text-[13px] font-normal">эргэлзээтэй</span>}
        </legend>
        {f.options.length ? (
          <div className="flex flex-wrap gap-2">
            {[...f.options, NOT_SAID].map((o) => (
              <Chip key={o.v} on={v === o.v} onClick={() => onChange(f.id, o.v)}>
                {o.label}
              </Chip>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <input className="field max-w-[220px]" inputMode={f.kind === "percent" ? "decimal" : "numeric"} autoComplete="off" maxLength={20} value={v} aria-label={f.label} placeholder="Бичигдээгүй" onChange={(e) => onChange(f.id, e.target.value)} />
            <span className="text-[15px]">{f.kind === "percent" || f.kind === "money" ? UNIT[f.kind] : f.unit}</span>
          </div>
        )}
      </fieldset>
    );
  });
}

/** Нэг заалтын уншилтыг засах, батлах, хасах */
export function FixClause({ c, label, fields, onFix }: { c: Found; label: string; fields: readonly ReadField[]; onFix: OnFix }) {
  const [value, setValue] = useState(() => Object.fromEntries(fields.map((f) => [f.id, c.values[f.id]?.v ?? ""])));
  const { busy, run, error } = useRun(onFix);
  const unsure = new Set(fields.filter((f) => c.values[f.id]?.sure === false).map((f) => f.id));
  return (
    <div className="space-y-4">
      {!c.sure && <p className="text-[15px] leading-relaxed">Энэ заалт «{label}» сэдэвт хамаатай юу? Хамаатай бол доорхыг шалгаад хадгалаарай.</p>}
      <Fields fields={fields} value={value} unsure={unsure} onChange={(id, v) => setValue((x) => ({ ...x, [id]: v }))} />
      <div className="flex flex-wrap gap-2">
        {(fields.length > 0 || !c.sure) && (
          <button type="button" className="btn-dark min-h-[44px] px-4 text-[15px]" disabled={busy} onClick={() => void run({ act: "clause", id: c.id, values: value })}>
            {busy ? "Хадгалж байна…" : c.sure && !unsure.size ? "Хадгалах" : "Зөв, хадгалах"}
          </button>
        )}
        <button type="button" className="btn-ghost min-h-[44px] px-4 text-[15px]" disabled={busy} onClick={() => void run({ act: "aside", id: c.id, on: true })}>
          {c.quote ? "Энэ заалт үүнд хамаагүй" : "Хасах"}
        </button>
      </div>
      {error}
    </div>
  );
}

/** «Гэрээнээс олдсонгүй» гэснийг засах: юу бичсэнийг нь оруулбал дүрэм түүгээр ажиллана */
export function FixLack({ l, onFix }: { l: Lack; onFix: OnFix }) {
  const [value, setValue] = useState<Record<string, string>>({});
  const { busy, run, error } = useRun(onFix);
  const said = Object.values(value).some(Boolean);
  return (
    <div className="space-y-4">
      {l.fields.length > 0 && (
        <>
          <p className="text-[15px] leading-relaxed">Гэрээндээ юу гэж бичсэнийг оруулаарай. Түүгээр нь шалгана.</p>
          <Fields fields={l.fields} value={value} onChange={(id, v) => setValue((x) => ({ ...x, [id]: v }))} />
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {l.fields.length > 0 && (
          <button type="button" className="btn-dark min-h-[44px] px-4 text-[15px]" disabled={busy || !said} onClick={() => void run({ act: "add", topic: l.topic, values: value })}>
            {busy ? "Хадгалж байна…" : "Оруулах"}
          </button>
        )}
        <button type="button" className="btn-ghost min-h-[44px] px-4 text-[15px]" disabled={busy} onClick={() => void run({ act: "here", topic: l.topic, on: true })}>
          {l.fields.length ? "Зөвхөн жагсаалтаас хасах" : "Байгаа, жагсаалтаас хасах"}
        </button>
      </div>
      {error}
    </div>
  );
}

/** Баримтын хуудсан доторх нугалаастай засвар */
export function FixBox({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="no-print mt-2 font-sans">
      <summary className="link inline-flex min-h-[36px] cursor-pointer items-center text-[14px]">{label}</summary>
      <div className="mt-2 rounded-xl border border-line bg-bg p-4">{children}</div>
    </details>
  );
}

/** Хасснаа буцаах товч */
export function Undo({ fix, onFix }: { fix: Fix; onFix: OnFix }) {
  const { busy, run, error } = useRun(onFix);
  return (
    <>
      <button type="button" className="link min-h-[36px] text-[14px]" disabled={busy} onClick={() => void run(fix)}>
        Буцаах
      </button>
      {error}
    </>
  );
}

const ORG = [
  { org: true, label: "Байгууллага, бизнес" },
  { org: false, label: "Хувь хүн" },
] as const;

/** Хүний тал, нөгөө тал хэн бэ, аль төрлийн дүрмээр шалгасан бэ: сонгох бүрт тайлан дахин бодогдоно */
export function Situation({ r, switches, onFix }: { r: CheckReport; switches: number; onFix: OnFix }) {
  const { busy, run, error } = useRun(onFix);
  const [key, setKey] = useState("");
  const names = r.reading.roles;
  const again = (k: string) => void run({ act: "rules", key: k as CheckKey });
  return (
    <section className={`card no-print space-y-5 p-5 sm:p-6 ${r.askSide ? "border-ink" : ""}`} aria-label="Таны байдал">
      <div>
        <h2 className="text-lg font-bold">Та аль тал нь вэ?</h2>
        {r.askSide && <p className="mt-1 text-[15px] leading-relaxed">Сонгомогц тайлан таны талаас дахин гарна. Одоогоор «{names[r.side]}» талаас харуулж байна.</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          {(["a", "b"] as const).map((s) => (
            <Chip key={s} on={!r.askSide && r.side === s} onClick={() => !busy && void run({ act: "side", side: s })}>
              {names[s]}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-[15px] font-bold text-ink">Нөгөө тал хэн бэ?</h3>
        <p className="mt-1 text-[14px] leading-relaxed text-muted">Байгууллага бол хэрэглэгчийн, хэвийн гэрээний нэмэлт дүрмүүд үйлчилж болно.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {ORG.map((o) => (
            <Chip key={o.label} on={r.org === o.org} onClick={() => !busy && void run({ act: "org", org: r.org === o.org ? null : o.org })}>
              {o.label}
            </Chip>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <h3 className="text-[15px] font-bold text-ink">Гэрээний төрөл: {kindLabel(r.key)}</h3>
        {r.guessed && <p className="text-[14px] leading-relaxed text-muted">Гэрээний үгээр нь таньсан.{switches > 0 && " Буруу бол доор солиорой."}</p>}
        {r.like && switches > 0 && (
          <div className="rounded-xl bg-accent-soft p-4">
            <p className="text-[15px] leading-relaxed">Энэ гэрээ өөр төрөлтэй илүү төстэй байна: {kindLabel(r.like)}.</p>
            <button type="button" className="btn-dark mt-3 min-h-[44px] px-4 text-[15px]" disabled={busy} onClick={() => again(r.like!)}>
              Тэр төрлөөр нь дахин шалгах
            </button>
          </div>
        )}
        {switches > 0 && (
          <details>
            <summary className="link inline-flex min-h-[36px] cursor-pointer items-center text-[14px]">Өөр төрлөөр шалгах</summary>
            <div className="mt-2 space-y-3">
              <select className="field" value={key} aria-label="Гэрээний төрөл" onChange={(e) => setKey(e.target.value)}>
                <option value="">Төрлөө сонгоорой</option>
                {Object.entries(CHECK_KINDS).map(([k, x]) => k !== r.key && <option key={k} value={k}>{x.label}</option>)}
              </select>
              <button type="button" className="btn-dark min-h-[44px] px-4 text-[15px]" disabled={busy || !key} onClick={() => again(key)}>
                Дахин шалгах
              </button>
              <p className="text-[13px] leading-relaxed text-muted">Үнэгүй, хэдэн минут болно. Дахин {switches} удаа сольж болно. Таны хийсэн засвар арилна.</p>
            </div>
          </details>
        )}
      </div>
      {error}
    </section>
  );
}
