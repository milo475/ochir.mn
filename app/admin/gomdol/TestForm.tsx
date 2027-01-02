"use client";

import { useState } from "react";

const EXAMPLE = '{"type":"shop","party":{…},"answers":{…},"evidence":[],"demands":[{"id":"refund","amount":450000}]}';

/** «Гэрээ хийсэн» маргааны төлбөргүй туршилт: жинхэнэ AI ажиллана (зардалтай) */
export function SignedTest() {
  const [answers, setAnswers] = useState("");
  const [contractText, setContractText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      let input: object;
      try {
        input = JSON.parse(answers) as object;
      } catch {
        throw new Error("Хариултын JSON буруу");
      }
      const r = await fetch("/admin/gomdol/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...input, v: 2, door: "signed", contractText }) });
      const body = (await r.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!r.ok || !body.token) throw new Error(body.error ?? `Алдаа ${r.status}`);
      location.assign(`/gomdol/${body.token}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Алдаа гарлаа");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <textarea className="field min-h-[90px] py-2 font-mono text-[12px]" aria-label="Хариултын JSON" placeholder={EXAMPLE} value={answers} onChange={(e) => setAnswers(e.target.value)} />
      <textarea
        className="field min-h-[120px] py-2 font-mono text-[13px]"
        aria-label="Гэрээний текст"
        placeholder="Гэрээний текст. Хуудсыг тусдаа мөрөнд --- гэж тусгаарлана"
        value={contractText}
        onChange={(e) => setContractText(e.target.value)}
      />
      <button type="button" className="btn-dark" disabled={busy} onClick={() => void send()}>
        {busy ? "Илгээж байна…" : "Туршилт эхлүүлэх"}
      </button>
      {error && (
        <p className="rounded-lg border border-tertiary/40 bg-tertiary/10 p-3 text-ink" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
