import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { getDeps } from "@/lib/geree/deps";
import { createCheck } from "@/lib/geree/service";
import { isContractType } from "@/lib/geree/types";
import { parseUpload } from "@/lib/geree/upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Админы «Туршилт»: Wire-гүйгээр шууд PAID шалгалт үүсгэж ажиллуулна (test=true).
 * /admin доор байгаа тул админы cookie (Path=/admin) энд ирнэ.
 */
export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: "Нэвтрээгүй" }, { status: 401 });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });
  }
  const type = form.get("type");
  if (typeof type !== "string" || !isContractType(type)) return NextResponse.json({ error: "Гэрээний төрөл" }, { status: 400 });
  const up = await parseUpload(form);
  if (!up.ok) return NextResponse.json({ error: up.error }, { status: up.status });
  const { id, token } = await createCheck(getDeps(), { type, files: up.files, test: true });
  return NextResponse.json({ id, url: `/geree/${token}` }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
