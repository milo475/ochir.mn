import { notFound } from "next/navigation";
import { CheckPage } from "@/components/geree/CheckPage";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { viewByToken } from "@/lib/geree/service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function GereeCheckPage({ params }: { params: { token: string } }) {
  const v = await viewByToken(getDeps(), params.token);
  if (!v) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <CheckPage token={params.token} initial={v} proposal={gereeConfig().v2} />
    </div>
  );
}
