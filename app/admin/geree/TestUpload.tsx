"use client";

import { useState } from "react";
import { PagePicker, appendPages, type PageItem } from "@/components/geree/PagePicker";
import { CONTRACT_TYPE_LABEL, CONTRACT_TYPES, type ContractType } from "@/lib/geree/types";

/** Төлбөргүй туршилтын шалгалт — жинхэнэ AI ажиллана (зардалтай) */
export function TestUpload() {
  const [type, setType] = useState<ContractType>("rental");
  const [items, setItems] = useState<PageItem[]>([]);
  const [text, setText] = useState("");
  const [ctx, setCtx] = useState({ kind: "", party: "", side: "", amount: "", worry: "" });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ url?: string; error?: string } | null>(null);

  async function send() {
    setBusy(true);
    setResult(null);
    try {
      const form = new FormData();
      form.append("type", type);
      // Гэрээний текстээр (файлгүй) эсвэл зургаар; хаалга 1-ийн асуулт (заавал биш)
      if (text.trim()) form.append("contractText", text);
      else appendPages(form, items);
      for (const [k, v] of Object.entries(ctx)) form.append(k, v);
      const r = await fetch("/admin/geree/test", { method: "POST", body: form });
      const body = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      setResult(r.ok ? { url: body.url } : { error: body.error ?? `Алдаа ${r.status}` });
      if (r.ok) setItems([]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <label className="block text-sm">
        <span className="font-semibold text-ink">Гэрээний төрөл</span>
        <select className="field mt-1" value={type} onChange={(e) => setType(e.target.value as ContractType)}>
          {CONTRACT_TYPES.map((t) => (
            <option key={t} value={t}>
              {CONTRACT_TYPE_LABEL[t]}
            </option>
          ))}
        </select>
      </label>
      <PagePicker items={items} onChange={setItems} disabled={busy} />
      <textarea
        className="field min-h-[120px] py-2 font-mono text-[13px]"
        placeholder="Эсвэл гэрээний текст (зургийн оронд) — хуудсыг тусдаа мөрөнд --- гэж тусгаарлана"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            ["kind", "Гэрээний нэр (заавал биш)"],
            ["party", "Хэнтэй (заавал биш)"],
            ["side", "Аль тал (ж: Түрээслэгч)"],
            ["amount", "Гэрээний дүн"],
            ["worry", "Юунд санаа зовж байна"],
          ] as const
        ).map(([k, ph]) => (
          <input key={k} className="field" placeholder={ph} value={ctx[k]} onChange={(e) => setCtx({ ...ctx, [k]: e.target.value })} />
        ))}
      </div>
      <button type="button" className="btn-dark" disabled={busy || (!items.length && !text.trim())} onClick={send}>
        {busy ? "Илгээж байна…" : "Туршилт эхлүүлэх"}
      </button>
      {result?.url && (
        <p className="rounded-lg border border-line bg-bg p-3 text-sm">
          Шалгалт эхэллээ:{" "}
          <a href={result.url} target="_blank" rel="noopener noreferrer" className="link break-all">
            {result.url}
          </a>
        </p>
      )}
      {result?.error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-sm text-ink" role="alert">
          {result.error}
        </p>
      )}
    </div>
  );
}
