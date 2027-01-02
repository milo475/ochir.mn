import type { Ctx } from "@/lib/bichuuleh/kit/assemble";
import type { Said } from "@/lib/bichuuleh/kit/words";
import type { ClauseSource, PrivateField } from "@/lib/bichuuleh/types";

/** Хувь хүний эрхийн төрлүүдэд нийтлэг: эрүүл мэнд (health), зураг, мэдээлэл (face), бүтээл (art) */

/** Эрх нь зөрчигдсөн хүн: бичиг гаргагч өөрөө, эсвэл хүүхэд нь, талийгаач. `Said`-ийн хэрэгтэй хэлбэрүүд */
export type Whose = Pick<Said, "n" | "g" | "d" | "abl" | "N" | "G" | "D">;
export const CHILD: Whose = { n: "хүүхэд", g: "хүүхдийн", d: "хүүхдэд", abl: "хүүхдээс", N: "Хүүхэд", G: "Хүүхдийн", D: "Хүүхдэд" };
export const LATE: Whose = { n: "талийгаач", g: "талийгаачийн", d: "талийгаачид", abl: "талийгаачаас", N: "Талийгаач", G: "Талийгаачийн", D: "Талийгаачид" };

export const childField = (key: string): PrivateField => ({ key, label: "Хүүхдийн овог, нэр, төрсөн огноо", placeholder: "Болдын Тэмүүлэн, 2016-05-12" });
/** Хүүхдийн өмнөөс эцэг, эх, асран хамгаалагч нь шаардана (IH-16.2, 17.2, 18.3) */
export const childFact = (c: Ctx, key: string, me: Said, role: string): ClauseSource => ({ key: "kid", text: `${role} нь ${me.g} насанд хүрээгүй хүүхэд ${c.field(key)} бөгөөд ${me.n} түүнийг хууль ёсоор төлөөлж байна.` });
export const CHILD_LAW = ["16.2", "17.2", "18.3"];

export const GAVE_LETTER = { option: "Шаардаж өгсөн бичиг", text: "Шаардаж өгсөн бичиг, түүнийг хүргүүлсэн баримт" };
