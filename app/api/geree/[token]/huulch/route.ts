import { getDeps } from "@/lib/geree/deps";
import { viewByToken } from "@/lib/geree/service";
import { reviewRoutes } from "@/lib/huulch/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const { GET, POST } = reviewRoutes("geree", (token) => viewByToken(getDeps(), token));
