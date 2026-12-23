import { notFound } from "next/navigation";
import { CheckPage } from "@/components/geree/CheckPage";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { viewByToken } from "@/lib/geree/service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function GereeCheckPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const v = await viewByToken(getDeps(), token);
  if (!v) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <CheckPage token={token} initial={v} proposal={gereeConfig().v2} />
    </div>
  );
}
