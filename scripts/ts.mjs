// node --import ./scripts/ts.mjs <файл>.ts : репогийн TypeScript-ийг "@/" нэрээр нь шууд ажиллуулна (Node 24+, JSX-гүй файлд)
import { registerHooks } from "node:module";
import { existsSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pick = (p) => [p, `${p}.ts`, `${p}/index.ts`].find((c) => existsSync(c) && statSync(c).isFile());

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "server-only") return { url: pathToFileURL(join(ROOT, "tests/empty.ts")).href, shortCircuit: true };
    const from = spec.startsWith("@/") ? join(ROOT, spec.slice(2)) : /^\.\.?\//.test(spec) && ctx.parentURL?.startsWith("file:") ? resolve(dirname(fileURLToPath(ctx.parentURL)), spec) : null;
    const file = from && pick(from);
    if (!file) return next(spec, ctx);
    return file.endsWith(".json") ? { url: pathToFileURL(file).href, shortCircuit: true, format: "json", importAttributes: { type: "json" } } : next(pathToFileURL(file).href, ctx);
  },
});
