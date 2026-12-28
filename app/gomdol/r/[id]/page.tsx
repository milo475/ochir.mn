import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ReturnRedirect } from "@/components/gomdol/ReturnRedirect";
import { TOKEN_RE, hashToken } from "@/lib/geree/token";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { confirmById } from "@/lib/gomdol/service";
import { orderNo } from "@/lib/order-no";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Wire-аас буцаж ирэх хуудас. Нууц token Wire-д явдаггүй тул энд зөвхөн гомдлын id ирнэ:
 * төлбөрийг шалгаад, маягт бөглөсөн хөтчийн cookie (эсвэл localStorage)-оос token олж шилжүүлнэ.
 */
export default async function GomdolReturnPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string }> }) {
  const { id } = await params;
  const c = await confirmById(getGomdolDeps(), id);
  if (!c) notFound();
  const token = (await cookies()).get(`gomdol_${c.id}`)?.value;
  if (token && TOKEN_RE.test(token) && hashToken(token) === c.tokenHash) redirect(`/gomdol/${token}`);
  const paid = !["AWAITING_PAYMENT", "EXPIRED", "DELETED"].includes(c.status);
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-[28px] font-bold leading-tight tracking-tight">{paid ? "Төлбөр баталгаажлаа" : "Гомдол бичих"}</h1>
      {!paid && (await searchParams).paid === "1" && <p className="text-[15px] text-muted">Төлбөр хараахан баталгаажаагүй байна — гомдлын хуудсанд автоматаар шинэчлэгдэнэ.</p>}
      <ReturnRedirect id={c.id} orderNo={orderNo(c.id)}paid={paid} />
    </div>
  );
}
