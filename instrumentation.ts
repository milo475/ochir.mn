/** Next сервер асахад нэг удаа дуудагдана (next.config.mjs → experimental.instrumentationHook) */
export async function register() {
  // Нөхцөл бүтнээрээ энд байх ёстой: edge (middleware) багцад DB, "server-only" модуль орохгүй
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    const [{ SWEEP, startMaintenance }, gomdol, gomdolDeps, geree, gereeDeps] = await Promise.all([
      import("@/lib/maintenance"),
      import("@/lib/gomdol/service"),
      import("@/lib/gomdol/deps"),
      import("@/lib/geree/service"),
      import("@/lib/geree/deps"),
    ]);
    // Хоёр үйлчилгээ тусдаа: нэг нь Wire-аас удаан хариу хүлээхэд нөгөө нь саатахгүй
    startMaintenance([{ name: "gomdol-sweep", run: () => gomdol.sweep(gomdolDeps.getGomdolDeps()) }], SWEEP);
    startMaintenance([{ name: "geree-sweep", run: () => geree.sweep(gereeDeps.getDeps()) }], SWEEP);
    startMaintenance([
      { name: "gomdol", run: () => gomdol.cleanup(gomdolDeps.getGomdolDeps()) },
      { name: "geree", run: () => geree.cleanup(gereeDeps.getDeps()) },
    ]);
  }
}
