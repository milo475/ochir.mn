import type { DocKind } from "@/lib/account/kinds";
import { TOKEN_RE, hashToken } from "@/lib/geree/token";

/** Бүртгэлээс нээсэн түр линк → бичиг, эзэн. Нэвтрэлт нь дууссан бол null */
export type KeyLookup = (kind: DocKind, tokenHash: string) => Promise<{ refId: string; accountId: string } | null>;

interface OwnedDoc {
  accountId: string | null;
  status: string;
}
interface DocStore<T> {
  getById(id: string): Promise<T | null>;
  getByTokenHash(tokenHash: string): Promise<T | null>;
}

/** Нууц линкээр бичгээ олно: захиалахад өгсөн линк, эсвэл бүртгэлээс нээсэн түр линк */
export async function findDoc<T extends OwnedDoc>(store: DocStore<T>, keys: KeyLookup | undefined, kind: DocKind, token: string): Promise<T | null> {
  if (!TOKEN_RE.test(token)) return null;
  const hash = hashToken(token);
  const own = await store.getByTokenHash(hash);
  if (own || !keys) return own;
  const k = await keys(kind, hash);
  const c = k && (await store.getById(k.refId));
  // Устгасны дараа эзэн нь арилдаг ч агуулгагүй тул «устсан» гэж харуулна
  return c && (c.accountId === k.accountId || c.status === "DELETED") ? c : null;
}
