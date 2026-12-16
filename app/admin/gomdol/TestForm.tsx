"use client";

import { useState } from "react";
import { COMPLAINT_TYPE_LABEL, COMPLAINT_TYPES, DEMAND_LABEL, DEMANDS_FOR, type ComplaintType, type Demand } from "@/lib/gomdol/types";

/** Төлбөргүй туршилтын гомдол — жинхэнэ AI ажиллана (зардалтай) */
export function TestForm() {
  const [type, setType] = useState<ComplaintType>("shop");
  const [recipient, setRecipient] = useState("");
  const [facts, setFacts] = useState("");
  const [demands, setDemands] = useState<Demand[]>([]);
  const [demandOther, setDemandOther] = useState("");
  const [evidence, setEvidence] = useState("");
  const [v2Json, setV2Json] = useState("");
  const [contractText, setContractText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ url?: string; error?: string } | null>(null);

  async function send() {
    setBusy(true);
    setResult(null);
    try {
      // v2 JSON бөглөсөн бол түүнийг (алхам алхмаар асуултын хариу) илгээнэ
      let payload: string;
      if (v2Json.trim()) {
        try {
          payload = JSON.stringify({ ...(JSON.parse(v2Json) as object), v: 2, ...(contractText.trim() ? { contractText } : {}) });
        } catch {
          setResult({ error: "v2 JSON буруу" });
          return;
        }
      } else payload = JSON.stringify({ type, recipient, facts, demands, demandOther, evidence });
      const r = await fetch("/admin/gomdol/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      const body = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      setResult(r.ok ? { url: body.url } : { error: body.error ?? `Алдаа ${r.status}` });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <label className="block">
        <span className="font-semibold text-ink">Төрөл</span>
        <select
          className="field mt-1"
          value={type}
          onChange={(e) => {
            const t = e.target.value as ComplaintType;
            setType(t);
            setDemands((ds) => ds.filter((d) => DEMANDS_FOR[t].includes(d)));
          }}
        >
          {COMPLAINT_TYPES.map((t) => (
            <option key={t} value={t}>
              {COMPLAINT_TYPE_LABEL[t]}
            </option>
          ))}
        </select>
      </label>
      <textarea
        className="field min-h-[90px] py-2 font-mono text-[12px]"
        placeholder='v2 JSON (бөглөвөл доорх талбаруудыг үл тооно): {"type":"shop","party":{…},"answers":{…},"evidence":[],"demands":[{"id":"refund","amount":450000}]}'
        value={v2Json}
        onChange={(e) => setV2Json(e.target.value)}
      />
      <textarea
        className="field min-h-[120px] py-2 font-mono text-[13px]"
        placeholder={'«Гэрээ хийсэн» (v2 JSON-д "door":"signed"): гэрээний текст — хуудсыг тусдаа мөрөнд --- гэж тусгаарлана'}
        value={contractText}
        onChange={(e) => setContractText(e.target.value)}
      />
      <input className="field" placeholder="Хэнд" value={recipient} onChange={(e) => setRecipient(e.target.value)} />
      <textarea className="field min-h-[140px] py-2" placeholder="Юу болсон (60+ тэмдэгт)" value={facts} onChange={(e) => setFacts(e.target.value)} />
      <div className="flex flex-wrap gap-3">
        {DEMANDS_FOR[type].map((d) => (
          <label key={d} className="flex items-center gap-1.5">
            <input type="checkbox" checked={demands.includes(d)} onChange={() => setDemands((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d]))} />
            {DEMAND_LABEL[d]}
          </label>
        ))}
      </div>
      {demands.includes("other") && <input className="field" placeholder="Бусад шаардлага" value={demandOther} onChange={(e) => setDemandOther(e.target.value)} />}
      <input className="field" placeholder="Баримт (таслалаар)" value={evidence} onChange={(e) => setEvidence(e.target.value)} />
      <button type="button" className="btn-dark" disabled={busy} onClick={send}>
        {busy ? "Илгээж байна…" : "Туршилт эхлүүлэх"}
      </button>
      {result?.url && (
        <p className="rounded-lg border border-line bg-bg p-3">
          Гомдол бичигдэж байна:{" "}
          <a href={result.url} target="_blank" rel="noopener noreferrer" className="link break-all">
            {result.url}
          </a>
        </p>
      )}
      {result?.error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-ink" role="alert">
          {result.error}
        </p>
      )}
    </div>
  );
}
