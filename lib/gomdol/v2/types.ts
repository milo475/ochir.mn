import type { VerifiedLawRef } from "@/lib/geree/types";
import type { DocTitle, EscalationPoint, LegalPoint } from "@/lib/gomdol/types";
import type { District } from "@/lib/gomdol/v2/courts";

/** Код сонгосон процессын заалт (AI биш): хаана өгөх, нэхэмжлэлийн бүрдэл, татгалзах үндэслэл, тусгай журам, хөдөлмөрийн маргаан */
export type ProcedureKey = "where" | "contents" | "refuse" | "simple" | "labor";
export interface ProcedurePoint {
  key: ProcedureKey;
  law: VerifiedLawRef;
}

export interface ComplaintResultV2 {
  version: 2;
  /** court — шүүхийн нэхэмжлэл; labor — хөдөлмөрийн маргаан таслах комисс/гурван талт хороонд өргөдөл */
  kind: "court" | "labor";
  summary: string;
  keyPoints: string[];
  timeline: { date: string; text: string }[];
  facts: string[];
  legal: LegalPoint[];
  procedure: ProcedurePoint[];
  letter: { docTitle: DocTitle; addressee: string; subject: string; demands: string[]; deadlineDays: number };
  claim: {
    subject: string;
    demands: string[];
    /** Нэхэмжлэлийн үнэ (63.1.1, 63.1.3) — мөнгөн шаардлагын нийлбэр */
    valueMnt: number | null;
    /** Улсын тэмдэгтийн хураамжийн тооцоо (7.1.1) — labor эсвэл мөнгөн дүнгүй бол null */
    feeMnt: number | null;
    /** Мөнгөн бус шаардлага (солиулах, засуулах …) байгаа эсэх — хураамжийг шүүх тогтооно */
    nonMoney: boolean;
  };
  district: District;
  courts: { civil: string; simplified: string | null } | null;
  evidence: { have: { item: string; proves: string }[]; missing: { item: string; where: string }[] };
  attachments: string[];
  escalation: EscalationPoint[];
  followUps: string[];
  missingInfo: string[];
  dropped: { lawRefs: number; legal: number; escalation: number; numbers: number; sentences: number; followUps: number; evidence: number };
}
