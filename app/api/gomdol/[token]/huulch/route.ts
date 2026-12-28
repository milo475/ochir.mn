import { getGomdolDeps } from "@/lib/gomdol/deps";
import { viewByToken } from "@/lib/gomdol/service";
import { reviewRoutes } from "@/lib/huulch/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const { GET, POST } = reviewRoutes("gomdol", (token) => viewByToken(getGomdolDeps(), token));
