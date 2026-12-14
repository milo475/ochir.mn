import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ReturnRedirect } from "@/components/geree/ReturnRedirect";
import { getDeps } from "@/lib/geree/deps";
import { confirmById } from "@/lib/geree/service";
import { TOKEN_RE, hashToken } from "@/lib/geree/token";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Wire-аас буцаж ирэх хуудас. Нууц token Wire-д явдаггүй тул энд зөвхөн шалгалтын id ирнэ:
 * төлбөрийг шалгаад, гэрээ оруулсан хөтчийн cookie (эсвэл localStorage)-оос token олж шилжүүлнэ.
 */
export default async function GereeReturnPage({ params, searchParams }: { params: { id: string }; searchParams: { paid?: string } }) {
  const c = await confirmById(getDeps(), params.id);
  if (!c) notFound();
  const token = cookies().get(`geree_${c.id}`)?.value;
  if (token && TOKEN_RE.test(token) && hashToken(token) === c.tokenHash) redirect(`/geree/${token}`);
  const paid = !["AWAITING_PAYMENT", "EXPIRED", "DELETED"].includes(c.status);
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-[28px] font-bold leading-tight tracking-tight">{paid ? "Төлбөр баталгаажлаа" : "Гэрээ шалгалт"}</h1>
      {!paid && searchParams.paid === "1" && <p className="text-[15px] text-muted">Төлбөр хараахан баталгаажаагүй байна — шалгалтын хуудсанд автоматаар шинэчлэгдэнэ.</p>}
      <ReturnRedirect id={c.id} paid={paid} />
    </div>
  );
}
