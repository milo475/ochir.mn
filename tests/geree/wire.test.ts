import { describe, expect, it } from "vitest";
import { fakeWire, WireApiError, wireClient } from "@/lib/geree/wire";

type Call = { url: string; init: RequestInit };

/** fetch-ийн оронд — дараалсан хариунууд, дуудлагуудыг бичнэ */
function stub(responses: Array<{ status: number; body: unknown } | Error>) {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const r = responses.shift();
    if (!r) throw new Error("no more responses");
    if (r instanceof Error) throw r;
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  return { calls, fetchImpl };
}

const PI = { id: "pi_abc123", amount: 15000, currency: "mnt", status: "requires_payment_method", metadata: { app: "ochir-site", kind: "geree", ref: "c1", n: 5 }, expires_at: 1765700000 };
const meta = { app: "ochir-site", kind: "geree", ref: "c1" };
const headersOf = (c: Call) => c.init.headers as Record<string, string>;
const bodyOf = (c: Call) => JSON.parse(String(c.init.body)) as Record<string, unknown>;

describe("wireClient", () => {
  it("payment intent: зөв body, header, URL; хариуг цэгцэлнэ", async () => {
    const s = stub([{ status: 200, body: PI }]);
    const w = wireClient({ apiKey: "sk_test_x", baseUrl: "https://wire.example/", fetchImpl: s.fetchImpl });
    const pi = await w.createPaymentIntent({ amount: 15000, description: "Гэрээ шалгах", metadata: meta, idempotencyKey: "k1" });
    expect(s.calls).toHaveLength(1);
    expect(s.calls[0]!.url).toBe("https://wire.example/v1/payment_intents");
    expect(s.calls[0]!.init.method).toBe("POST");
    expect(headersOf(s.calls[0]!)).toMatchObject({ Authorization: "Bearer sk_test_x", "Idempotency-Key": "k1", "Content-Type": "application/json" });
    expect(bodyOf(s.calls[0]!)).toEqual({ amount: 15000, currency: "MNT", description: "Гэрээ шалгах", metadata: meta });
    expect(pi).toEqual({ id: "pi_abc123", amount: 15000, currency: "MNT", status: "requires_payment_method", metadata: { app: "ochir-site", kind: "geree", ref: "c1" }, expiresAt: 1765700000 });
  });

  it("allowed_operators зөвхөн тохируулсан үед", async () => {
    const s = stub([{ status: 200, body: PI }, { status: 200, body: PI }]);
    await wireClient({ apiKey: "k", fetchImpl: s.fetchImpl, allowedOperators: ["qpay"] }).createPaymentIntent({ amount: 1, description: "d", metadata: meta, idempotencyKey: "a" });
    await wireClient({ apiKey: "k", fetchImpl: s.fetchImpl, allowedOperators: [] }).createPaymentIntent({ amount: 1, description: "d", metadata: meta, idempotencyKey: "b" });
    expect(bodyOf(s.calls[0]!).allowed_operators).toEqual(["qpay"]);
    expect("allowed_operators" in bodyOf(s.calls[1]!)).toBe(false);
    expect(s.calls[1]!.url).toBe("https://api.wire.mn/v1/payment_intents");
  });

  it("description-д 400 бол түүнгүйгээр `<k>-nd` түлхүүрээр дахин", async () => {
    const s = stub([{ status: 400, body: { error: { code: "parameter_unknown", param: "description", message: "Unknown" } } }, { status: 200, body: PI }]);
    const pi = await wireClient({ apiKey: "k", fetchImpl: s.fetchImpl }).createPaymentIntent({ amount: 15000, description: "d", metadata: meta, idempotencyKey: "k1" });
    expect(pi.id).toBe("pi_abc123");
    expect(headersOf(s.calls[1]!)["Idempotency-Key"]).toBe("k1-nd");
    expect("description" in bodyOf(s.calls[1]!)).toBe(false);
  });

  it("бусад 400 → WireApiError (status, code, param)", async () => {
    const s = stub([{ status: 400, body: { error: { code: "amount_too_small", param: "amount", message: "x" } } }]);
    const e = await wireClient({ apiKey: "k", fetchImpl: s.fetchImpl })
      .createPaymentIntent({ amount: 1, description: "d", metadata: meta, idempotencyKey: "k" })
      .catch((x: unknown) => x);
    expect(e).toBeInstanceOf(WireApiError);
    expect(e).toMatchObject({ status: 400, code: "amount_too_small", param: "amount" });
    expect(s.calls).toHaveLength(1);
  });

  it("checkout: https биш URL → bad_url; https бол url буцаана", async () => {
    const bad = stub([{ status: 200, body: { id: "cs_1", url: "http://pay.wire.mn/c/x" } }]);
    const e = await wireClient({ apiKey: "k", fetchImpl: bad.fetchImpl })
      .createCheckoutSession({ paymentIntentId: "pi_abc123", successUrl: "https://s/ok", cancelUrl: "https://s/no", idempotencyKey: "cs" })
      .catch((x: unknown) => x);
    expect(e).toBeInstanceOf(WireApiError);
    expect((e as WireApiError).code).toBe("bad_url");
    const ok = stub([{ status: 200, body: { id: "cs_1", url: "https://pay.wire.mn/c/x" } }]);
    const r = await wireClient({ apiKey: "k", fetchImpl: ok.fetchImpl }).createCheckoutSession({ paymentIntentId: "pi_abc123", successUrl: "https://s/ok", cancelUrl: "https://s/no", idempotencyKey: "cs" });
    expect(r).toEqual({ id: "cs_1", url: "https://pay.wire.mn/c/x" });
    expect(bodyOf(ok.calls[0]!)).toEqual({ payment_intent: "pi_abc123", success_url: "https://s/ok", cancel_url: "https://s/no" });
  });

  it("retrieve: буруу id бол хүсэлт явуулахгүй", async () => {
    const s = stub([]);
    const e = await wireClient({ apiKey: "k", fetchImpl: s.fetchImpl }).retrievePaymentIntent("../x").catch((x: unknown) => x);
    expect(e).toMatchObject({ code: "bad_id" });
    expect(s.calls).toHaveLength(0);
  });

  it("retrieve: GET, зөв зам", async () => {
    const s = stub([{ status: 200, body: { ...PI, status: "succeeded" } }]);
    const pi = await wireClient({ apiKey: "k", fetchImpl: s.fetchImpl }).retrievePaymentIntent("pi_abc123");
    expect(pi.status).toBe("succeeded");
    expect(s.calls[0]!.url).toBe("https://api.wire.mn/v1/payment_intents/pi_abc123");
    expect(s.calls[0]!.init.method).toBe("GET");
  });

  it("сүлжээний алдаа → status 0, түлхүүр мессежид орохгүй", async () => {
    const s = stub([new TypeError("fetch failed sk_live_secret")]);
    const e = await wireClient({ apiKey: "sk_live_secret", fetchImpl: s.fetchImpl }).retrievePaymentIntent("pi_abc123").catch((x: unknown) => x);
    expect(e).toMatchObject({ status: 0, code: "network" });
    expect(String((e as Error).message)).not.toContain("sk_live_secret");
  });

  it("түлхүүргүй бол not_configured, хүсэлтгүй", async () => {
    const s = stub([]);
    const e = await wireClient({ apiKey: "", fetchImpl: s.fetchImpl }).retrievePaymentIntent("pi_abc123").catch((x: unknown) => x);
    expect(e).toMatchObject({ status: 0, code: "not_configured" });
    expect(s.calls).toHaveLength(0);
  });
});

describe("fakeWire", () => {
  it("ижил idempotency key → нэг PI; pay() → succeeded; dev-pay URL", async () => {
    const w = fakeWire();
    const a = await w.createPaymentIntent({ amount: 15000, description: "d", metadata: meta, idempotencyKey: "k" });
    const b = await w.createPaymentIntent({ amount: 15000, description: "d", metadata: meta, idempotencyKey: "k" });
    expect(b.id).toBe(a.id);
    expect(a).toMatchObject({ amount: 15000, currency: "MNT", status: "requires_payment_method", metadata: meta });
    const cs = await w.createCheckoutSession({ paymentIntentId: a.id, successUrl: "https://s/ok", cancelUrl: "https://s/no", idempotencyKey: "c" });
    expect(cs.url).toBe(`/geree/dev-pay?pi=${a.id}`);
    w.pay(a.id);
    expect((await w.retrievePaymentIntent(a.id)).status).toBe("succeeded");
    await expect(w.retrievePaymentIntent("pi_missing")).rejects.toMatchObject({ status: 404 });
  });
});
