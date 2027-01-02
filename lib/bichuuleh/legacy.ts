import { CATALOG, FROM_FREE, isPaper } from "@/lib/bichuuleh/catalog";
import type { DraftInput, DraftType } from "@/lib/bichuuleh/types";
import { cleanName, loose } from "@/lib/pick";

/** Хуучин «Өөр гэрээ, бичиг»-ийн төрөл, нэр → бэлэн загвартай төрөл. Нэр нь жагсаалтынхтай таарвал яг тэр нь */
export function typeOfFree(doc: string | undefined, name: string | undefined): DraftType {
  const said = loose(cleanName(name ?? ""));
  return (said && CATALOG.find((o) => loose(o.label) === said)?.type) || (FROM_FREE[doc ?? ""] ?? "general");
}

/** AI-аар бичүүлсэн бичгийг засахад: шинэ төрлийн маягт, хүний өөрийн үг нь хэвээр. Бусад нь өөрчлөгдөхгүй */
export function fromFree(input: DraftInput): DraftInput {
  if (input.type !== "free") return input;
  const type = typeOfFree(input.answers.doc, input.name);
  // Бэлэн асуулттай гэрээнд бүтэн тайлбар нь нэмэлт заалт болж орох ёсгүй
  const keep = isPaper(type) || type === "general";
  return { v: 1, type, answers: {}, ...(input.name ? { name: input.name } : {}), situation: keep ? input.situation : "" };
}
