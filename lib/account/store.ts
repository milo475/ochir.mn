import type { DocKind } from "@/lib/account/kinds";
import type { GoogleUser } from "@/lib/account/google";

export interface AccountRecord {
  id: string;
  email: string;
}

export interface AccountStore {
  /** Google-ийн дугаараар олно, байхгүй бол үүсгэнэ; имэйл солигдсон бол шинэчилнэ */
  signIn(user: GoogleUser, newId: string, now: Date): Promise<AccountRecord>;
  createSession(tokenHash: string, accountId: string, expiresAt: Date): Promise<void>;
  /** Хугацаа дууссан бол null */
  bySession(tokenHash: string, now: Date): Promise<AccountRecord | null>;
  /** Түүгээр нээсэн линкүүд хамт хаагдана */
  deleteSession(tokenHash: string): Promise<void>;
  putKey(k: { tokenHash: string; sessionHash: string; kind: DocKind; refId: string }): Promise<void>;
  byKey(kind: DocKind, tokenHash: string, now: Date): Promise<{ refId: string; accountId: string } | null>;
  /** Нэвтрэлт, линк, чат бүгд хамт устна */
  deleteAccount(id: string): Promise<void>;
  /** Хугацаа дууссан нэвтрэлтүүд */
  prune(now: Date): Promise<void>;
  count(): Promise<number>;
}
