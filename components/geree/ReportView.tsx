import { isRuleReport, type AnyReport } from "@/lib/geree/check/types";
import type { TranscriptPage } from "@/lib/geree/types";
import { FirstReport } from "./report/FirstReport";
import type { OnFix } from "./report/Fix";
import { RuleReport } from "./report/RuleReport";

/** Гэрээ шалгасан тайлан: тогтсон дүрмээр гарсан шинэ хэлбэр, эсвэл хуучин линкээр нээгдсэн AI-ийн тайлан */
export function ReportView({ report, ...rest }: { report: AnyReport; transcript: TranscriptPage[] | null; typeLabel: string; date?: string; pages?: number; switches?: number; onFix?: OnFix }) {
  return isRuleReport(report) ? <RuleReport report={report} {...rest} /> : <FirstReport report={report} {...rest} />;
}
