import { addDefs, hasDef } from "@/lib/bichuuleh/defs";
import type { ContractDef, DraftType } from "@/lib/bichuuleh/types";

/**
 * Хөтөч дээр: сонгосон төрлийн тодорхойлолтыг бүлгээр нь татна. Бүх төрлийг нэг дор татвал 5 МБ (шахсан 1,15 МБ) болдог байсан.
 * Татаж дууссаны дараа contractDef(t), buildContract зэрэг нь шууд ажиллана. Сервер үүнийг хэрэглэхгүй: registry.ts бүгдийг бүртгэдэг.
 */
const GROUPS = {
  loan: () => import("@/lib/bichuuleh/contracts/loan").then((m) => [m.loan]),
  rental: () => import("@/lib/bichuuleh/contracts/rental").then((m) => [m.rental]),
  vehicle: () => import("@/lib/bichuuleh/contracts/vehicle").then((m) => [m.vehicle]),
  work: () => import("@/lib/bichuuleh/contracts/work").then((m) => [m.work]),
  sell: () => import("@/lib/bichuuleh/contracts/sell").then((m) => m.sell),
  rent: () => import("@/lib/bichuuleh/contracts/rent").then((m) => m.rent),
  labour: () => import("@/lib/bichuuleh/contracts/labour").then((m) => m.labour),
  service: () => import("@/lib/bichuuleh/contracts/service").then((m) => m.service),
  agency: () => import("@/lib/bichuuleh/contracts/agency").then((m) => m.agency),
  debt: () => import("@/lib/bichuuleh/contracts/debt").then((m) => m.debt),
  business: () => import("@/lib/bichuuleh/contracts/business").then((m) => m.business),
  family: () => import("@/lib/bichuuleh/contracts/family").then((m) => m.family),
  change: () => import("@/lib/bichuuleh/contracts/change").then((m) => m.change),
  claim: () => import("@/lib/bichuuleh/papers/claim").then((m) => [m.claim]),
  demand: () => import("@/lib/bichuuleh/papers/demand").then((m) => [m.demand]),
  complaint: () => import("@/lib/bichuuleh/papers/complaint").then((m) => [m.complaint]),
  petition: () => import("@/lib/bichuuleh/papers/petition").then((m) => [m.petition]),
  reply: () => import("@/lib/bichuuleh/papers/reply").then((m) => [m.reply]),
  appeal: () => import("@/lib/bichuuleh/papers/appeal").then((m) => [m.appeal]),
  poa: () => import("@/lib/bichuuleh/papers/poa").then((m) => [m.poa]),
  will: () => import("@/lib/bichuuleh/papers/will").then((m) => [m.will]),
  notice: () => import("@/lib/bichuuleh/papers/notice").then((m) => [m.notice]),
  receipt: () => import("@/lib/bichuuleh/papers/receipt").then((m) => [m.receipt]),
  travel_consent: () => import("@/lib/bichuuleh/papers/travel-consent").then((m) => [m.travel_consent]),
  paper: () => import("@/lib/bichuuleh/papers/paper").then((m) => [m.paper]),
  free: () => import("@/lib/bichuuleh/free/def").then((m) => [m.free]),
} satisfies Record<string, () => Promise<ContractDef[]>>;
type Group = keyof typeof GROUPS;

const of = <T extends DraftType>(group: Group, ...types: T[]) => Object.fromEntries(types.map((t) => [t, group])) as Record<T, Group>;

/** Төрөл бүр аль бүлгийн файлд байгаа вэ. Шинэ төрөл энд нэмэгдээгүй бол төрлийн шалгалт (tsc), tests/bichuuleh/load.test.ts унана */
export const GROUP_OF: Record<DraftType, Group> = {
  loan: "loan",
  rental: "rental",
  vehicle: "vehicle",
  work: "work",
  ...of("sell", "sale", "preorder", "supply", "gift", "barter", "property", "landright", "bizsale"),
  ...of("rent", "lease", "sublease", "carrent", "equiprent", "landlease", "bizlease", "freeuse"),
  ...of("labour", "employment", "household", "herder", "apprentice", "hire", "liability", "training", "noncompete", "labour_supply", "collective"),
  ...of("service", "service", "construction", "design", "software", "storage", "transport", "tour"),
  ...of("agency", "broker", "mandate", "agent", "commission", "trust"),
  ...of("debt", "pledge", "surety", "repay", "debt_transfer", "assign", "netting"),
  ...of("business", "nda", "partnership", "mou", "founders", "shareholders", "shares", "invest", "franchise", "trademark", "copyright"),
  ...of("family", "marital", "divorce", "child_support", "division", "inheritance", "care"),
  ...of("change", "amend", "terminate", "settlement", "compensation", "general"),
  claim: "claim",
  demand: "demand",
  complaint: "complaint",
  petition: "petition",
  reply: "reply",
  appeal: "appeal",
  poa: "poa",
  will: "will",
  notice: "notice",
  receipt: "receipt",
  travel_consent: "travel_consent",
  paper: "paper",
  free: "free",
};

/** React-ийн `use()` шууд уншдаг талбаруудтай амлалт: дууссан бол хүлээлгэхгүй */
type Tracked = Promise<void> & { status?: "pending" | "fulfilled" | "rejected"; value?: undefined; reason?: unknown };
const READY: Tracked = Object.assign(Promise.resolve(), { status: "fulfilled" as const, value: undefined });

const loading = new Map<Group, Tracked>();

/**
 * Тухайн төрлийн тодорхойлолтыг татаж бүртгэнэ. Нэг бүлгийг нэг л удаа; сүлжээ тасарвал дараагийн дуудалт дахин оролдоно.
 * Компонент дотор `use(loadDef(type))` гэж ҮРГЭЛЖ дуудна (нөхцөлтэйгөөр биш): бэлэн бол шууд өнгөрнө. Нөхцөлтэй дуудвал
 * React хүлээсний дараа дахин зурахдаа `use`-гүй замаар орж, hook-ууд нь зөрдөг (React алдаа 467).
 */
export function loadDef(t: DraftType | null): Promise<void> {
  if (!t || hasDef(t)) return READY;
  const g = GROUP_OF[t];
  const was = loading.get(g);
  if (was) return was;
  const p: Tracked = GROUPS[g]().then(addDefs);
  p.status = "pending";
  p.then(
    () => {
      p.status = "fulfilled";
      p.value = undefined;
    },
    (e: unknown) => {
      p.status = "rejected";
      p.reason = e;
      loading.delete(g);
    },
  );
  loading.set(g, p);
  return p;
}

/** Татагдсан уу */
export const defReady = (t: DraftType): boolean => hasDef(t);
