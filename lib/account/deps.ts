import "server-only";
import { contractDef } from "@/lib/bichuuleh/registry";
import { getDraftDeps } from "@/lib/bichuuleh/deps";
import { wipeDraft } from "@/lib/bichuuleh/service";
import { getDeps } from "@/lib/geree/deps";
import { wipeCheck } from "@/lib/geree/service";
import { CONTRACT_TYPE_LABEL } from "@/lib/geree/types";
import { getGomdolDeps } from "@/lib/gomdol/deps";
import { wipeComplaint } from "@/lib/gomdol/service";
import { COMPLAINT_TYPE_LABEL } from "@/lib/gomdol/types";
import { SITE_URL } from "@/lib/site";
import { getReviewDeps } from "@/lib/huulch/deps";
import { wipeReview } from "@/lib/huulch/service";
import { CALLBACK_PATH, type GoogleApp } from "@/lib/account/google";
import { accountConfig } from "@/lib/account/config";
import { accountOf, type AccountDeps, type DocPort } from "@/lib/account/service";
import { readCookie, SESSION_COOKIE } from "@/lib/account/session";
import { accountStore } from "@/lib/account/store-deps";
import type { AccountRecord } from "@/lib/account/store";

interface Row {
  id: string;
  status: string;
  createdAt: Date;
  accountId: string | null;
}
interface Store<T extends Row> {
  listByAccount(accountId: string, limit: number): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  getByTokenHash(hash: string): Promise<T | null>;
  update(id: string, patch: { accountId: string }): Promise<unknown>;
}
function port<T extends Row>(store: Store<T>, label: (c: T) => string, wipe: (id: string) => Promise<void>): DocPort {
  const slim = (c: T) => ({ id: c.id, type: label(c), status: c.status, createdAt: c.createdAt, accountId: c.accountId });
  const one = (c: T | null) => c && slim(c);
  return {
    list: async (a, n) => (await store.listByAccount(a, n)).map(slim),
    get: async (id) => one(await store.getById(id)),
    byTokenHash: async (h) => one(await store.getByTokenHash(h)),
    attach: async (id, accountId) => void (await store.update(id, { accountId })),
    wipe,
  };
}

export function getAccountDeps(): AccountDeps {
  const [geree, gomdol, draft] = [getDeps(), getGomdolDeps(), getDraftDeps()];
  return {
    store: accountStore(),
    now: () => new Date(),
    docs: {
      geree: port(geree.store, (c) => CONTRACT_TYPE_LABEL[c.type], async (id) => {
        await wipeCheck(geree, id);
        await wipeReview(getReviewDeps(), "geree", id);
      }),
      gomdol: port(gomdol.store, (c) => COMPLAINT_TYPE_LABEL[c.type], async (id) => {
        await wipeComplaint(gomdol, id);
        await wipeReview(getReviewDeps(), "gomdol", id);
      }),
      bichuuleh: port(draft.store, (c) => contractDef(c.type).label, (id) => wipeDraft(draft, id)),
    },
  };
}

/** Хүсэлт гаргасан хүний бүртгэл. Нэвтрэлт хаалттай, эсвэл нэвтрээгүй бол null (санд ч хүрэхгүй) */
export async function currentAccount(h: Pick<Headers, "get">): Promise<AccountRecord | null> {
  const session = accountConfig().open ? readCookie(h, SESSION_COOKIE) : null;
  return session ? accountOf(getAccountDeps(), session) : null;
}

/** Буцах хаяг Google Console-д бүртгүүлсэнтэй яг ижил байна */
export function googleApp(): GoogleApp {
  const { clientId, clientSecret } = accountConfig();
  return { clientId, clientSecret, redirectUri: `${SITE_URL}${CALLBACK_PATH}` };
}
