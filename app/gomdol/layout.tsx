import type { Metadata } from "next";

/** /gomdol/* — хувийн хуудсууд: индекслэхгүй, referrer дамжуулахгүй */
export const metadata: Metadata = {
  title: "Гомдол бичих",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function GomdolLayout({ children }: { children: React.ReactNode }) {
  return <div className="container-page py-10 sm:py-14">{children}</div>;
}
