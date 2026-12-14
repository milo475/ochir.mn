import { createHash, randomBytes } from "node:crypto";

/** Нууц линкийн token — 32 санамсаргүй байт (256 бит), base64url (43 тэмдэгт) */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** DB-д зөвхөн sha256 hex хадгална */
export function hashToken(t: string): string {
  return createHash("sha256").update(t).digest("hex");
}

export const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

/** Нийтийн шалгалтын id (Wire-ийн URL, metadata-д) — 16 байт, base64url (22 тэмдэгт) */
export function newCheckId(): string {
  return randomBytes(16).toString("base64url");
}

export const CHECK_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
