"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { forgetAttempts, takeAttempt } from "@/lib/admin/login-limit";
import { ADMIN_COOKIE, checkPassword, DEVICE_COOKIE, knownDevice, newDevice, OWNER_COOKIE, sessionValue } from "@/lib/auth";
import { notifyText } from "@/lib/notify";

const DEVICE_DAYS = 180;

export async function login(_prev: { error?: string } | undefined, formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const jar = await cookies();
  const visitor = {
    device: knownDevice(jar.get(DEVICE_COOKIE)?.value),
    ip: (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local",
  };
  const attempt = takeAttempt(visitor, Date.now());
  // brute-force-ийг удаашруулна
  await new Promise((r) => setTimeout(r, 400));
  if (!attempt.ok) {
    if (attempt.notice) void notifyText("🔐 Админ руу олон удаа буруу нууц үгээр нэвтрэх гэж оролдсон тул түр хаалаа. Та биш бол нууц үгээ урт, таахад хэцүү болгоорой");
    return { error: `Олон удаа буруу оруулсан байна. ${Math.ceil(attempt.waitMs / 60_000)} минутын дараа дахин оролдоно уу` };
  }
  if (!checkPassword(password)) return { error: "Нууц үг буруу байна" };
  forgetAttempts(visitor);
  const cookie = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/admin" } as const;
  jar.set(ADMIN_COOKIE, sessionValue()!, { ...cookie, maxAge: 60 * 60 * 12 });
  if (!visitor.device) jar.set(DEVICE_COOKIE, newDevice()!, { ...cookie, maxAge: 60 * 60 * 24 * DEVICE_DAYS });
  // Бүх хуудсанд: /api/hit нь үүнийг хараад эзний өөрийнх нь үзсэнийг тоолохгүй
  jar.set(OWNER_COOKIE, "1", { ...cookie, path: "/", maxAge: 60 * 60 * 24 * DEVICE_DAYS });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: ADMIN_COOKIE, path: "/admin" });
  redirect("/admin");
}
