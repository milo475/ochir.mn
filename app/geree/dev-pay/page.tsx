import { notFound, redirect } from "next/navigation";
import { devFakeWire } from "@/lib/geree/deps";

export const dynamic = "force-dynamic";

/** ЗӨВХӨН локал туршилт (GEREE_DEV_FAKES=1 + GEREE_WIRE=fake) — жинхэнэ төлбөр биш */
export default async function DevPayPage({ searchParams }: { searchParams: Promise<{ pi?: string }> }) {
  const wire = devFakeWire();
  const pi = (await searchParams).pi;
  if (!wire || !pi) notFound();
  const intent = await wire.retrievePaymentIntent(pi).catch(() => null);
  if (!intent) notFound();

  async function pay() {
    "use server";
    const w = devFakeWire();
    if (!w || !pi) notFound();
    w.pay(pi);
    const p = await w.retrievePaymentIntent(pi);
    // Бүх үйлчилгээ энэ fake Wire-ийг хэрэглэнэ
    if (p.metadata.kind === "huulch") redirect(`/${p.metadata.doc}/r/${p.metadata.docId}?paid=1`);
    if (p.metadata.kind === "pass") redirect("/chat?erh=tulsun");
    const base = { gomdol: "gomdol", bichuuleh: "geree-bichuuleh" }[p.metadata.kind ?? ""] ?? "geree";
    redirect(`/${base}/r/${p.metadata.ref}?paid=1`);
  }

  return (
    <div className="mx-auto max-w-md space-y-4">
      <p className="tag border-tertiary bg-tertiary/10 text-ink">Локал туршилт — жинхэнэ төлбөр биш</p>
      <h1 className="text-2xl font-bold">Wire (туршилт)</h1>
      <p className="text-[15px]">
        Дүн: {intent.amount.toLocaleString("en-US").replace(/,/g, " ")}₮ · {intent.status}
      </p>
      <form action={pay}>
        <button type="submit" className="btn-primary w-full">
          Төлсөн гэж тэмдэглэх
        </button>
      </form>
    </div>
  );
}
