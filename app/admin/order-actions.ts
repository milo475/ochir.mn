"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import * as draft from "@/lib/bichuuleh/service";
import { getDeps } from "@/lib/geree/deps";
import * as geree from "@/lib/geree/service";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import * as gomdol from "@/lib/gomdol/service";
import { getReviewDeps } from "@/lib/huulch/deps";
import * as review from "@/lib/huulch/service";
import { getPassDeps } from "@/lib/pass/deps";
import * as pass from "@/lib/pass/service";

type Op = "adminRetry" | "markRefunded" | "undoRefund" | "acceptPayment";

/** Боломжгүй үйлдэл (жишээ нь бичиг нь аль хэдийн гарсан) бол service өөрөө татгалзана — жагсаалт шинэчлэгдээд л харагдана */
async function run(form: FormData, op: Op) {
  const id = String(form.get("id") ?? "");
  const svc = form.get("svc");
  if (id && svc === "pass") {
    if (op !== "adminRetry") await pass[op](getPassDeps(), id);
  } else if (id && svc === "huulch") {
    // Хуульчийн хариуг дахин «ажиллуулах» гэж байхгүй
    if (op !== "adminRetry") await review[op](getReviewDeps(), id);
  } else if (id) await (svc === "geree" ? geree[op](getDeps(), id) : svc === "bichuuleh" ? draft[op](getDraftDeps(), id) : gomdol[op](getGomdolDeps(), id));
  for (const p of ["/admin", "/admin/geree", "/admin/gomdol", "/admin/bichuuleh", "/admin/orlogo"]) revalidatePath(p);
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

/** Линкээ алдсан хүнд: шинэ линк энэ хариунд л нэг удаа гарна, хуучин нь хаагдана. Эзэн өөрөө хүнд нь явуулна */
export async function newLink(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const id = String(form.get("id") ?? "");
  const svc = form.get("svc");
  if (svc === "huulch" || svc === "pass") return null;
  if (svc === "bichuuleh") return draft.reissueLink(getDraftDeps(), id);
  return svc === "geree" ? geree.reissueLink(getDeps(), id) : gomdol.reissueLink(getGomdolDeps(), id);
}
