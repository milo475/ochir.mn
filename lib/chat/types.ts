import type { VerifiedLawRef } from "@/lib/geree/types";

export const QUESTION_MIN = 5;
export const QUESTION_MAX = 1500;

/** Манай аль үйлчилгээ дараагийн алхамд нь тохирох */
export const OFFERS = ["none", "check_contract", "write_contract", "complaint_signed", "complaint"] as const;
export type Offer = (typeof OFFERS)[number];

export interface ChatAnswer {
  /** law — тулгагдсан ишлэлтэй; advice — ишлэлгүй, практик зөвлөмж; no_law — энэ сэдвийн хууль санд алга; off_topic — хуулийн асуулт биш */
  kind: "law" | "advice" | "no_law" | "off_topic";
  text: string;
  steps: string[];
  /** Хариуг нарийвчлахад хэрэгтэй асуулт */
  ask: string;
  offer: Offer;
  law: VerifiedLawRef[];
}

export interface ChatTurn {
  question: string;
  answer: ChatAnswer;
}
