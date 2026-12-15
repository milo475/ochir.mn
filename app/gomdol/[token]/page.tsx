import { notFound } from "next/navigation";
import { ComplaintPage } from "@/components/gomdol/ComplaintPage";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { viewByToken } from "@/lib/gomdol/service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function GomdolTokenPage({ params }: { params: { token: string } }) {
  const v = await viewByToken(getGomdolDeps(), params.token);
  if (!v) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <ComplaintPage token={params.token} initial={v} />
    </div>
  );
}
