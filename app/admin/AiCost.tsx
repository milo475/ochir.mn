import { tg } from "@/data/prices";
import type { Usage } from "@/lib/geree/types";
import { aiCost } from "@/lib/geree/usage";

/** Нэг захиалгын AI зардал: «$0.41 · 1 486₮». «≈» — хуучин бүртгэл, токеноос тооцсон */
export function AiCostCell({ usage, model, rate }: { usage: Usage | null; model: string; rate: number }) {
  const c = aiCost(usage, model);
  if (!c) return <>—</>;
  const usd = c.usd < 0.01 ? "<$0.01" : `$${c.usd.toFixed(2)}`;
  return <>{`${c.exact ? "" : "≈ "}${usd} · ${tg(Math.round(c.usd * rate))}`}</>;
}

export function AiCostNote({ rate }: { rate: number }) {
  return (
    <p className="mt-1 text-sm text-muted">
      AI зардал: Anthropic-ийн үнээр, 1$ = {tg(Math.round(rate))} ханшаар. «≈» нь энэ багана нэмэгдэхээс өмнөх захиалга — токеноос ойролцоогоор тооцсон.
      QPay/Wire-ийн шимтгэл ороогүй.
    </p>
  );
}
