import type { AddonId } from "@/data/addons";

/** Нэмэлт үйлчилгээний дүрс — ServiceIcon-той ижил 24px, 1.7 зураас */
export function AddonIcon({ id, className = "h-6 w-6" }: { id: AddonId; className?: string }) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (id === "cargo")
    return (
      <svg {...common}>
        <rect x="8" y="3" width="8" height="7.5" rx="1" />
        <rect x="3" y="12.5" width="8" height="7.5" rx="1" />
        <rect x="13" y="12.5" width="8" height="7.5" rx="1" />
        <path d="M11 3v2.5M6 12.5V15M17 12.5V15" />
      </svg>
    );
  if (id === "returns")
    return (
      <svg {...common}>
        <path d="M4.5 10a8 8 0 0 1 14.3-3.3L20 8" />
        <path d="M20 3.5V8h-4.5" />
        <path d="M19.5 14a8 8 0 0 1-14.3 3.3L4 16" />
        <path d="M4 20.5V16h4.5" />
      </svg>
    );
  if (id === "packing")
    return (
      <svg {...common}>
        <rect x="3" y="8" width="18" height="4.5" rx="1" />
        <path d="M5 12.5V20h14v-7.5M12 8v12" />
        <path d="M12 8C10.8 5 7.5 4.2 7 5.8 6.5 7.4 9.5 8 12 8c2.5 0 5.5-.6 5-2.2-.5-1.6-3.8-.8-5 2.2Z" />
      </svg>
    );
  return (
    <svg {...common}>
      <rect x="4.5" y="3" width="15" height="14.5" rx="3" />
      <path d="M4.5 10.5h15M9 6h6M7 17.5V20M17 17.5V20" />
      <circle cx="8.5" cy="14" r="0.9" />
      <circle cx="15.5" cy="14" r="0.9" />
    </svg>
  );
}
