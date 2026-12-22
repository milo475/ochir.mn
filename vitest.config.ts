import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL("./", import.meta.url));

export default defineConfig({
  // Хуудсыг тестэд HTML болгоно; tsconfig-ийн jsx: "preserve" нь Next-д зориулагдсан
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: [
      // "server-only" нь react-server нөхцөлгүй орчинд (тест) алдаа шиддэг
      { find: /^server-only$/, replacement: `${root}tests/empty.ts` },
      { find: /^@\//, replacement: root },
    ],
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});
