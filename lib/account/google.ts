import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";

/**
 * Google-ээр нэвтрэх (OAuth 2.0 code + PKCE). Сервер талд, Google-ийн скриптгүй. id_token-ийг Google-ийн
 * сервертэй TLS-ээр шууд ярьж авдаг тул гарын үсгийг нь дахин шалгахгүй (OpenID Connect Core 3.1.3.7), харин
 * хэнд, хэзээ, аль нэвтрэлтэд олгосныг заавал тулгана.
 */
const AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const TIMEOUT_MS = 10_000;

export const CALLBACK_PATH = "/api/nevtreh/google/butsah";

/** Нэвтрэлт эхлүүлсэн хөтчид 10 минут үлдэх cookie */
export interface LoginTicket {
  state: string;
  verifier: string;
  nonce: string;
  /** Нэвтэрсний дараа очих хуудас */
  to: string;
}
export const newTicket = (to: string): LoginTicket => {
  const r = () => randomBytes(32).toString("base64url");
  return { state: r(), verifier: r(), nonce: r(), to };
};
export const packTicket = (t: LoginTicket) => Buffer.from(JSON.stringify(t)).toString("base64url");
const ticketZ = z.object({ state: z.string().min(40), verifier: z.string().min(40), nonce: z.string().min(40), to: z.string() });
export function openTicket(v: string | null): LoginTicket | null {
  try {
    return v ? ticketZ.parse(JSON.parse(Buffer.from(v, "base64url").toString("utf8"))) : null;
  } catch {
    return null;
  }
}

/** Нэвтэрсний дараа зөвхөн эдгээр хуудас руу: өөр сайт руу шилжүүлэхэд ашиглуулахгүй */
export const safeReturn = (v: string | null): string => (v && /^\/chat(\?erh=(week|month|year))?$/.test(v) ? v : "/minii-bichig");

export interface GoogleApp {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export function authUrl(app: GoogleApp, t: LoginTicket): string {
  const q = new URLSearchParams({
    client_id: app.clientId,
    redirect_uri: app.redirectUri,
    response_type: "code",
    scope: "openid email",
    state: t.state,
    nonce: t.nonce,
    code_challenge: createHash("sha256").update(t.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
    hl: "mn",
  });
  return `${AUTH}?${q}`;
}

export interface GoogleUser {
  sub: string;
  email: string;
}
const claimsZ = z.object({ iss: z.string(), aud: z.string(), exp: z.number(), nonce: z.string(), sub: z.string().min(1).max(255), email: z.string().max(320) });

/** Алдаа шидвэл нэвтрүүлэхгүй. Алдааны мессежид хүний мэдээлэл, код орохгүй */
export async function googleUser(app: GoogleApp, t: LoginTicket, code: string, now: Date, fetchFn: typeof fetch = fetch): Promise<GoogleUser> {
  const r = await fetchFn(TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: app.clientId,
      client_secret: app.clientSecret,
      redirect_uri: app.redirectUri,
      code_verifier: t.verifier,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!r.ok) throw new Error(`GoogleToken${r.status}`);
  const { id_token: idToken } = (await r.json()) as { id_token?: unknown };
  const body = typeof idToken === "string" ? idToken.split(".")[1] : undefined;
  if (!body) throw new Error("GoogleNoIdToken");
  const c = claimsZ.safeParse(JSON.parse(Buffer.from(body, "base64url").toString("utf8")));
  if (!c.success) throw new Error("GoogleBadClaims");
  const { iss, aud, exp, nonce, sub, email } = c.data;
  if (!ISSUERS.includes(iss) || aud !== app.clientId || nonce !== t.nonce || exp * 1000 <= now.getTime()) throw new Error("GoogleBadClaims");
  return { sub, email };
}
