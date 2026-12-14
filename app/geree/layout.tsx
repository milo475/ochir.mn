import type { Metadata } from "next";

/** /geree/* — хувийн хуудсууд: индекслэхгүй, referrer дамжуулахгүй */
export const metadata: Metadata = {
  title: "Гэрээ шалгах",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function GereeLayout({ children }: { children: React.ReactNode }) {
  return <div className="container-page py-10 sm:py-14">{children}</div>;
}
