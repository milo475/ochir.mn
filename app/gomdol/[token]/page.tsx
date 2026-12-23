import { notFound } from "next/navigation";
import { ComplaintPage } from "@/components/gomdol/ComplaintPage";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { viewByToken } from "@/lib/gomdol/service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function GomdolTokenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const v = await viewByToken(getGomdolDeps(), token);
  if (!v) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <ComplaintPage token={token} initial={v} />
    </div>
  );
}
