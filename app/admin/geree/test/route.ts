import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getDeps } from "@/lib/geree/deps";
import { createCheck } from "@/lib/geree/service";
import { checkContextZ } from "@/lib/geree/context";
import { isContractType } from "@/lib/geree/types";
import { parseUpload } from "@/lib/geree/upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Админы «Туршилт»: Wire-гүйгээр шууд PAID шалгалт үүсгэж ажиллуулна (test=true).
 * /admin доор байгаа тул админы cookie (Path=/admin) энд ирнэ.
 */
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Нэвтрээгүй" }, { status: 401 });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });
  }
  const type = form.get("type");
  if (typeof type !== "string" || !isContractType(type)) return NextResponse.json({ error: "Гэрээний төрөл" }, { status: 400 });
  const field = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  const amount = field("amount").replace(/төгрөг|₮|[\s  ,.]/giu, "");
  const ctx = checkContextZ.safeParse({ kind: field("kind"), party: field("party"), side: field("side"), amountMnt: /^\d{1,13}$/.test(amount) ? Number(amount) : null, worry: field("worry") });
  if (!ctx.success) return NextResponse.json({ error: "Асуултын хариу хэт урт" }, { status: 400 });
  // Гэрээний текстээр (уншилтгүй) — хуудсыг «---» мөрөөр
  const pages = field("contractText")
    .split(/^\s*---\s*$/m)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 20);
  if (pages.length) {
    const transcript = pages.map((t, i) => ({ page: i + 1, text: t, unreadable: 0 }));
    const { id, token } = await createCheck(getDeps(), { type, files: [], transcript, context: ctx.data, test: true });
    return NextResponse.json({ id, url: `/geree/${token}` }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }
  const up = await parseUpload(form);
  if (!up.ok) return NextResponse.json({ error: up.error }, { status: up.status });
  const { id, token } = await createCheck(getDeps(), { type, files: up.files, context: ctx.data, test: true });
  return NextResponse.json({ id, url: `/geree/${token}` }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
