import { CONTRACT_GROUPS } from "@/lib/bichuuleh/catalog";
import type { DraftType } from "@/lib/bichuuleh/types";
import type { CheckKey } from "@/lib/geree/check/kinds";
import { CONTRACT_TYPE_LABEL, CONTRACT_TYPES, type ContractType } from "@/lib/geree/types";
import { loose, type PickOption } from "@/lib/pick";

/**
 * «Гэрээ шалгах»-ын жагсаалт: бичүүлж болох бүх гэрээ + зөвхөн байгууллага бэлддэг гэрээ (банк, даатгал, оператор).
 * `type` — захиалга, статистикт хадгалах ерөнхий төрөл; `rules` — аль дүрмийн багцаар шалгах (lib/geree/check).
 */
export interface CheckOption extends PickOption {
  type: ContractType;
  rules: CheckKey;
}

/** Бичүүлдэг төрөл → ерөнхий төрөл. Энд байхгүй бол «other» */
const BASE: Partial<Record<DraftType, ContractType>> = {
  loan: "loan",
  vehicle: "vehicle",
  property: "property",
  rental: "rental",
  lease: "rental",
  sublease: "rental",
  employment: "employment",
  herder: "employment",
  household: "employment",
  work: "work",
  construction: "work",
  design: "work",
  software: "work",
  tour: "service",
};
/** Нэг төрлийн дотор нэрээрээ ялгардаг нь */
const BY_NAME: Record<string, ContractType> = { "Сургалтын гэрээ": "service" };
const RULES_BY_NAME: Record<string, CheckKey> = { "Сургалтын гэрээ": "school" };

/** Бичүүлдэг төрөл → шалгах дүрмийн багц */
const RULES: Partial<Record<DraftType, CheckKey>> = {
  loan: "loan",
  rental: "rental",
  vehicle: "vehicle",
  work: "work",
  property: "property",
  sale: "goods",
  preorder: "goods",
  supply: "supply",
  gift: "gift",
  barter: "barter",
  landright: "landright",
  bizsale: "bizsale",
  lease: "rental",
  sublease: "rental",
  carrent: "hire",
  equiprent: "hire",
  landlease: "landlease",
  bizlease: "bizlease",
  freeuse: "freeuse",
  employment: "employment",
  herder: "employment",
  household: "employment",
  apprentice: "apprentice",
  hire: "hirework",
  liability: "material",
  training: "training",
  noncompete: "noncompete",
  labour_supply: "staffing",
  collective: "collective",
  service: "service",
  construction: "work",
  design: "work",
  software: "work",
  transport: "transport",
  tour: "tour",
  storage: "storage",
  broker: "broker",
  mandate: "mandate",
  agent: "mandate",
  commission: "commission",
  trust: "trust",
  pledge: "pledge",
  surety: "surety",
  repay: "repay",
  netting: "repay",
  debt_transfer: "transfer",
  assign: "transfer",
  partnership: "partnership",
  mou: "partnership",
  invest: "invest",
  founders: "shareholders",
  shareholders: "shareholders",
  shares: "shares",
  franchise: "franchise",
  trademark: "licence",
  copyright: "licence",
  nda: "nda",
  marital: "marital",
  divorce: "divorce",
  child_support: "divorce",
  division: "division",
  inheritance: "division",
  care: "care",
  amend: "change",
  terminate: "change",
  settlement: "settlement",
  compensation: "settlement",
};

const o = (label: string, type: ContractType, rules: CheckKey, also?: string): CheckOption => ({ label, type, rules, ...(also ? { also } : {}) });
const ORG: { title: string; options: readonly CheckOption[] } = {
  title: "Банк, даатгал, бусад байгууллагын гэрээ",
  options: [
    o("Банкны зээлийн гэрээ", "loan", "loan", "цалингийн хэрэглээний бизнесийн"),
    o("Орон сууцны зээлийн гэрээ", "loan", "loan", "ипотек моргейж байр"),
    o("ББСБ, онлайн зээлийн гэрээ", "loan", "loan", "банк бус апп аппликейшн хадгаламж зээлийн хоршоо"),
    o("Ломбардын гэрээ", "loan", "pawn", "барьцаалан зээлдүүлэх"),
    o("Лизингийн гэрээ", "other", "leasing", "машин тоног төхөөрөмж санхүүгийн түрээс"),
    o("Хадгаламж, дансны гэрээ", "other", "account", "банк карт кредит"),
    o("Машины даатгалын гэрээ", "insurance", "insurance", "жолоочийн хариуцлагын автомашин"),
    o("Эрүүл мэнд, амь насны даатгалын гэрээ", "insurance", "insurance", "гэнэтийн осол аялал"),
    o("Эд хөрөнгийн даатгалын гэрээ", "insurance", "insurance", "байр орон сууц гал"),
    o("Утас, интернэтийн гэрээ", "telecom", "telecom", "үүрэн холбоо оператор кабель телевиз дугаар"),
    o("Гишүүнчлэлийн гэрээ", "service", "service", "фитнес спорт клуб заал"),
    o("Цэцэрлэг, сургуулийн гэрээ", "service", "school", "хувийн хүүхэд суралцагч"),
    o("Эмнэлэг, гоо сайхны үйлчилгээний гэрээ", "other", "clinic", "мэс засал эмчилгээ шүд"),
    o("Гадаадад сургах, ажиллуулах зуучлалын гэрээ", "service", "abroad", "виз агентлаг солонгос япон"),
    o("Автомашины зогсоол, гараашийн гэрээ", "other", "storage", "гараж түрээс"),
    o("Орон сууцны ашиглалт, СӨХ-ийн гэрээ", "other", "hoa", "сөх сууц өмчлөгчдийн холбоо цэвэрлэгээ"),
    o("Цахилгаан, дулаан, усны гэрээ", "other", "utility", "хангагч хэрэглэгч ус суваг"),
    o("Тендер, төрийн худалдан авах гэрээ", "other", "tender", "тендерийн захиалагч гүйцэтгэгч улс орон нутгийн"),
    o("Газар эзэмшүүлэх, ашиглуулах гэрээ", "other", "landstate", "газрын алба захиргаа"),
    o("Уул уурхай, нөхөн сэргээлтийн гэрээ", "other", "mining", "ашигт малтмал орон нутаг"),
    o("Апп, сайтын үйлчилгээний нөхцөл", "other", "app", "онлайн платформ нууцлал"),
  ],
};

export const CHECK_GROUPS: readonly { title: string; options: readonly CheckOption[] }[] = [
  ORG,
  ...CONTRACT_GROUPS.map((g) => ({ title: g.title, options: g.options.map((x) => ({ label: x.label, type: BY_NAME[x.label] ?? BASE[x.type] ?? ("other" as const), rules: RULES_BY_NAME[x.label] ?? RULES[x.type] ?? ("other" as const), ...(x.also ? { also: x.also } : {}) })) })),
];
export const CHECK_OPTIONS: readonly CheckOption[] = CHECK_GROUPS.flatMap((g) => g.options);

const HINT: Record<ContractType, string> = {
  apartment: "Баригдаж байгаа байр захиалах",
  property: "Байр, байшин, газар авах, зарах",
  rental: "Байр, өрөө түрээслэх",
  loan: "Банк, ББСБ, хувь хүний зээл",
  employment: "Ажилд орох, ажилтан авах",
  vehicle: "Машин авах, зарах",
  work: "Засвар, барилга, тавилга хийлгэх",
  service: "Сургалт, аялал, виз зуучлал",
  insurance: "Машин, эд хөрөнгө, эрүүл мэнд",
  telecom: "Утас, интернэт, кабель",
  other: "",
};
/** Шалгах жагсаалттай түгээмэл төрлүүд. «Бусад» гэж байхгүй: түүний оронд бүрэн жагсаалт, өөрөө бичих талбар бий */
export const CHECK_CARDS = CONTRACT_TYPES.filter((t) => t !== "other").map((t) => ({ key: t, label: CONTRACT_TYPE_LABEL[t], hint: HINT[t] }));

/** Өөрөө бичсэн нэр жагсаалтын нэртэй яг таарвал түүнийх нь төрөл; бусад нь «other» */
export function checkTypeOf(name: string): ContractType {
  const s = loose(name);
  return CHECK_OPTIONS.find((x) => loose(x.label) === s)?.type ?? CONTRACT_TYPES.find((t) => loose(CONTRACT_TYPE_LABEL[t]) === s) ?? "other";
}

/** Аль дүрмийн багцаар шалгах вэ: сонгосон нэрээр, эс бөгөөс ерөнхий төрлөөр */
export function checkRulesOf(type: ContractType, name?: string): CheckKey {
  const s = name ? loose(name) : "";
  return (s && CHECK_OPTIONS.find((x) => loose(x.label) === s)?.rules) || type;
}
