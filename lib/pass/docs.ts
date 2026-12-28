import { DOC_BACK_DAYS } from "@/lib/pass/plans";
import type { PassStore } from "@/lib/pass/store";

/** Гэрээ шалгах, гэрээ бичүүлэх, гомдол бичих үйлчилгээ багцтай ингэж харилцана */
export interface PassDocs {
  /** Нэг бичгийг багцаас тооцно → багцын дугаар. Бичиг үлдээгүй бол null */
  take(accountId: string): Promise<string | null>;
  /** Бичиг эхлээгүй: зөвхөн тоог нь буцаана, хугацаа сунгахгүй */
  cancel(passId: string): Promise<void>;
  /** Бичиг гараагүй: багцад буцааж нэмж, ашиглах хугацаа үлдээнэ */
  back(passId: string): Promise<void>;
  /** «Буцаасныг болих»: дахин тооцно */
  again(passId: string): Promise<void>;
}

const DAY = 86_400_000;

export function passDocs(store: PassStore, now: () => Date): PassDocs {
  return {
    async take(accountId) {
      const at = now();
      for (const r of await store.listLive(accountId, at)) if (r.startsAt! <= at && (await store.takeDoc(r.id, false))) return r.id;
      return null;
    },
    cancel: (id) => store.giveBackDoc(id, null),
    back: (id) => store.giveBackDoc(id, new Date(now().getTime() + DOC_BACK_DAYS * DAY)),
    again: async (id) => void (await store.takeDoc(id, true)),
  };
}

interface DocRow {
  accountId: string | null;
  paidAt: Date | null;
  status: string;
}
/** ok — эхэлсэн (эсвэл төлбөр нь аль хэдийн орсон); none — багцад бичиг үлдээгүй */
export type Redeemed = "ok" | "none" | "not_found" | "bad_state";

/** Төлбөр хүлээж буй бичгийг багцаас эхлүүлнэ. `claim` — атомаар; өөр хүсэлт түрүүлсэн бол false, тэгвэл тооцсоноо буцаана */
export async function redeemDoc<C extends DocRow>(p: PassDocs | undefined, accountId: string, c: C | null, claim: (c: C, passId: string) => Promise<boolean>): Promise<Redeemed> {
  if (!c || (c.accountId && c.accountId !== accountId)) return "not_found";
  if (c.paidAt) return "ok";
  if (c.status !== "AWAITING_PAYMENT") return "bad_state";
  const passId = await p?.take(accountId);
  if (!p || !passId) return "none";
  let done = false;
  try {
    done = await claim(c, passId);
  } finally {
    if (!done) await p.cancel(passId);
  }
  return "ok";
}
