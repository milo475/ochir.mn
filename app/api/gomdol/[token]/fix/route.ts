import { fixZ } from "@/lib/geree/check/fix";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { fixContract } from "@/lib/gomdol/service";
import { errorResponse, json, readJson } from "../../http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Гэрээ хийсэн маргаан: гэрээнийхээ уншилтыг засах, аль тал гэдгээ хэлэх. AI-гүй, шууд */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const fix = fixZ.safeParse(await readJson(req, 10_000));
  if (!fix.success || fix.data.act === "rules") return json({ error: "Буруу хүсэлт" }, 400);
  try {
    return json(await fixContract(getGomdolDeps(), token, fix.data));
  } catch (e) {
    return errorResponse(e, "fix");
  }
}
