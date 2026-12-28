"use client";

import { useActionState } from "react";
import { lawyerLogin, sendAnswer } from "./actions";

export function LawyerLogin() {
  const [state, action, busy] = useActionState(lawyerLogin, undefined);
  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Нууц үг</span>
        <input name="password" type="password" required autoComplete="current-password" className="field" />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? "Шалгаж байна…" : "Нэвтрэх"}
      </button>
    </form>
  );
}

export function AnswerForm({ id, initial }: { id: string; initial: string }) {
  const [state, action, busy] = useActionState(sendAnswer, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <label className="block">
        <span className="text-[15px] font-semibold text-ink">Хариу</span>
        <textarea name="answer" className="field mt-1 min-h-[220px] py-3" defaultValue={initial} maxLength={8000} required />
      </label>
      {state?.error && (
        <p role="alert" className="text-[15px] text-ink">
          {state.error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-dark" disabled={busy}>
          {busy ? "Илгээж байна…" : initial ? "Засаад дахин илгээх" : "Хариу илгээх"}
        </button>
        {state?.ok && (
          <span role="status" className="text-[15px] text-ink">
            Илгээсэн. Хүний хуудсанд одоо харагдаж байна.
          </span>
        )}
      </div>
    </form>
  );
}
