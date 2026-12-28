import { describe, expect, it, vi } from "vitest";
import { accountConfig, keepNote } from "@/lib/account/config";
import { authUrl, CALLBACK_PATH, googleUser, newTicket, openTicket, packTicket, safeReturn } from "@/lib/account/google";
import { hashToken } from "@/lib/geree/token";

// Хуурамч adapter-ууд: модулиуд ачаалагдахаас өмнө
vi.hoisted(() =>
  Object.assign(process.env, { GEREE_DEV_FAKES: "1", GEREE_STORE: "memory", GEREE_AI: "fake", GEREE_WIRE: "fake", GEREE_DEV_SEED_LAWS: "1", GOMDOL_ENABLED: "1", GOOGLE_LOGIN: "fake", ORDER_WEBHOOK_URL: "" }),
);
import { GET as login } from "@/app/api/nevtreh/google/route";
import { POST as logout } from "@/app/api/nevtreh/garah/route";
import { DELETE as closeAccount } from "@/app/api/burtgel/route";
import { DELETE as removeDoc, POST as claim } from "@/app/api/burtgel/bichig/route";
import { GET as open } from "@/app/api/burtgel/neeh/[kind]/[id]/route";
import { DELETE as removeChat, POST as chat } from "@/app/api/chat/route";
import { currentAccount, getAccountDeps } from "@/lib/account/deps";
import { listDocs, signIn } from "@/lib/account/service";
import { chatStore } from "@/lib/chat/store-deps";
import { getDeps } from "@/lib/geree/deps";
import { cleanup, createCheck, viewByToken } from "@/lib/geree/service";

const SITE = "https://ochirservice.com";
const req = (path: string, method = "GET", body?: unknown, cookie = "") =>
  new Request(`${SITE}${path}`, { method, headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
const user = async (sub: string) => {
  const session = await signIn(getAccountDeps(), { sub, email: `${sub}@example.com` });
  const cookie = `x=1; erh_session=${session}`;
  return { session, cookie, id: (await currentAccount(new Headers({ cookie })))!.id };
};
const order = (accountId?: string) => createCheck(getDeps(), { type: "rental", files: [], transcript: [{ page: 1, text: "1.1. Түрээс.", unreadable: 0 }], accountId });
const openAs = async (cookie: string, id: string) => (await open(req(`/api/burtgel/neeh/geree/${id}`, "GET", undefined, cookie), { params: Promise.resolve({ kind: "geree", id }) })).headers.get("location")!;

describe("Google-ээр нэвтрэх", () => {
  const app = { clientId: "cid", clientSecret: "sec", redirectUri: `${SITE}${CALLBACK_PATH}` };
  const now = new Date("2026-12-28T00:00:00Z");
  const t = newTicket("/chat");
  const claims = { iss: "https://accounts.google.com", aud: "cid", exp: now.getTime() / 1000 + 60, nonce: t.nonce, sub: "123", email: "a@example.com" };
  const reply = (c: object) => vi.fn(async () => Response.json({ id_token: `h.${Buffer.from(JSON.stringify(c)).toString("base64url")}.s` })) as unknown as typeof fetch;

  it("түлхүүргүй бол хаалттай, тэр үед нэвтрэлт амлахгүй; хуурамч нь зөвхөн локалд", () => {
    expect(accountConfig({}).open).toBe(false);
    expect(accountConfig({ GOOGLE_CLIENT_ID: "a" }).open).toBe(false);
    expect(accountConfig({ GOOGLE_LOGIN: "fake" }).open).toBe(false);
    expect(accountConfig({ GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b" })).toMatchObject({ open: true, fake: false });
    expect(keepNote()).toContain("өөрөө устгах хүртэл");
  });
  it("Google руу state, nonce, PKCE-тэй; нууц түлхүүр хаягт орохгүй", () => {
    const q = new URL(authUrl(app, t)).searchParams;
    expect(q.get("state")).toBe(t.state);
    expect(q.get("code_challenge_method")).toBe("S256");
    expect(q.get("scope")).toBe("openid email");
    expect(authUrl(app, t)).not.toMatch(new RegExp(`${t.verifier}|sec\\b`));
    expect(openTicket(packTicket(t))).toEqual(t);
    expect(openTicket("хог")).toBeNull();
  });
  it("өөр аппд, өөр нэвтрэлтэд олгосон, хугацаа дууссан бол нэвтрүүлэхгүй", async () => {
    expect(await googleUser(app, t, "c", now, reply(claims))).toEqual({ sub: "123", email: "a@example.com" });
    for (const bad of [{ aud: "x" }, { nonce: "x" }, { iss: "https://evil.example" }, { exp: 1 }, { sub: "" }]) await expect(googleUser(app, t, "c", now, reply({ ...claims, ...bad }))).rejects.toThrow("GoogleBadClaims");
  });
  it("өөр сайт руу шилжүүлэхгүй", async () => {
    for (const x of ["https://evil.example", "//evil.example", "/admin", null]) expect(safeReturn(x)).toBe("/minii-bichig");
    const r = await login(req("/api/nevtreh/google?to=https://evil.example"));
    expect(r.headers.get("location")).toBe("/minii-bichig");
    expect(r.headers.get("set-cookie")).toMatch(/erh_session=.+HttpOnly.*SameSite=lax/i);
  });
});

describe("бүртгэлд хадгалсан бичиг", () => {
  it("нэвтэрсэн үед захиалсан нь жагсаалтад, нээгдэнэ; өөр хүн нээж, устгаж чадахгүй", async () => {
    const [a, b] = [await user("a1"), await user("b1")];
    const { id } = await order(a.id);
    expect((await listDocs(getAccountDeps(), a.id)).map((d) => d.id)).toEqual([id]);
    const link = await openAs(a.cookie, id);
    expect(link).toMatch(/^\/geree\/[\w-]{43}$/);
    expect(await viewByToken(getDeps(), link.split("/")[2]!)).toMatchObject({ id, inAccount: true });
    expect(await openAs(b.cookie, id)).toBe("/minii-bichig");
    expect(await openAs("", id)).toBe("/minii-bichig");
    expect((await removeDoc(req("/x", "DELETE", { kind: "geree", id }, b.cookie))).status).toBe(404);
  });

  it("гарахад бүртгэлээс нээсэн линк хаагдана, анхны линк хэвээр", async () => {
    const a = await user("a2");
    const { id, token } = await order(a.id);
    const opened = (await openAs(a.cookie, id)).split("/")[2]!;
    expect((await logout(req("/x", "POST", {}, a.cookie))).status).toBe(200);
    expect(await viewByToken(getDeps(), opened)).toBeNull();
    expect(await viewByToken(getDeps(), token)).toMatchObject({ id });
    expect(await currentAccount(new Headers({ cookie: a.cookie }))).toBeNull();
  });

  it("төхөөрөмж дээрхээ нэмнэ: нууц линкээр, өөр бүртгэлийнхийг авахгүй", async () => {
    const [a, b] = [await user("a3"), await user("b3")];
    const [free, theirs] = [await order(), await order(b.id)];
    const items = [free, theirs].map((x) => ({ kind: "geree", token: x.token }));
    expect((await claim(req("/x", "POST", { items }))).status).toBe(401);
    expect(await (await claim(req("/x", "POST", { items: [...items, { kind: "geree", token: "хог" }, { kind: "admin", token: free.token }, null] }, a.cookie))).json()).toEqual({ ids: [free.id] });
    expect((await claim(new Request(`${SITE}/x`, { method: "POST", headers: { cookie: a.cookie, "content-type": "text/plain" }, body: "{}" }))).status).toBe(400);
  });

  it("бэлэн болсон нь 30 хоногт устахгүй, бүртгэлгүйнх устна", async () => {
    const a = await user("a4");
    const d = getDeps();
    const [mine, guest] = [await order(a.id), await order()];
    const old = new Date(Date.now() - 40 * 86_400_000);
    for (const x of [mine, guest]) await d.store.update(x.id, { status: "DONE", doneAt: old, paidAt: old });
    expect(await viewByToken(d, mine.token)).toMatchObject({ status: "DONE", deleteAt: null });
    await cleanup(d);
    expect((await d.store.getById(mine.id))!.status).toBe("DONE");
    expect((await d.store.getById(guest.id))!.status).toBe("DELETED");
  });

  it("бүртгэлээ устгахад бичиг, яриа, нэвтрэлт бүгд арилна; бусдынх хэвээр", async () => {
    const [a, b] = [await user("a5"), await user("b5")];
    const [mine, theirs] = [await order(a.id), await order(b.id)];
    const said = (await (await chat(req("/api/chat", "POST", { text: "Алданги төлөх үү?", consent: true }, a.cookie))).json()) as { thread: string };
    expect(await chatStore().turns(said.thread, a.id)).toHaveLength(1);
    expect((await closeAccount(req("/x", "DELETE", {}, a.cookie))).status).toBe(200);
    expect((await getDeps().store.getById(mine.id))!).toMatchObject({ status: "DELETED", transcript: null, accountId: null });
    expect(await chatStore().turns(said.thread, a.id)).toBeNull();
    expect(await currentAccount(new Headers({ cookie: a.cookie }))).toBeNull();
    expect((await getDeps().store.getById(theirs.id))!.status).toBe("AWAITING_PAYMENT");
  });

  it("санд нэвтрэлтийн нууц утга биш, хэш нь очно", async () => {
    const put = vi.spyOn(getAccountDeps().store, "createSession");
    const { session } = await user("a6");
    expect(put.mock.calls[0]![0]).toBe(hashToken(session));
  });
});

describe("/api/chat", () => {
  it("буруу хүсэлт, зөвшөөрөлгүй, нэвтрээгүй хүний хадгалсан яриа", async () => {
    const say = async (b: unknown, cookie = "") => (await chat(req("/api/chat", "POST", b, cookie))).status;
    expect(await say({ text: "аа", consent: true })).toBe(400);
    expect(await say({ text: "Алданги төлөх үү?" })).toBe(400);
    expect(await say({ text: "Алданги төлөх үү?", consent: true, thread: "x" })).toBe(401);
    const a = await user("c1");
    expect(await say({ text: "Алданги төлөх үү?", consent: true, thread: "x" }, a.cookie)).toBe(404);
    expect((await removeChat(req("/api/chat", "DELETE", { thread: "x" }, a.cookie))).status).toBe(404);
  });
  it("нэвтрээгүй: хариу гарна, хадгалагдахгүй", async () => {
    const r = (await (await chat(req("/api/chat", "POST", { text: "Алданги төлөх үү?", consent: true }))).json()) as { thread: null; turn: { answer: { kind: string; law: unknown[] } } };
    expect(r.thread).toBeNull();
    expect(r.turn.answer).toMatchObject({ kind: "law" });
  });
});
