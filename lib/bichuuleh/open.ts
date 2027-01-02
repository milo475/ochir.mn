import "server-only";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { draftOpen } from "@/lib/bichuuleh/service";

/** Гэрээ, бичиг бичүүлэх үйлчилгээ нээлттэй эсэх. Энэ нь зөвхөн холбоос харуулах эсэхийг шийднэ: алдаа маягтыг унагахгүй */
export async function papersOpen(): Promise<boolean> {
  try {
    return (await draftOpen(getDraftDeps())).open;
  } catch {
    return false;
  }
}
