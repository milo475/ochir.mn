import { BRAND, LOGO_SRC } from "@/lib/site";

/** Лого (эзний өгсөн шударга ёсны хөшөө, улбар шар дэвсгэртэй) + нэр */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 tracking-tight ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO_SRC} width={32} height={32} alt="" aria-hidden="true" className="rounded-md" />
      <span className="text-lg font-semibold leading-none tracking-[0.12em] text-ink">{BRAND}</span>
    </span>
  );
}
