import "server-only";

/**
 * Wire (wire.mn) — сайтын хуулбар (ochir-delivery/backend/src/subscriptions/wire.client.ts-ийн порт).
 *
 *   POST /v1/payment_intents     (Bearer sk_…) → pi_… — дүн бүхэл төгрөгөөр
 *   POST /v1/checkout/sessions   { payment_intent, success_url, cancel_url } → url
 *   GET  /v1/payment_intents/:id → status === "succeeded" бол төлөгдсөн
 *
 * Сайтад webhook байхгүй — төлөв зөвхөн GET-ээр. API key хэзээ ч log, алдааны мессежид орохгүй.
 */

const WIRE_PROD = "https://api.wire.mn";
const TIMEOUT_MS = 15_000;

export const WIRE_ID_RE = /^[A-Za-z0-9_-]{3,128}$/;

export interface WirePaymentIntent {
  id: string;
  /** Бүхэл төгрөг */
  amount: number;
  currency: string;
  status: string;
  metadata: Record<string, string>;
  /** unix сек */
  expiresAt: number | null;
}

export interface WirePort {
  createPaymentIntent(x: {
    amount: number;
    description: string;
    metadata: Record<string, string>;
    idempotencyKey: string;
  }): Promise<WirePaymentIntent>;
  createCheckoutSession(x: {
    paymentIntentId: string;
    successUrl: string;
    cancelUrl: string;
    idempotencyKey: string;
  }): Promise<{ id: string; url: string }>;
  retrievePaymentIntent(id: string): Promise<WirePaymentIntent>;
}

/** Wire-ийн алдаа: status 0 = сүлжээ / тохируулаагүй */
export class WireApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly param: string | null = null,
  ) {
    super(message);
    this.name = "WireApiError";
  }
}

const isHttpsUrl = (u: unknown): u is string => {
  if (typeof u !== "string" || u.length > 2000) return false;
  try {
    return new URL(u).protocol === "https:";
  } catch {
    return false;
  }
};

function normalizePi(r: Record<string, unknown>): WirePaymentIntent {
  const id = typeof r.id === "string" ? r.id : "";
  if (!WIRE_ID_RE.test(id)) throw new WireApiError(200, "bad_response", "Wire-ийн хариу танигдсангүй");
  const metadata: Record<string, string> = {};
  if (r.metadata && typeof r.metadata === "object") {
    for (const [k, v] of Object.entries(r.metadata)) if (typeof v === "string") metadata[k] = v;
  }
  const amount = Number(r.amount);
  const exp = Number(r.expires_at);
  return {
    id,
    amount: Number.isFinite(amount) ? amount : 0,
    currency: typeof r.currency === "string" ? r.currency.toUpperCase() : "",
    status: typeof r.status === "string" ? r.status : "",
    metadata,
    expiresAt: r.expires_at != null && Number.isFinite(exp) ? exp : null,
  };
}

export function wireClient(o: {
  apiKey: string;
  baseUrl?: string;
  allowedOperators?: string[] | null;
  fetchImpl?: typeof fetch;
}): WirePort {
  const base = (o.baseUrl?.trim() || WIRE_PROD).replace(/\/+$/, "");
  const doFetch = o.fetchImpl ?? fetch;
  const ops = o.allowedOperators?.length ? o.allowedOperators : null;

  async function call<T>(method: "GET" | "POST", path: string, what: string, body?: object, idempotencyKey?: string): Promise<T> {
    const key = o.apiKey.trim();
    if (!key) throw new WireApiError(0, "not_configured", "Wire тохируулаагүй");
    const headers: Record<string, string> = { Authorization: `Bearer ${key}`, Accept: "application/json" };
    if (body) headers["Content-Type"] = "application/json";
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    let res: Response;
    try {
      res = await doFetch(`${base}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
    } catch (e) {
      // Алдааны текстэд түлхүүр орж болзошгүй тул зөвхөн нэрийг нь
      console.warn(`[geree] Wire ${what} холбогдсонгүй: ${e instanceof Error ? e.name : "error"}`);
      throw new WireApiError(0, "network", "Wire-тэй холбогдож чадсангүй");
    }
    const text = await res.text();
    if (!res.ok) {
      let code = "";
      let message = "";
      let param: string | null = null;
      try {
        const e = (JSON.parse(text) as { error?: Record<string, unknown> }).error;
        if (e) {
          const str = (v: unknown) => (typeof v === "string" ? v : "");
          code = str(e.code) || str(e.type);
          message = str(e.message);
          param = str(e.param) || null;
        }
      } catch {
        /* JSON биш */
      }
      console.warn(`[geree] Wire ${what} ${res.status} ${code} ${param ?? ""}`.trim());
      throw new WireApiError(res.status, code, message || "Wire алдаа", param);
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new WireApiError(res.status, "bad_json", "Wire-ийн хариу танигдсангүй");
    }
  }

  return {
    async createPaymentIntent(x) {
      const body = {
        amount: Math.round(x.amount),
        currency: "MNT",
        description: x.description.slice(0, 250),
        ...(ops ? { allowed_operators: ops } : {}),
        metadata: x.metadata,
      };
      try {
        return normalizePi(await call("POST", "/v1/payment_intents", "payment_intent", body, x.idempotencyKey));
      } catch (e) {
        if (e instanceof WireApiError && e.status === 400 && (e.param === "description" || /description/i.test(e.message))) {
          const { description: _omit, ...rest } = body;
          void _omit;
          return normalizePi(await call("POST", "/v1/payment_intents", "payment_intent", rest, `${x.idempotencyKey}-nd`));
        }
        throw e;
      }
    },
    async createCheckoutSession(x) {
      const r = await call<{ id?: unknown; url?: unknown }>(
        "POST",
        "/v1/checkout/sessions",
        "checkout_session",
        { payment_intent: x.paymentIntentId, success_url: x.successUrl, cancel_url: x.cancelUrl },
        x.idempotencyKey,
      );
      if (!isHttpsUrl(r.url)) throw new WireApiError(200, "bad_url", "Wire-ийн төлбөрийн хуудас ирсэнгүй");
      return { id: typeof r.id === "string" ? r.id : "", url: r.url };
    },
    async retrievePaymentIntent(id) {
      if (!WIRE_ID_RE.test(id)) throw new WireApiError(400, "bad_id", "Wire-ийн төлбөрийн дугаар буруу");
      return normalizePi(await call("GET", `/v1/payment_intents/${encodeURIComponent(id)}`, "retrieve"));
    },
  };
}

/** Локал туршилтад (GEREE_WIRE=fake) — санах ойд. Checkout нь /geree/dev-pay руу. */
export function fakeWire(): WirePort & { pay(piId: string): void } {
  const pis = new Map<string, WirePaymentIntent>();
  const byKey = new Map<string, string>();
  let n = 0;
  return {
    async createPaymentIntent(x) {
      const prev = byKey.get(x.idempotencyKey);
      if (prev) return { ...pis.get(prev)! };
      const id = `pi_fake${++n}${Date.now().toString(36)}`;
      const pi: WirePaymentIntent = {
        id,
        amount: Math.round(x.amount),
        currency: "MNT",
        status: "requires_payment_method",
        metadata: { ...x.metadata },
        expiresAt: null,
      };
      pis.set(id, pi);
      byKey.set(x.idempotencyKey, id);
      return { ...pi };
    },
    async createCheckoutSession(x) {
      if (!pis.has(x.paymentIntentId)) throw new WireApiError(404, "resource_missing", "PI олдсонгүй");
      return { id: `cs_${x.paymentIntentId}`, url: `/geree/dev-pay?pi=${encodeURIComponent(x.paymentIntentId)}` };
    },
    async retrievePaymentIntent(id) {
      const pi = pis.get(id);
      if (!pi) throw new WireApiError(404, "resource_missing", "PI олдсонгүй");
      return { ...pi, metadata: { ...pi.metadata } };
    },
    pay(piId) {
      const pi = pis.get(piId);
      if (pi) pi.status = "succeeded";
    },
  };
}
