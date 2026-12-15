"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { adminRetry } from "@/lib/gomdol/service";

export async function retryComplaint(formData: FormData) {
  if (!isAdmin()) redirect("/admin");
  const id = String(formData.get("id") ?? "");
  if (id) await adminRetry(getGomdolDeps(), id);
  revalidatePath("/admin/gomdol");
}
