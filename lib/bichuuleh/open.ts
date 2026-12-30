import "server-only";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { draftOpen, freeOpen } from "@/lib/bichuuleh/service";

/** Дурын сэдвийн бичиг бичүүлэх хэсэг нээлттэй эсэх. Энэ нь зөвхөн холбоос харуулах эсэхийг шийднэ: алдаа маягтыг унагахгүй */
export async function papersOpen(): Promise<boolean> {
  try {
    const d = getDraftDeps();
    return (await draftOpen(d)).open && (await freeOpen(d));
  } catch {
    return false;
  }
}
