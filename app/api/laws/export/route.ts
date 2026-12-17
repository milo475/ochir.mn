import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";

/**
 * ТҮР: хуулийн санг (LawSource, LawArticle) шинэ сайт руу хуулахад.
 * LAW_EXPORT_TOKEN тохируулаагүй бол 404. Хуулж дууссаны дараа энэ файл, хувьсагчийг устгана.
 */
export const dynamic = "force-dynamic";

function ok(given: string | null, want: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  const token = process.env.LAW_EXPORT_TOKEN?.trim();
  if (!token || token.length < 32) return new Response("Not found", { status: 404 });
  const auth = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null;
  if (!ok(auth, token)) return new Response("Not found", { status: 404 });
  const [sources, articles] = await Promise.all([prisma.lawSource.findMany(), prisma.lawArticle.findMany()]);
  return Response.json({ sources, articles });
}
