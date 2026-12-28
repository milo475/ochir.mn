import type { VerifiedLawRef } from "@/lib/geree/types";

export const QUESTION_MIN = 1;
export const QUESTION_MAX = 1500;
/** AI-д өгөх өмнөх асуулт хариултын тоо */
export const HISTORY = 6;

/** Манай аль үйлчилгээ дараагийн алхамд нь тохирох */
export const OFFERS = ["none", "check_contract", "write_contract", "complaint_signed", "complaint"] as const;
export type Offer = (typeof OFFERS)[number];

export interface ChatAnswer {
  /** law — тулгагдсан ишлэлтэй; advice — ишлэлгүй, практик зөвлөмж; no_law — энэ сэдвийн хууль санд алга; talk — хуулийн бус энгийн яриа; off_topic — хуучин яриан дахь бэлэн хариу */
  kind: "law" | "advice" | "no_law" | "talk" | "off_topic";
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
