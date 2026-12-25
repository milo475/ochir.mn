import { notFound, redirect } from "next/navigation";
import { InAppHint } from "@/components/InAppHint";
import { PRINT_GEREE_CSS, PrintStyle } from "@/components/PrintStyle";
import { PrintButton } from "@/components/geree/PrintButton";
import { ReportView } from "@/components/geree/ReportView";
import { getDeps } from "@/lib/geree/deps";
import { viewByToken } from "@/lib/geree/service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Хэвлэх хувилбар — хөтчийн «Save as PDF»-ээр PDF болгоно */
export default async function GereePrintPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const v = await viewByToken(getDeps(), token);
  if (!v) notFound();
  if (v.status !== "DONE" || !v.report) redirect(`/geree/${token}`);
  return (
    <div className="geree-print mx-auto max-w-3xl space-y-6">
      <InAppHint />
      <div className="no-print flex flex-wrap items-center gap-3">
        <PrintButton />
        <a href={`/geree/${token}`} className="link text-[15px]">
          Буцах
        </a>
      </div>
      <h1 className="sr-only">Гэрээ шалгасан тайлан</h1>
      {/* Хэвлэхэд A4, захын зай зүүн 30, баруун 15, дээд, доод 20 мм (Төрийн албан хэрэг хөтлөх үндсэн заавар) */}
      <PrintStyle css={PRINT_GEREE_CSS} />
      <ReportView report={v.report} transcript={null} typeLabel={v.typeLabel} date={v.createdAt} pages={v.pageCount} />
    </div>
  );
}
