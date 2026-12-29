import { GENERAL } from "@/lib/geree/laws/selection";
import type { FreeForm } from "@/lib/bichuuleh/types";

/**
 * «Өөр гэрээ, бичиг»: дурын сэдвийн бичгийн төрлүүд.
 *  - `contract` — талууд хамт гарын үсэг зурна; `letter` — хаягласан бичиг, нэг хүн; `deed` — нэг хүний баримт (итгэмжлэл).
 *  - `always` — тухайн бичгийн хэлбэр, хугацааг тогтоосон зүйлс: AI-ийн сонголтоос гадна үргэлж өгнө. L — legalinfo.mn-ийн дугаар:
 *    L294 өргөдөл, гомдол; L11259 Захиргааны ерөнхий; L11703 Захиргааны хэрэг шүүхэд; L17438180618972 Гэр бүлийн хэрэг шүүхэд;
 *    L400 Нотариат; L515 Улсын тэмдэгтийн хураамж.
 */
export interface FreeKind {
  label: string;
  form: FreeForm;
  /** AI-ийн нэр тохирохгүй үед */
  title: string;
  /** Хүн юу бичих вэ */
  tell: string[];
  /** AI-д: энэ бичигт юу байх ёстой */
  guide: string;
  always: string[];
}

const ids = (code: string, ...n: (number | string)[]) => n.map((x) => `${code}-${x}`);
const PETITION = ids("L294", 5, 8, 9, 10, 11, 14, 16, 17);

export const FREE_KINDS: readonly FreeKind[] = [
  {
    label: "Гэрээ",
    form: "contract",
    title: "ГЭРЭЭ",
    tell: ["Юуны талаар гэрээ хийх гэж байгаа, та аль тал нь болох", "Хэн юу хийх, юу өгөх", "Үнэ, төлөх хугацаа, хэлбэр", "Эхлэх, дуусах өдөр", "Биелүүлэхгүй бол яахаар тохирсон"],
    guide:
      "A contract the parties sign together. Sections in the usual order: subject, rights and duties of each party, price and payment, term, liability, ending the contract. Write only the sections the agreement or the law fills. The software itself adds the last section (changes in writing, disputes, copies): do not write those.",
    always: [...GENERAL, ...ids("IH", 42, 43)],
  },
  {
    label: "Шүүхэд өгөх нэхэмжлэл",
    form: "letter",
    title: "НЭХЭМЖЛЭЛ",
    tell: ["Хэнийг шүүхэд өгөх гэж байгаа (хүн, компани, байгууллага), аль дүүрэг, аймагт байдаг", "Юу болсон, хэзээ", "Шүүхээр юу шийдүүлэхийг хүсэж байгаа, хэдэн төгрөг", "Ямар баримт байгаа", "Өмнө нь шаардаж, гомдол гаргаж байсан бол хариу нь"],
    guide:
      "A claim to a court. First what happened in date order, then why the law supports the claim, then exactly what the court is asked to decide, one demand per paragraph. It must contain what the provided procedural law requires of a claim. Take the procedure from the law that fits: civil, administrative (against an authority's act) or family.",
    always: [...ids("IHSH", 14, 15, 16, 61, 62, 63, 65), ...ids("L11703", 14, 52), ...ids("L17438180618972", 7, 8)],
  },
  {
    label: "Гомдол",
    form: "letter",
    title: "ГОМДОЛ",
    tell: ["Хэнд гомдол гаргах гэж байгаа (байгууллага, албан тушаалтан)", "Хэний, ямар шийдвэр, үйлдэлд гомдолтой байгаа", "Хэзээ болсон, хэзээ мэдсэн", "Юу хийлгэхийг хүсэж байгаа", "Ямар баримт байгаа"],
    guide: "A complaint to an authority, official or organisation about a decision, act or inaction, including a report of an offence or crime. What happened, what is wrong with it and why under the law, and what the recipient is asked to do.",
    always: [...PETITION, ...ids("L11259", 92, 93, 94)],
  },
  {
    label: "Өргөдөл, хүсэлт",
    form: "letter",
    title: "ӨРГӨДӨЛ",
    tell: ["Хаана, хэнд өгөх гэж байгаа", "Юу хүсэж байгаа", "Яагаад, ямар нөхцөл байдалтай байгаа", "Ямар баримт хавсаргах"],
    guide: "An application or request to an authority, employer, school or other organisation. Short: who asks for what, on what ground, what is attached.",
    always: PETITION,
  },
  {
    label: "Шаардах бичиг",
    form: "letter",
    title: "ШААРДЛАГА",
    tell: ["Хэнээс, юу шаардах гэж байгаа", "Ямар үүргээ биелүүлээгүй, хэзээ", "Дүн, хугацаа", "Биелүүлэхгүй бол яах гэж байгаа"],
    guide: "A demand to the other side to perform a duty before going to court. What was agreed or happened, what is owed and why, what must be done, by when, and what lawful step follows otherwise.",
    always: [...GENERAL],
  },
  {
    label: "Хариу тайлбар",
    form: "letter",
    title: "ХАРИУ ТАЙЛБАР",
    tell: ["Ямар нэхэмжлэл, шаардлага, гомдолд хариулах гэж байгаа, хэзээ гардаж авсан", "Нөгөө тал юу шаардсан", "Та юуг нь зөвшөөрч, юуг нь зөвшөөрөхгүй, яагаад", "Ямар баримт байгаа"],
    guide: "A written answer to a claim, demand or complaint against the person. Point by point: what is accepted, what is disputed and why, and what the recipient is asked to decide.",
    always: ids("IHSH", 72, 73),
  },
  {
    label: "Шүүхийн шийдвэрт гаргах гомдол",
    form: "letter",
    title: "ДАВЖ ЗААЛДАХ ГОМДОЛ",
    tell: ["Аль шүүхийн, хэзээний, ямар дугаартай шийдвэр", "Шийдвэрийг хэзээ гардаж авсан", "Шүүх юу гэж шийдсэн", "Юу нь буруу гэж үзэж байгаа", "Яаж өөрчлүүлэх гэж байгаа"],
    guide: "An appeal or cassation complaint against a court decision. Which decision, which part is disputed, why it is wrong under the law, and what the higher court is asked to do. Titles: ДАВЖ ЗААЛДАХ ГОМДОЛ, ХЯНАЛТЫН ГОМДОЛ or ГОМДОЛ, by the stage the person describes.",
    always: [...ids("IHSH", 120, 161, 162, 170, 172), ...ids("L11703", 114, 115, 123)],
  },
  {
    label: "Итгэмжлэл",
    form: "deed",
    title: "ИТГЭМЖЛЭЛ",
    tell: ["Хэнд итгэмжлэл олгож байгаа (ах, найз, өмгөөлөгч гэх мэт)", "Таны өмнөөс яг юу хийх эрхтэй байх", "Юу хийх эрхгүй байх", "Хэзээ хүртэл хүчинтэй байх"],
    guide: "A power of attorney signed only by the person. Exactly what the representative may do, what they may not do, whether they may pass the power on, and how long it is valid.",
    always: [...ids("IH", 62, 63, 64, 65, 66, 67, 70), "IHSH-36", "L400-41"],
  },
  {
    label: "Гэрээслэл",
    form: "deed",
    title: "ГЭРЭЭСЛЭЛ",
    tell: ["Юуг хэнд үлдээх гэж байгаа (хүү, охин, эхнэр гэх мэт)", "Өөр ямар өв залгамжлагч байгаа", "Нөхцөл, даалгавар байгаа эсэх"],
    guide: "A will. Who receives what property and any task given to an heir. It is only a text to bring to the person who must certify it: say in cautions what the law requires for a will to be valid.",
    always: [...ids("IH", 520, 521, 522, 523, 524, 525, 526, 528), "L400-40"],
  },
  {
    label: "Бусад бичиг",
    form: "letter",
    title: "БИЧИГ",
    tell: ["Ямар бичиг хэрэгтэй, хэнд өгөх", "Юу болсон, юу тохирсон", "Энэ бичгээр юунд хүрэхийг хүсэж байгаа"],
    guide: "Another legal document the person describes (a notice, consent, statement, minutes, internal rule and so on). Give it the title Mongolian practice uses.",
    always: [],
  },
];

export const freeKind = (label: string | undefined): FreeKind => FREE_KINDS.find((k) => k.label === label) ?? FREE_KINDS[FREE_KINDS.length - 1]!;
