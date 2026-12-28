import { notFound } from "next/navigation";
import { DraftPage } from "@/components/bichuuleh/DraftPage";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { viewDraft } from "@/lib/bichuuleh/service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DraftTokenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const v = await viewDraft(getDraftDeps(), token);
  if (!v) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <DraftPage token={token} initial={v} />
    </div>
  );
}
