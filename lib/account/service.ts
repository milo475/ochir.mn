import { createHmac } from "node:crypto";
import { DOC_KINDS, type DocKind } from "@/lib/account/kinds";
import type { GoogleUser } from "@/lib/account/google";
import type { AccountRecord, AccountStore } from "@/lib/account/store";
import { TOKEN_RE, hashToken, newCheckId, newToken } from "@/lib/geree/token";

/**
 * Бүртгэл (заавал биш). Нэвтэрсэн хүний бэлэн бичиг, AI чат өөрөө устгах хүртэл үлдэнэ. Захиалахад бүртгэл
 * шаардахгүй; тэр үед бичиг өмнөх шигээ нууц линк, 30 хоногтой.
 */
export interface OwnedDoc {
  id: string;
  type: string;
  status: string;
  createdAt: Date;
  accountId: string | null;
}
/** Нэг үйлчилгээний бичгүүд */
export interface DocPort {
  list(accountId: string, limit: number): Promise<OwnedDoc[]>;
  get(id: string): Promise<OwnedDoc | null>;
  /** Захиалахад өгсөн нууц линкээр */
  byTokenHash(hash: string): Promise<OwnedDoc | null>;
  attach(id: string, accountId: string): Promise<void>;
  wipe(id: string): Promise<void>;
}
export interface AccountDeps {
  store: AccountStore;
  docs: Record<DocKind, DocPort>;
  now(): Date;
}

export const SESSION_DAYS = 180;
const DAY = 86_400_000;
const MAX_LIST = 200;
const GONE = ["EXPIRED", "DELETED"];

/** Шинэ нэвтрэлтийн нууц утга (cookie-д) */
export async function signIn(d: AccountDeps, user: GoogleUser): Promise<string> {
  const now = d.now();
  const a = await d.store.signIn(user, newCheckId(), now);
  const token = newToken();
  await d.store.createSession(hashToken(token), a.id, new Date(now.getTime() + SESSION_DAYS * DAY));
  return token;
}

export async function accountOf(d: AccountDeps, session: string | null): Promise<AccountRecord | null> {
  return session && TOKEN_RE.test(session) ? d.store.bySession(hashToken(session), d.now()) : null;
}

export async function signOut(d: AccountDeps, session: string | null): Promise<void> {
  if (session && TOKEN_RE.test(session)) await d.store.deleteSession(hashToken(session));
}

export interface DocItem {
  kind: DocKind;
  id: string;
  type: string;
  status: string;
  createdAt: string;
}

export async function listDocs(d: AccountDeps, accountId: string): Promise<DocItem[]> {
  const lists = await Promise.all(DOC_KINDS.map(async (kind) => (await d.docs[kind].list(accountId, MAX_LIST)).map((c) => ({ kind, id: c.id, type: c.type, status: c.status, createdAt: c.createdAt.toISOString() }))));
  return lists.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Энэ төхөөрөмж дээрх (нууц линк нь байгаа) бичгүүдийг бүртгэлд нэмнэ. Өөр хүний бүртгэлд байгааг авахгүй */
export async function claimDocs(d: AccountDeps, accountId: string, items: { kind: DocKind; token: string }[]): Promise<string[]> {
  const ids: string[] = [];
  for (const { kind, token } of items) {
    const c = TOKEN_RE.test(token) ? await d.docs[kind].byTokenHash(hashToken(token)) : null;
    if (!c || GONE.includes(c.status) || (c.accountId && c.accountId !== accountId)) continue;
    if (!c.accountId) await d.docs[kind].attach(c.id, accountId);
    ids.push(c.id);
  }
  return ids;
}

const mine = async (d: AccountDeps, accountId: string, kind: DocKind, id: string) => {
  const c = await d.docs[kind].get(id);
  return c?.accountId === accountId ? c : null;
};

/**
 * Бичиг нээх линк. Анхны нууц линк нь санд байхгүй (зөвхөн hash) тул энэ нэвтрэлтээс тооцсон өөр линк өгнө: дахин
 * нээхэд ижил, гарахад хаагдана, анхны линк хэвээр ажиллана.
 */
export async function openDoc(d: AccountDeps, session: string, kind: DocKind, id: string): Promise<string | null> {
  const a = await accountOf(d, session);
  if (!a || !(await mine(d, a.id, kind, id))) return null;
  const token = createHmac("sha256", session).update(`bichig:${kind}:${id}`).digest("base64url");
  await d.store.putKey({ tokenHash: hashToken(token), sessionHash: hashToken(session), kind, refId: id });
  return token;
}

export async function deleteDoc(d: AccountDeps, accountId: string, kind: DocKind, id: string): Promise<boolean> {
  if (!(await mine(d, accountId, kind, id))) return false;
  await d.docs[kind].wipe(id);
  return true;
}

/** Бүх бичиг, чат, нэвтрэлт. Дундаа тасарвал бүртгэл үлдэж, дахин дарахад үргэлжилнэ */
export async function deleteAccount(d: AccountDeps, accountId: string): Promise<void> {
  for (const kind of DOC_KINDS) {
    for (;;) {
      const rows = await d.docs[kind].list(accountId, MAX_LIST);
      if (!rows.length) break;
      for (const c of rows) await d.docs[kind].wipe(c.id);
    }
  }
  await d.store.deleteAccount(accountId);
}
