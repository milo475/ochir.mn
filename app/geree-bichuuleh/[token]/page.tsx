import { notFound } from "next/navigation";
import { DraftPage } from "@/components/bichuuleh/DraftPage";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { viewDraft } from "@/lib/bichuuleh/service";
import { passOffer } from "@/lib/pass/offer";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DraftTokenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [v, offer] = await Promise.all([viewDraft(getDraftDeps(), token), passOffer()]);
  if (!v) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <DraftPage token={token} initial={v} offer={offer} />
    </div>
  );
}
