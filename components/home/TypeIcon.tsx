import type { ReactNode } from "react";
import type { ChoiceType } from "@/lib/home/choices";

const building = <path d="M5 21V4.5A1.5 1.5 0 0 1 6.5 3h11A1.5 1.5 0 0 1 19 4.5V21M3 21h18M9 7.5h1M14 7.5h1M9 11.5h1M14 11.5h1M10 21v-4.5h4V21" />;

const ICONS: Partial<Record<ChoiceType, ReactNode>> = {
  apartment: building,
  purchase: building,
  property: <path d="m4 11 8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5" />,
  rental: (
    <>
      <circle cx="8" cy="15.5" r="4.5" />
      <path d="M11.2 12.3 20 3.5M16.5 7l3 3M13.7 9.8l2 2" />
    </>
  ),
  loan: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.8" />
      <path d="M6 12h.01M18 12h.01" />
    </>
  ),
  employment: (
    <>
      <rect x="3" y="7.5" width="18" height="12.5" rx="2" />
      <path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3 13h18M12 12v2" />
    </>
  ),
  vehicle: (
    <>
      <path d="M5.5 17H4a1 1 0 0 1-1-1v-3.2a2 2 0 0 1 1.2-1.8l.8-.4 1.7-3.9A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.8 1.2l1.7 3.9.8.4a2 2 0 0 1 1.2 1.8V16a1 1 0 0 1-1 1h-1.5M9.5 17h5M5 10.6h14" />
      <circle cx="7.5" cy="17" r="2" />
      <circle cx="16.5" cy="17" r="2" />
    </>
  ),
  work: (
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  ),
  shop: <path d="M5.8 8h12.4l1.1 13H4.7L5.8 8zM8.5 11V7a3.5 3.5 0 0 1 7 0v4" />,
  service: <path d="M6 3h12v18l-2-1.6-2 1.6-2-1.6-2 1.6-2-1.6L6 21V3zM9 8h6M9 12h6" />,
  insurance: <path d="M12 3 5 6v5.5c0 4.4 3 7.6 7 9.5 4-1.9 7-5.1 7-9.5V6l-7-3zM9 12l2.2 2.2L15 10.3" />,
  telecom: <path d="M3.5 9.7a12.5 12.5 0 0 1 17 0M6.7 13a7.8 7.8 0 0 1 10.6 0M9.8 16.3a3.2 3.2 0 0 1 4.4 0M12 19.7h.01" />,
};

/** Гэрээ, асуудлын төрлийн дүрс — утгыг нь хажуудах үг хэлдэг тул дэлгэц уншигчид нуусан */
export function TypeIcon({ type, className = "h-6 w-6" }: { type: ChoiceType; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[type] ?? <path d="M6 3h8l4 4v14H6V3zM14 3v4h4M9 12h6M9 16h6" />}
    </svg>
  );
}
