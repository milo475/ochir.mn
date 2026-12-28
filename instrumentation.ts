/** Next сервер асахад нэг удаа дуудагдана */
export async function register() {
  // Нөхцөл бүтнээрээ энд байх ёстой: edge багцад DB, "server-only" модуль орохгүй
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    const [{ SWEEP, startMaintenance }, gomdol, gomdolDeps, geree, gereeDeps, draft, draftDeps, stats, statsDeps] = await Promise.all([
      import("@/lib/maintenance"),
      import("@/lib/gomdol/service"),
      import("@/lib/gomdol/deps"),
      import("@/lib/geree/service"),
      import("@/lib/geree/deps"),
      import("@/lib/bichuuleh/service"),
      import("@/lib/bichuuleh/deps"),
      import("@/lib/stats/stats"),
      import("@/lib/stats/deps"),
    ]);
    // Үйлчилгээ бүр тусдаа: нэг нь Wire-аас удаан хариу хүлээхэд нөгөө нь саатахгүй
    startMaintenance([{ name: "gomdol-sweep", run: () => gomdol.sweep(gomdolDeps.getGomdolDeps()) }], SWEEP);
    startMaintenance([{ name: "geree-sweep", run: () => geree.sweep(gereeDeps.getDeps()) }], SWEEP);
    startMaintenance([{ name: "bichuuleh-sweep", run: () => draft.sweep(draftDeps.getDraftDeps()) }], SWEEP);
    startMaintenance([
      { name: "gomdol", run: () => gomdol.cleanup(gomdolDeps.getGomdolDeps()) },
      { name: "geree", run: () => geree.cleanup(gereeDeps.getDeps()) },
      { name: "bichuuleh", run: () => draft.cleanup(draftDeps.getDraftDeps()) },
      { name: "stats", run: () => stats.pruneSearches(statsDeps.getStats(), new Date()) },
    ]);
  }
}
