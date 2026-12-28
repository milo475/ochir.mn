/** Бүртгэлд хадгалагддаг бичгийн төрөл = үйлчилгээ (хөтчид ч хэрэглэнэ) */
export const DOC_KINDS = ["geree", "gomdol", "bichuuleh"] as const;
export type DocKind = (typeof DOC_KINDS)[number];
/** Хуудасны зам: `${DOC_PATH[kind]}/${token}` */
export const DOC_PATH: Record<DocKind, string> = { geree: "/geree", gomdol: "/gomdol", bichuuleh: "/geree-bichuuleh" };
export const isDocKind = (v: unknown): v is DocKind => DOC_KINDS.includes(v as DocKind);
