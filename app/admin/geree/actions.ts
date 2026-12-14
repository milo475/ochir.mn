"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getDeps } from "@/lib/geree/deps";
import { LAW_SOURCES } from "@/lib/geree/laws/sources";
import { fetchLegalinfo, syncLaws } from "@/lib/geree/laws/sync";
import { adminRetry } from "@/lib/geree/service";
import type { LawCode } from "@/lib/geree/types";

export async function retryCheck(formData: FormData) {
  if (!isAdmin()) redirect("/admin");
  const id = String(formData.get("id") ?? "");
  if (id) await adminRetry(getDeps(), id);
  revalidatePath("/admin/geree");
}

/** legalinfo.mn-ээс хуулийн санг одоо шинэчлэх (нэг эсвэл бүгд) */
export async function syncLawsNow(formData: FormData) {
  if (!isAdmin()) redirect("/admin");
  const code = String(formData.get("code") ?? "");
  const d = getDeps();
  const codes = LAW_SOURCES.some((s) => s.code === code) ? [code as LawCode] : undefined;
  await syncLaws({ store: d.store, fetchHtml: d.fetchHtml ?? fetchLegalinfo, now: d.now, notify: d.notify }, codes);
  revalidatePath("/admin/geree");
}
