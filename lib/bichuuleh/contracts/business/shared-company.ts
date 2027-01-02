import type { Extra } from "@/lib/bichuuleh/kit/parts";
import type { BuildContext } from "@/lib/bichuuleh/types";

/** ХХК-ийн гэрээнүүдэд нийтлэг: хэдэн хүн оролцох, хувь тооцох, хоёроос олон талд тохирсон заалтууд */

const ORDINALS = ["Нэгдүгээр", "Хоёрдугаар", "Гуравдугаар", "Дөрөвдүгээр", "Тавдугаар"] as const;
export const PEOPLE = ["Хоёулаа", "Гурвуулаа", "Дөрвүүлээ", "Тавуулаа"] as const;
export const MORE_THAN_TWO = PEOPLE.slice(1);
export const ALONE = "Ганцаараа";
export const MANY = "Зургаа ба түүнээс олон";

type Get = (id: string) => string | undefined;
/** «people» асуултын хариунаас: 2–5 */
export const peopleCount = (get: Get) => Math.max(0, PEOPLE.indexOf((get("people") ?? "") as (typeof PEOPLE)[number])) + 2;
/** «Нэгдүгээр үүсгэн байгуулагч» … — оролцогчдын тоогоор */
export const roleNames = (what: string, n: number): string[] => ORDINALS.slice(0, n).map((o) => `${o} ${what}`);
/** a, b-ээс гадна гарын үсэг зурах хүмүүс */
export const others = (what: string) => (c: BuildContext) => roleNames(what, peopleCount(c.get)).slice(2);
/** Хавсралтад бүх оролцогч гарын үсэг зурна */
export const everyone = (what: string, get: Get): string[] => ["a", "b", ...roleNames(what, peopleCount(get)).slice(2)];

/** Бүхлийн хэдэн хувь: яг хуваагдахгүй бол «ойролцоогоор 33,33» */
export const partOf = (part: number, whole: number): string => {
  const hundredths = (part * 10_000) / whole;
  return `${Number.isInteger(hundredths) ? "" : "ойролцоогоор "}${String(Math.round(hundredths) / 100).replace(".", ",")}`;
};

export const SECRET_ALL: Extra = {
  option: "Мэдсэн нууц, мэдээллийг бусдад хэлэхгүй",
  key: "secret",
  clause: () => "Талууд энэ гэрээг байгуулах, биелүүлэх явцад мэдсэн бусад талын болон Компанийн нууц мэдээллийг зөвшөөрөлгүйгээр гуравдагч этгээдэд задруулахгүй. Хуульд заасны дагуу эрх бүхий байгууллагад өгөх мэдээлэл үүнд хамаарахгүй.",
  law: ["189.1"],
  explain: () => "Ажлын явцад мэдсэн бусдынхаа болон компанийн нууцыг хэн ч зөвшөөрөлгүй гадагш хэлэхгүй.",
};
export const CONTACT_ALL: Extra = {
  option: "Хаяг, утас, данс өөрчлөгдвөл мэдэгдэнэ",
  key: "contact",
  clause: () => "Аль нэг тал хаяг, утас, дансны дугаараа өөрчилбөл бусад талд нэн даруй бичгээр, эсхүл мессежээр мэдэгдэнэ.",
  law: ["207.3"],
};
