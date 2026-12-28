import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "ochir_admin";
/** Урьд зөв нэвтэрсэн төхөөрөмж. Нэвтрүүлэхгүй — зөвхөн өөрийн гэсэн оролдлогын тоотой болгоно (lib/admin/login-limit.ts) */
export const DEVICE_COOKIE = "ochir_admin_device";
/** Эзний төхөөрөмж: сайтаа өөрөө үзсэнийг зочлолтод тоолохгүй (app/api/hit). Эрх өгөхгүй, нууц биш */
export const OWNER_COOKIE = "ochir_own";

function token(password: string): string {
  return createHmac("sha256", password).update("ochir-admin-session-v1").digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function checkPassword(input: string): boolean {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  return safeEqual(token(input), token(pw));
}

export function sessionValue(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  return pw ? token(pw) : null;
}

const deviceMark = (id: string, password: string) => createHmac("sha256", password).update(`ochir-admin-device-v1:${id}`).digest("hex");

/** Шинэ төхөөрөмжийн тэмдэг: нууц үгээр баталгаажсан тул хуурамчаар хийх боломжгүй, нууц үг солигдоход хүчингүй болно */
export function newDevice(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  const id = randomUUID();
  return pw ? `${id}.${deviceMark(id, pw)}` : null;
}

/** Тэмдэг жинхэнэ бол төхөөрөмжийн дугаар, үгүй бол null */
export function knownDevice(value: string | undefined): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  const [id, mark] = value?.split(".") ?? [];
  return pw && id && mark && safeEqual(mark, deviceMark(id, pw)) ? id : null;
}

/** Дуудахдаа заавал `await` — эс бөгөөс шалгалт үргэлж «нэвтэрсэн» болно (tests/admin/guard.test.ts) */
export async function isAdmin(): Promise<boolean> {
  const expected = sessionValue();
  const got = (await cookies()).get(ADMIN_COOKIE)?.value;
  return Boolean(expected && got && safeEqual(got, expected));
}
