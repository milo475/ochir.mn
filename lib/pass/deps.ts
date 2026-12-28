import "server-only";
import { getDeps } from "@/lib/geree/deps";
import { notifyText } from "@/lib/notify";
import { passOpen } from "@/lib/pass/config";
import type { PassDeps } from "@/lib/pass/service";
import { passStore } from "@/lib/pass/store-deps";
import { SITE_URL } from "@/lib/site";

export function getPassDeps(): PassDeps {
  return { store: passStore(), wire: getDeps().wire, now: () => new Date(), notify: (t) => notifyText(t), siteUrl: SITE_URL, onSale: passOpen() };
}
