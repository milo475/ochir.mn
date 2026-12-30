import { CONTRACT_GROUPS } from "@/lib/bichuuleh/free/options";
import { CONTRACT_TYPE_LABEL, CONTRACT_TYPES, type ContractType } from "@/lib/geree/types";
import { loose, type PickOption } from "@/lib/pick";

/**
 * «Гэрээ шалгах»-ын жагсаалт: бичүүлж болох бүх гэрээ + зөвхөн байгууллага бэлддэг гэрээ (банк, даатгал, оператор).
 * `type` — шалгах жагсаалт, тогтсон зүйлс нь яг таардаг төрөл. Таардаггүйг «other» болгоно: тэр үед сайн загвар бүх хуулиас сонгодог.
 */
export interface CheckOption extends PickOption {
  type: ContractType;
}

const BASE: Record<string, ContractType> = {
  "Байр, газар худалдах гэрээ": "property",
  "Оффис, дэлгүүр түрээслэх гэрээ": "rental",
  "Дамжуулан түрээслэх гэрээ": "rental",
  "Ажилд авах гэрээ": "employment",
  "Туршилтын хугацаатай хөдөлмөрийн гэрээ": "employment",
  "Цагийн ажлын гэрээ": "employment",
  "Зайнаас ажиллах гэрээ": "employment",
  "Малчин ажиллуулах гэрээ": "employment",
  "Гэрийн үйлчлэгч, хүүхэд асрагчийн гэрээ": "employment",
  "Барилга, засварын гэрээ": "work",
  "Зураг төсөл хийлгэх гэрээ": "work",
  "Веб, программ хийлгэх гэрээ": "work",
  "Сургалтын гэрээ": "service",
  "Аяллын гэрээ": "service",
};

const o = (label: string, type: ContractType, also?: string): CheckOption => ({ label, type, ...(also ? { also } : {}) });
const ORG: { title: string; options: readonly CheckOption[] } = {
  title: "Банк, даатгал, бусад байгууллагын гэрээ",
  options: [
    o("Банкны зээлийн гэрээ", "loan", "цалингийн хэрэглээний бизнесийн"),
    o("Орон сууцны зээлийн гэрээ", "loan", "ипотек моргейж байр"),
    o("ББСБ, онлайн зээлийн гэрээ", "loan", "банк бус апп аппликейшн хадгаламж зээлийн хоршоо"),
    o("Ломбардын гэрээ", "loan", "барьцаалан зээлдүүлэх"),
    o("Лизингийн гэрээ", "other", "машин тоног төхөөрөмж санхүүгийн түрээс"),
    o("Хадгаламж, дансны гэрээ", "other", "банк карт кредит"),
    o("Машины даатгалын гэрээ", "insurance", "жолоочийн хариуцлагын автомашин"),
    o("Эрүүл мэнд, амь насны даатгалын гэрээ", "insurance", "гэнэтийн осол аялал"),
    o("Эд хөрөнгийн даатгалын гэрээ", "insurance", "байр орон сууц гал"),
    o("Утас, интернэтийн гэрээ", "telecom", "үүрэн холбоо оператор кабель телевиз дугаар"),
    o("Гишүүнчлэлийн гэрээ", "service", "фитнес спорт клуб заал"),
    o("Цэцэрлэг, сургуулийн гэрээ", "service", "хувийн хүүхэд суралцагч"),
    o("Эмнэлэг, гоо сайхны үйлчилгээний гэрээ", "other", "мэс засал эмчилгээ шүд"),
    o("Гадаадад сургах, ажиллуулах зуучлалын гэрээ", "service", "виз агентлаг солонгос япон"),
    o("Автомашины зогсоол, гараашийн гэрээ", "other", "гараж түрээс"),
    o("Орон сууцны ашиглалт, СӨХ-ийн гэрээ", "other", "сөх сууц өмчлөгчдийн холбоо цэвэрлэгээ"),
    o("Цахилгаан, дулаан, усны гэрээ", "other", "хангагч хэрэглэгч ус суваг"),
    o("Тендер, төрийн худалдан авах гэрээ", "other", "тендерийн захиалагч гүйцэтгэгч улс орон нутгийн"),
    o("Газар эзэмшүүлэх, ашиглуулах гэрээ", "other", "газрын алба захиргаа"),
    o("Уул уурхай, нөхөн сэргээлтийн гэрээ", "other", "ашигт малтмал орон нутаг"),
    o("Апп, сайтын үйлчилгээний нөхцөл", "other", "онлайн платформ нууцлал"),
  ],
};

export const CHECK_GROUPS: readonly { title: string; options: readonly CheckOption[] }[] = [
  ORG,
  ...CONTRACT_GROUPS.map((g) => ({ title: g.title, options: g.options.map((x) => ({ label: x.label, type: BASE[x.label] ?? ("other" as const), ...(x.also ? { also: x.also } : {}) })) })),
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
