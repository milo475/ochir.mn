import type { Board, board } from "@/lib/bichuuleh/papers/kinds/offices";
import type { Note, Stop } from "@/lib/bichuuleh/types";

/** Утас, даатгал, тээврийн маргаанд нийтлэг (net.ts, insure.ts, carry.ts) */
type Stage = ReturnType<typeof board>;
type C = { get(id: string): string };

/**
 * Хороонд хараахан хандаагүй бол нэхэмжлэлд эрт (`Kind.early`). Асуултыг нь `claimOnly`-д оруулахгүй: хороогоор орсон хүний шаардах бичигт
 * «хороонд гомдол гаргана» гэж биш, «шүүхэд хандана» гэж бичих ёстой тул шаардах бичиг ч энэ хариуг мэдэх хэрэгтэй.
 */
export const boardEarly = (b: Stage): Record<string, Stop> => ({ [b.question.id]: { is: b.stage.none, message: b.check({ [b.question.id]: b.stage.none })!.message } });
/** Хороогоор аль хэдийн орсон (шийдсэн, эсвэл хугацаандаа шийдээгүй) */
export const boardDone = (c: C, b: Stage): boolean => b.stage.then.some((x) => x.value === c.get(b.question.id));
/** Нэхэмжлэл мөн эсэх: «аль дүүрэг, аймаг» гэдэг асуулт зөвхөн тэнд байна. Тайлбар, анхааруулга аль бичигт гарч байгаагаа үүгээр мэднэ */
export const inClaim = (c: C): boolean => c.get("at") !== "";
/** Хорооны талаарх анхааруулга. Шаардах бичигт: хорооны шийдвэр гарчихсан бол хариуг нь хүлээж байгаад шүүхэд хандах хугацаагаа алдаж болно */
export const boardWarn = (c: Parameters<Stage["warn"]>[0], b: Stage, body: Board): Note[] =>
  inClaim(c)
    ? b.warn(c)
    : body.term && c.get(b.question.id) === b.stage.then[0]?.value
      ? [{ text: `${body.g} шийдвэрийг зөвшөөрөхгүй бол ${body.term.within} дотор шүүхэд хандах ёстой. Энэ бичгийн хариуг хүлээж, тэр хугацаагаа бүү алдаарай.`, law: body.after }]
      : [];
