import type { Answers } from "@/lib/bichuuleh/types";
import type { CheckReport } from "@/lib/geree/check/types";
import type { VerifiedLawRef } from "@/lib/geree/types";
import type { Door } from "@/lib/gomdol/types";

/** Серверт илгээдэг хариулт. Нөгөө тал, өөрийн нэр, хаяг, данс энд байхгүй: тэднийг хүн бичгээ авсны дараа төхөөрөмж дээрээ бөглөнө */
export interface ComplaintInputV3 {
  v: 3;
  door: Door;
  /** Маргааны төрөл (Kind.key): асуулт, хуулийн үндэслэл, гарах бичгүүд нь үүнээс */
  kind: string;
  /** Асуудлын нэр: жагсаалтаас сонгосон эсвэл өөрийнх нь бичсэн */
  name: string;
  answers: Answers;
  /** Юу болсон тухай хүний өөрийн үг; бичигт үгчлэн орно */
  situation: string;
}

/** Бичгүүдийг хариултаас нь хөтөчид угсардаг тул үр дүнд зөвхөн гарсан өдрийн хуулийн албан бичвэрүүд хадгалагдана */
export interface ComplaintResultV3 {
  version: 3;
  /** Эшлэл → legalinfo.mn-ийн бичвэр */
  laws: Record<string, VerifiedLawRef>;
  /** Гэрээ хийсэн маргаанд: гэрээг нь тогтсон дүрмээр шалгасан тайлан (lib/geree/check) */
  contract?: CheckReport;
}
