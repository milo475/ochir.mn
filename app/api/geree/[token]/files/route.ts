import { getDeps } from "@/lib/geree/deps";
import { reupload } from "@/lib/geree/service";
import { parseUpload } from "@/lib/geree/upload";
import { errorResponse, json } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Дахин оруулах (нэг удаа, нэмэлт төлбөргүй) */
export async function POST(req: Request, { params }: { params: { token: string } }) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Буруу хүсэлт" }, 400);
  }
  const up = await parseUpload(form);
  if (!up.ok) return json({ error: up.error }, up.status);
  try {
    await reupload(getDeps(), params.token, up.files);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e, "reupload");
  }
}
