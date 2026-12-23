"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getDeps } from "@/lib/geree/deps";
import * as geree from "@/lib/geree/service";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import * as gomdol from "@/lib/gomdol/service";

type Op = "adminRetry" | "markRefunded" | "undoRefund" | "acceptPayment";

/** Боломжгүй үйлдэл (жишээ нь бичиг нь аль хэдийн гарсан) бол service өөрөө татгалзана — жагсаалт шинэчлэгдээд л харагдана */
async function run(form: FormData, op: Op) {
  const id = String(form.get("id") ?? "");
  if (id) await (form.get("svc") === "geree" ? geree[op](getDeps(), id) : gomdol[op](getGomdolDeps(), id));
  for (const p of ["/admin", "/admin/geree", "/admin/gomdol", "/admin/orlogo"]) revalidatePath(p);
}

export async function retryOrder(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  await run(form, "adminRetry");
}

/** Зөвхөн тэмдэглэнэ — мөнгийг эзэн Wire/QPay-ээс өөрөө буцаана */
export async function refundOrder(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  await run(form, "markRefunded");
}

export async function undoRefundOrder(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  await run(form, "undoRefund");
}

/** Таараагүй төлбөрийг эзэн шалгаад хүлээн авна */
export async function acceptOrder(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  await run(form, "acceptPayment");
}
