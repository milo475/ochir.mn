import { LETTER_KINDS } from "@/lib/bichuuleh/papers/kinds";
import type { Answers } from "@/lib/bichuuleh/types";
import type { ComplaintType } from "@/lib/gomdol/types";
import { PROBLEM_GROUPS, PROBLEM_OPTIONS } from "@/lib/gomdol/v2/options";
import { loose, overlap } from "@/lib/pick";

/**
 * Жагсаалтын асуудал → маргааны төрөл (lib/bichuuleh/papers/kinds) ба нэрнээсээ аль хэдийн тодорхой хариулт. AI ангилахгүй: хүн өөрөө
 * сонгоно. Нэр бүр энд байгаа, хариулт бүр маягтад байгаа сонголттой яг таарахыг tests/gomdol/v3/problems.test.ts шалгана.
 */
export interface Problem {
  kind: string;
  answers?: Answers;
}
/** Жагсаалтын аль нь ч биш */
export const ELSE = "else";

const [GOODS, JOB, SERVICE, DEPOSIT] = ["Бараа, эд зүйл", "Ажил, засвар", "Үйлчилгээ, сургалт, аялал", "Байр, машины барьцаа мөнгө"];
const BROKEN = { refFor: GOODS!, refThing: "Бараа гэмтэлтэй, тохирсноосоо өөр" };
const of = (kind: string, answers?: Answers): Problem => (answers ? { kind, answers } : { kind });
const service = of("ref", { refFor: SERVICE! });
const work = of("ref", { refFor: JOB! });

const PROBLEMS: Record<string, Problem> = {
  "Гэмтэлтэй, чанаргүй бараа": of("ref", BROKEN),
  "Барааг буцааж авахгүй, солихгүй байна": of("ref", BROKEN),
  "Захиалсан бараа ирээгүй": of("ref", { refFor: GOODS!, refThing: "Барааг өгөөгүй" }),
  "Зарласнаас өөр, хуурамч бараа": of("ref", BROKEN),
  "Баталгаат засвар хийж өгөхгүй байна": of("ref", { ...BROKEN, refWant: "Үнэгүй засуулах" }),
  "Хугацаа дууссан, муудсан хүнс": of("ref", BROKEN),
  "Илүү үнэ бодсон, үнэ зөрсөн": of("over"),

  "Сургалтын мөнгөө буцааж авах": service,
  "Аялал цуцлагдсан, амласнаас өөр байсан": service,
  "Виз, гадаад ажил, сургуулийн зуучлагч": service,
  "Гоо сайхны үйлчилгээний муу үр дүн": of("ref", { refFor: SERVICE!, refJob: "Муу, алдаатай хийсэн" }),
  "Фитнес, гишүүнчлэлийн мөнгө": service,
  "Хурим, арга хэмжээ, зураг авалт": service,
  "Зочид буудал, амралтын газар": service,
  "Цэцэрлэг, хувийн сургууль": service,
  "Нислэг хойшилсон, тээш алдагдсан": of("carry", { carryBy: "Нислэг" }),
  "Ачаа эвдэрсэн, алга болсон": of("carry", { carryBy: "Ачаа тээвэр, карго, хүргэлт" }),

  "Засвар дутуу, муу хийсэн": work,
  "Тавилга, хаалга, цонх хийлгэсэн": work,
  "Байшин, барилга бариулсан": work,
  "Машин засварын газартай маргаан": work,
  "Веб, программ, дизайн хийлгэсэн": work,
  "Хийсэн ажлынхаа хөлсийг авч чадахгүй байна": of("owed", { owedFor: "Хийж өгсөн ажил" }),

  "Түрээсийн барьцаагаа буцааж авах": of("ref", { refFor: DEPOSIT! }),
  "Түрээслүүлэгч намайг гаргах гэж байна": of("evict"),
  "Түрээслэгч мөнгөө төлөхгүй, гарахгүй байна": of("rent", { rentIn: "Байрандаа байгаа хэвээр" }),
  "Захиалсан байр хугацаандаа ороогүй": of("buy", { buyWhat: "Баригдаж байхад нь захиалсан байр", buyWrongNew: "Хугацаандаа хүлээлгэж өгөөгүй" }),
  "Худалдаж авсан байр доголдолтой": of("buy", { buyWhat: "Бэлэн орон сууц, байшин", buyWrong: "Доголдолтой байна" }),
  "Худалдаж авсан машин доголдолтой": of("buy", { buyWhat: "Машин", buyWrongCar: "Доголдолтой байна" }),
  "Газар худалдаж авсантай холбоотой маргаан": of("buy", { buyWhat: "Газар" }),
  "Дээд айлаас ус алдсан": of("harm", { harmHow: "Ус алдсан, гал гарсан" }),
  "Хөршийн чимээ, саад": of("near", { nearWhat: "Чимээ, утаа, үнэр, ус, амьтан саад болж байна" }),
  "СӨХ-тэй маргаан": of("hoa"),
  "Газрын зааг, хашааны маргаан": of("near", { nearWhat: "Газрын зааг, хашаагаар маргаж байна" }),
  "Дундын байр, эд хөрөнгө хуваах": of("split"),

  "Цалингаа аваагүй": of("job", { jobWants: "Аваагүй цалин" }),
  "Ажлаас үндэслэлгүй халсан": of("job", { jobWants: "Ажилдаа эргэж орох" }),
  "Илүү цаг, амралтын өдрийн хөлс": of("job", { jobWants: "Илүү цаг, шөнө, амралтын өдрийн нэмэгдэл" }),
  "Ээлжийн амралт, олговор": of("job"),
  "Цалингаас суутгасан, торгосон": of("job", { jobWants: "Цалингаас суутгасан мөнгө" }),
  "Гэрээгүй ажиллуулсан": of("job", { jobWants: "Гэрээ хийлгэх, ажилласнаа тогтоолгох", jobPaper: "Бичгээр гэрээ хийгээгүй" }),
  "Нийгмийн даатгал төлөөгүй ажил олгогч": of("job", { jobWants: "Нийгмийн даатгалын шимтгэл төлүүлэх" }),
  "Жирэмсэн, хүүхэд асрах чөлөөтэй үеийн маргаан": of("job"),
  "Үйлдвэрлэлийн осол, гэмтэл": of("job", { jobWants: "Ажил дээр гэмтсэний нөхөн төлбөр" }),
  "Ажлын байрны дарамт, ялгаварлал": of("job", { jobWants: "Дарамт, ялгаварлалыг зогсоолгох" }),
  "Гэрээт, фриланс ажлын хөлс": of("owed", { owedFor: "Хийж өгсөн ажил" }),

  "Хүнд зээлсэн мөнгөө буцааж авах": of("lent"),
  "Банк, ББСБ-ын хүү, шимтгэл, торгууль": of("bank"),
  "Онлайн зээлийн дарамт, илүү төлбөр": of("bank", { bankWho: "ББСБ, онлайн зээлийн апп", bankWrong: "Илүү хүү, шимтгэл, торгууль авсан, нэхэж байна" }),
  "Ломбардын барьцааны маргаан": of("pawn"),
  "Өр барагдуулагчийн дарамт": of("calls"),
  "Батлан даагчаас мөнгө нэхэж байна": of("surety", { suretySide: "Надаас бусдын өрийг нэхэж байна" }),
  "Андуурч шилжүүлсэн мөнгөө авах": of("sent"),
  "Данс, картаас зөвшөөрөлгүй гүйлгээ": of("card"),
  "Зарсан барааныхаа мөнгийг авч чадахгүй байна": of("owed", { owedFor: "Зарсан бараа, эд зүйл" }),
  "Урьдчилгаагаа буцааж авах": of("deal", { dealWant: "Гэрээг цуцалж, өгснөө буцааж авахыг", dealGave: "Мөнгө, урьдчилгаа" }),

  "Даатгал нөхөн төлбөр өгөхгүй байна": of("insure"),
  "Нөхөн төлбөрийг бага тогтоосон": of("insure", { insureWhat: "Нөхөн төлбөрийг бага тогтоосон" }),
  "Интернэт, утас тасалддаг, удаан": of("net", { netCase: "Үйлчилгээ тасалддаг, удаан, муу ажиллаж байна" }),
  "Утас, интернэтийн илүү төлбөр": of("net", { netCase: "Илүү, үндэслэлгүй төлбөр бодсон" }),
  "Интернэт, кабелийн гэрээгээ цуцлуулах": of("net", { netCase: "Гэрээ цуцлахгүй, эсвэл торгууль нэхэж байна" }),

  "Авто ослын хохирлоо авах": of("harm", { harmHow: "Машин мөргөсөн" }),
  "Эд хөрөнгийг минь эвдсэн, гэмтээсэн": of("harm", { harmHow: "Эвдсэн, гэмтээсэн, устгасан" }),
  "Нохой хазсан, мал хохирол учруулсан": of("hurt", { hurtHow: "Нохой хазсан, мал, амьтнаас болсон" }),
  "Эмчилгээний алдаа, эмнэлэгтэй маргаан": of("health"),
  "Биед учирсан хохирол": of("hurt"),
  "Нэр төрийг минь гутаасан": of("name", { nameWhat: "Худал мэдээ, гүтгэлэг" }),
  "Зураг, хувийн мэдээллийг минь зөвшөөрөлгүй ашигласан": of("face"),
  "Зохиогчийн эрх, бүтээлээ хамгаалах": of("art"),

  "Нөгөө тал гэрээгээ биелүүлэхгүй байна": of("deal", { dealWant: "Гэрээгээ биелүүлэхийг" }),
  "Гэрээ цуцлах, мөнгөө буцааж авах": of("deal", { dealWant: "Гэрээг цуцалж, өгснөө буцааж авахыг" }),
  "Хамтрагчтайгаа ашиг, хувь хуваах": of("mate"),
  "Компанийн хувьцаа эзэмшигчдийн маргаан": of("firm"),
  "Франчайз, борлуулалтын эрхийн маргаан": of("deal"),
  "Нийлүүлэгч бараагаа өгөхгүй байна": of("deal", { dealFor: "Надад бараа нийлүүлэх гэрээ" }),
};

const BY_NAME = new Map(PROBLEM_OPTIONS.map((o) => [loose(o.label), { label: o.label, ...(PROBLEMS[o.label] ?? of(ELSE)) }]));
/** Жагсаалтын нэртэй яг таарвал төрөл, хариулт нь; өөрийнх нь үг бол null */
export const problemOf = (name: string): (Problem & { label: string }) | null => BY_NAME.get(loose(name)) ?? null;

// ───────────────────────── Том товчнууд ─────────────────────────

const group = (title: string): string[] => PROBLEM_GROUPS.find((g) => g.title === title)!.options.map((o) => o.label);
const typed = (type: ComplaintType): string[] => PROBLEM_OPTIONS.filter((o) => o.type === type).map((o) => o.label);
const CARDS: Record<ComplaintType, readonly string[]> = {
  shop: group("Бараа, дэлгүүр, онлайн захиалга"),
  service: group("Үйлчилгээ, сургалт, аялал"),
  work: group("Засвар, барилга, захиалгат ажил"),
  employment: group("Ажил, цалин").filter((x) => PROBLEMS[x]?.kind === "job"),
  rental: [...typed("rental"), "Түрээслэгч мөнгөө төлөхгүй, гарахгүй байна"],
  loan: group("Зээл, өр, мөнгө"),
  insurance: typed("insurance"),
  telecom: typed("telecom"),
  purchase: typed("purchase"),
  other: [],
};
/** Товчны доторх асуудлууд */
export const problemsIn = (card: ComplaintType): readonly string[] => CARDS[card];
/** Товчны бүх асуудал нэг төрлийнх бол түүнийг нь: «яг юу болсон бэ» гэж дахин асуухгүй, төрлийн асуултууд өөрсдөө тодруулна */
export function kindIn(card: ComplaintType): string | null {
  const kinds = new Set(CARDS[card].map((x) => PROBLEMS[x]!.kind));
  return kinds.size === 1 ? [...kinds][0]! : null;
}

/** Өөрийн үгээр бичсэн асуудалд ойр төрлүүд, үг нь хэд давхцаж байгаагаар. Сонголт нь хүнийх */
export function likely(name: string): string[] {
  const score = new Map<string, number>();
  const add = (kind: string, n: number) => n && kind !== ELSE && score.set(kind, Math.max(score.get(kind) ?? 0, n));
  for (const o of PROBLEM_OPTIONS) add(problemOf(o.label)!.kind, overlap(name, `${o.label} ${o.also ?? ""}`));
  for (const k of LETTER_KINDS) add(k.key, overlap(name, k.option));
  return [...score]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([kind]) => kind);
}
