"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { lawyerLimit } from "@/lib/admin/login-limit";
import { checkLawyerPassword, isLawyer, LAWYER_COOKIE, lawyerSession } from "@/lib/huulch/auth";
import { getReviewDeps } from "@/lib/huulch/deps";
import { ANSWER_MAX, ANSWER_MIN, answerReview } from "@/lib/huulch/service";
import { notifyText } from "@/lib/notify";

export type FormState = { error?: string; ok?: boolean } | undefined;

export async function lawyerLogin(_prev: FormState, form: FormData): Promise<FormState> {
  const visitor = { device: null, ip: (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local" };
  const attempt = lawyerLimit.takeAttempt(visitor, Date.now());
  await new Promise((r) => setTimeout(r, 400));
  if (!attempt.ok) {
    if (attempt.notice) void notifyText("🔐 Хуульчийн хуудас руу олон удаа буруу нууц үгээр нэвтрэх гэж оролдсон тул түр хаалаа");
    return { error: `Олон удаа буруу оруулсан байна. ${Math.ceil(attempt.waitMs / 60_000)} минутын дараа дахин оролдоно уу` };
  }
  if (!checkLawyerPassword(String(form.get("password") ?? ""))) return { error: "Нууц үг буруу байна" };
  lawyerLimit.forgetAttempts(visitor);
  (await cookies()).set(LAWYER_COOKIE, lawyerSession()!, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/huulch", maxAge: 60 * 60 * 12 });
  redirect("/huulch");
}

export async function lawyerLogout() {
  (await cookies()).delete({ name: LAWYER_COOKIE, path: "/huulch" });
  redirect("/huulch");
}

export async function sendAnswer(_prev: FormState, form: FormData): Promise<FormState> {
  if (!(await isLawyer())) redirect("/huulch");
  const text = String(form.get("answer") ?? "").trim();
  if (text.length < ANSWER_MIN || text.length > ANSWER_MAX) return { error: `Хариу ${ANSWER_MIN}–${ANSWER_MAX} тэмдэгт байна.` };
  if (!(await answerReview(getReviewDeps(), String(form.get("id") ?? ""), text))) return { error: "Энэ захиалгад хариу илгээх боломжгүй. Бичиг нь устсан эсвэл төлбөрийг нь буцаасан байж магадгүй." };
  revalidatePath("/huulch");
  return { ok: true };
}
