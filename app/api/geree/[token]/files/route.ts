import { getDeps } from "@/lib/geree/deps";
import { reupload } from "@/lib/geree/service";
import { parseUpload } from "@/lib/geree/upload";
import { errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Дахин оруулах (нэмэлт төлбөргүй) */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Буруу хүсэлт" }, 400);
  }
  const up = await parseUpload(form);
  if (!up.ok) return json({ error: up.error }, up.status);
  try {
    await reupload(getDeps(), token, up.files);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e, "reupload");
  }
}
