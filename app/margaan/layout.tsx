import type { Metadata } from "next";

/** /margaan — «Гэрээ хийсэн» хаалга: индекслэхгүй (олон нийтэд нээгдэх хүртэл), referrer дамжуулахгүй */
export const metadata: Metadata = {
  title: "Гэрээ хийсэн — маргаан",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function MargaanLayout({ children }: { children: React.ReactNode }) {
  return <div className="container-page py-10 sm:py-14">{children}</div>;
}
