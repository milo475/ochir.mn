import { notFound, redirect } from "next/navigation";
import { PrintButton } from "@/components/geree/PrintButton";
import { ReportView } from "@/components/geree/ReportView";
import { getDeps } from "@/lib/geree/deps";
import { dateMn } from "@/lib/geree/date";
import { viewByToken } from "@/lib/geree/service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Хэвлэх хувилбар — хөтчийн «Save as PDF»-ээр PDF болгоно */
export default async function GereePrintPage({ params }: { params: { token: string } }) {
  const v = await viewByToken(getDeps(), params.token);
  if (!v) notFound();
  if (v.status !== "DONE" || !v.report) redirect(`/geree/${params.token}`);
  return (
    <div className="geree-print mx-auto max-w-3xl space-y-6">
      <div className="no-print flex flex-wrap items-center gap-3">
        <PrintButton />
        <a href={`/geree/${params.token}`} className="link text-[15px]">
          Буцах
        </a>
      </div>
      <div>
        <p className="text-[13px] font-semibold text-muted">
          Ochir · Гэрээ шалгагч · {dateMn(v.createdAt)} · {v.pageCount} хуудас
        </p>
        <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight">Гэрээний шалгалтын тайлан</h1>
      </div>
      <ReportView report={v.report} transcript={null} typeLabel={v.typeLabel} />
    </div>
  );
}
