import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { lawyerPassword } from "@/lib/huulch/config";

/** Хуульчийн хуудас (/huulch). Админы эрх өгөхгүй: cookie, нууц үг нь тусдаа */
export const LAWYER_COOKIE = "ochir_huulch";

const token = (p: string) => createHmac("sha256", p).update("ochir-lawyer-session-v1").digest("hex");
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function lawyerSession(): string | null {
  const p = lawyerPassword();
  return p && token(p);
}

export function checkLawyerPassword(input: string): boolean {
  const s = lawyerSession();
  return !!s && same(token(input), s);
}

/** Дуудахдаа заавал `await` (tests/admin/guard.test.ts) */
export async function isLawyer(): Promise<boolean> {
  const want = lawyerSession();
  const got = (await cookies()).get(LAWYER_COOKIE)?.value;
  return !!want && !!got && /^[0-9a-f]{64}$/.test(got) && same(got, want);
}
