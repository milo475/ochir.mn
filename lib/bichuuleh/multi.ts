/** multi асуултын хариу: сонголтуудыг « | »-аар залгаж нэг мөр болгоно (санд, маягтад бүх хариу текст) */
export const NONE = "Байхгүй";
const SEP = " | ";

/** Хариуг сонголтуудад нь салгана; энгийн хариу бол нэг гишүүнтэй. «Байхгүй» — хоосон */
export const picked = (v: string | undefined): string[] => (v ? v.split(SEP).filter((x) => x && x !== NONE) : []);
/** Сонголтуудыг жагсаалтынх нь дарааллаар залгана */
export const joinPicked = (options: readonly string[], chosen: readonly string[]): string => options.filter((o) => o !== NONE && chosen.includes(o)).join(SEP) || NONE;
