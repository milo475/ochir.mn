import { STATE } from "@/lib/bichuuleh/papers/kinds/admin";
import { ART } from "@/lib/bichuuleh/papers/kinds/art";
import { BANK } from "@/lib/bichuuleh/papers/kinds/bank";
import { BUY } from "@/lib/bichuuleh/papers/kinds/buy";
import { CALLS } from "@/lib/bichuuleh/papers/kinds/calls";
import { CARD } from "@/lib/bichuuleh/papers/kinds/card";
import { CARRY } from "@/lib/bichuuleh/papers/kinds/carry";
import { DEAL } from "@/lib/bichuuleh/papers/kinds/deal";
import { EVICT } from "@/lib/bichuuleh/papers/kinds/evict";
import { FACE } from "@/lib/bichuuleh/papers/kinds/face";
import { CUSTODY, DIVORCE, INHERIT, SUPPORT } from "@/lib/bichuuleh/papers/kinds/family";
import { FIRM } from "@/lib/bichuuleh/papers/kinds/firm";
import { DAMAGE, HONOUR, INJURY, THING } from "@/lib/bichuuleh/papers/kinds/harm";
import { HEALTH } from "@/lib/bichuuleh/papers/kinds/health";
import { HOA } from "@/lib/bichuuleh/papers/kinds/hoa";
import { INSURE } from "@/lib/bichuuleh/papers/kinds/insure";
import type { Kind } from "@/lib/bichuuleh/papers/kinds/kind";
import { LABOUR } from "@/lib/bichuuleh/papers/kinds/labour";
import { MATE } from "@/lib/bichuuleh/papers/kinds/mate";
import { LOAN, MISTAKE, REFUND, UNPAID } from "@/lib/bichuuleh/papers/kinds/money";
import { NEAR } from "@/lib/bichuuleh/papers/kinds/near";
import { NET } from "@/lib/bichuuleh/papers/kinds/net";
import { OTHER } from "@/lib/bichuuleh/papers/kinds/other";
import { OVER } from "@/lib/bichuuleh/papers/kinds/over";
import { PAWN } from "@/lib/bichuuleh/papers/kinds/pawn";
import { RENT } from "@/lib/bichuuleh/papers/kinds/rent";
import { SPLIT } from "@/lib/bichuuleh/papers/kinds/split";
import { SURETY } from "@/lib/bichuuleh/papers/kinds/surety";
import { VOID } from "@/lib/bichuuleh/papers/kinds/void";

/** Маргааны бүх төрөл, маягтад харагдах дарааллаар: хүмүүс хамгийн их хайдаг нь эхэнд */
export const KINDS: readonly Kind[] = [
  ...[LOAN, UNPAID, REFUND, MISTAKE, BANK, PAWN, CALLS, SURETY, CARD, OVER],
  ...[NET, INSURE, CARRY, BUY, DEAL],
  ...[EVICT, RENT, SPLIT, NEAR, HOA],
  LABOUR,
  ...[DAMAGE, INJURY, THING, HEALTH, FACE, ART],
  ...[DIVORCE, SUPPORT, CUSTODY, INHERIT],
  ...[MATE, FIRM],
  ...[VOID, HONOUR, STATE, OTHER],
];
/** Шаардах бичиг хийж болох төрлүүд: шүүхээс өөр хүн шийдэж чадна */
export const LETTER_KINDS: readonly Kind[] = KINDS.filter((k) => !k.courtOnly);
