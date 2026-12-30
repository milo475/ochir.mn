import { DEMANDS_FOR, type ComplaintType, type Demand, type Door } from "@/lib/gomdol/types";
import { evidenceFor } from "@/lib/gomdol/v2/questions";

interface Typed {
  type: ComplaintType | null;
  /** Асуудлын нэр: жагсаалтаас сонгосон эсвэл өөрийнх нь бичсэн */
  name?: string;
  demands: Demand[];
  evidence: string[];
}

/** Төрөл солих: тухайн төрөлд байхгүй шаардлага, баримтыг хасна; бичсэн хариулт хэвээр */
export function withType<T extends Typed>(s: T, type: ComplaintType, door: Door, name?: string): T {
  const known = evidenceFor(type, door);
  return { ...s, type, name, demands: s.demands.filter((d) => DEMANDS_FOR[type].includes(d)), evidence: s.evidence.filter((e) => known.includes(e)) };
}

/**
 * Маягт нээгдэхэд хаанаас эхлэх: хөтөчид үлдсэн ноорог (`draft`) ба нүүрнээс сонгосон төрөл (`preset`).
 * Ноорогийг хэзээ ч хаяхгүй — өөр төрөл сонгосон бол зөвхөн төрөл нь солигдоно.
 */
export function startWizard<T extends Typed>(o: {
  draft: { step: number; state: T } | null;
  preset: ComplaintType | null;
  base: T;
  door: Door;
}): { state: T; step: number; restored: boolean } | null {
  const { draft, preset } = o;
  if (!draft) return preset ? { state: withType(o.base, preset, o.door), step: 1, restored: false } : null;
  if (!preset) return { ...draft, restored: true };
  if (draft.state.type === preset) return { state: draft.state, step: Math.max(1, draft.step), restored: true };
  return { state: withType(draft.state, preset, o.door), step: 1, restored: true };
}
