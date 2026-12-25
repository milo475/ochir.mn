"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Хуулах", className = "", onResult }: { text: string; label?: string; className?: string; onResult?: (ok: boolean) => void }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={`no-print inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-ink ${className}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
          onResult?.(true);
        } catch {
          // clipboard хориглогдсон
          onResult?.(false);
        }
      }}
    >
      <span aria-live="polite">{done ? "Хуулсан" : label}</span>
    </button>
  );
}
