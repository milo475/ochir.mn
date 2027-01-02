import type { CheckCtx, Facts } from "@/lib/geree/check/types";

/**
 * Зуучлал, даалгавар, комисс, итгэмжлэн удирдах гэрээний нийтлэг хэсэг. Дөрвүүлэнд нь `a` — ажлаа, хөрөнгөө даатгаж байгаа тал,
 * `b` — түүний өмнөөс ажиллаж байгаа тал.
 */
export const giver = (c: CheckCtx) => c.me === "a";

/** Өөр сэдвийн заалтаас: «байр уу, зээл үү» гэх мэт */
export const says = (c: CheckCtx, topic: string, field: string, ...values: string[]) => c.found(topic).some((f) => f.is(field, ...values));

/** Тоо нь бичигдсэн бол утга, үгүй бол 0: зөвхөн «-аас их» гэж жиших дүрэмд */
export const over = (f: Facts, field: string) => f.num(field) ?? 0;
