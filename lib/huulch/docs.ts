import { isWork, type AnyReport, type CheckReport } from "@/lib/geree/check/types";
import { checkLabel } from "@/lib/geree/context";
import type { GereeStore } from "@/lib/geree/store";
import type { TranscriptPage, VerifiedLawRef } from "@/lib/geree/types";
import type { GomdolStore } from "@/lib/gomdol/store";
import { isV2Input, isV2Result, isV3Input, isV3Result } from "@/lib/gomdol/types";
import type { ComplaintInputV2 } from "@/lib/gomdol/v2/input";
import type { ComplaintResultV2 } from "@/lib/gomdol/v2/types";
import type { ComplaintInputV3 } from "@/lib/gomdol/v3/types";
import type { ReviewKind } from "@/lib/huulch/store";

/** Хуульчид харагдах бичиг. Хэрэглэгчийн маягтад бичдэг нэр, регистр, хаяг серверт байхгүй тул энд ч байхгүй */
export type LawyerDoc =
  | { kind: "geree"; typeLabel: string; report: AnyReport; transcript: TranscriptPage[] | null; pages: number; date: Date }
  | { kind: "gomdol"; result: ComplaintResultV2; input: ComplaintInputV2; transcript: TranscriptPage[] | null; date: Date }
  /** Бэлэн заалтаас угсардаг багц */
  | { kind: "flow"; input: ComplaintInputV3; laws: Record<string, VerifiedLawRef>; contract?: CheckReport; pages: number; transcript: TranscriptPage[] | null; date: Date };

export function lawyerDocs(geree: GereeStore, gomdol: GomdolStore) {
  return {
    async doc(kind: ReviewKind, refId: string): Promise<LawyerDoc | null> {
      if (kind === "geree") {
        const c = await geree.getById(refId);
        if (!c?.report || isWork(c.report) || c.status !== "DONE" || c.refundedAt) return null;
        return { kind, typeLabel: checkLabel(c), report: c.report, transcript: c.transcript, pages: c.pageCount, date: c.doneAt ?? c.createdAt };
      }
      const c = await gomdol.getById(refId);
      if (!c?.result || !c.input || c.status !== "DONE" || c.refundedAt) return null;
      const date = c.doneAt ?? c.createdAt;
      if (isV3Result(c.result) && isV3Input(c.input)) return { kind: "flow", input: c.input, laws: c.result.laws, contract: c.result.contract, pages: c.pageCount, transcript: c.result.contract ? c.transcript : null, date };
      return isV2Result(c.result) && isV2Input(c.input) ? { kind, result: c.result, input: c.input, transcript: c.transcript, date } : null;
    },
    async gone(kind: ReviewKind, refId: string): Promise<boolean> {
      const c = kind === "geree" ? await geree.getById(refId) : await gomdol.getById(refId);
      return !c || c.status === "DELETED";
    },
  };
}
