/** Next сервер асахад нэг удаа дуудагдана */
export async function register() {
  // Нөхцөл бүтнээрээ энд байх ёстой: edge багцад DB, "server-only" модуль орохгүй
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    const [{ SWEEP, startMaintenance }, gomdol, gomdolDeps, geree, gereeDeps, draft, draftDeps, stats, statsDeps, cases, casesCollect, review, reviewDeps, account, pass, passDeps, laws, lawsCollect] = await Promise.all([
      import("@/lib/maintenance"),
      import("@/lib/gomdol/service"),
      import("@/lib/gomdol/deps"),
      import("@/lib/geree/service"),
      import("@/lib/geree/deps"),
      import("@/lib/bichuuleh/service"),
      import("@/lib/bichuuleh/deps"),
      import("@/lib/stats/stats"),
      import("@/lib/stats/deps"),
      import("@/lib/cases/deps"),
      import("@/lib/cases/collect"),
      import("@/lib/huulch/service"),
      import("@/lib/huulch/deps"),
      import("@/lib/account/store-deps"),
      import("@/lib/pass/service"),
      import("@/lib/pass/deps"),
      import("@/lib/laws/deps"),
      import("@/lib/laws/collect"),
    ]);
    // Үйлчилгээ бүр тусдаа: нэг нь Wire-аас удаан хариу хүлээхэд нөгөө нь саатахгүй
    startMaintenance([{ name: "gomdol-sweep", run: () => gomdol.sweep(gomdolDeps.getGomdolDeps()) }], SWEEP);
    startMaintenance([{ name: "geree-sweep", run: () => geree.sweep(gereeDeps.getDeps()) }], SWEEP);
    startMaintenance([{ name: "bichuuleh-sweep", run: () => draft.sweep(draftDeps.getDraftDeps()) }], SWEEP);
    startMaintenance([{ name: "huulch-sweep", run: () => review.sweep(reviewDeps.getReviewDeps()) }], SWEEP);
    startMaintenance([{ name: "pass-sweep", run: () => pass.sweep(passDeps.getPassDeps()) }], SWEEP);
    // Шүүхийн шийдвэр: 10 секунд тутам shuukh.mn руу нэг хүсэлт
    startMaintenance([{ name: "cases", run: () => cases.collectTick() }], casesCollect.COLLECT_EVERY);
    // Бүх хууль: 15 секунд тутам legalinfo.mn-ээс нэг хууль, дүүрсний дараа долоо хоног тутам шинэчилнэ
    startMaintenance([{ name: "laws", run: () => laws.lawsTick() }], lawsCollect.LAWS_EVERY);
    startMaintenance([
      { name: "gomdol", run: () => gomdol.cleanup(gomdolDeps.getGomdolDeps()) },
      { name: "geree", run: () => geree.cleanup(gereeDeps.getDeps()) },
      { name: "bichuuleh", run: () => draft.cleanup(draftDeps.getDraftDeps()) },
      { name: "huulch", run: () => review.cleanup(reviewDeps.getReviewDeps()) },
      { name: "pass", run: () => pass.cleanup(passDeps.getPassDeps()) },
      { name: "account", run: () => account.accountStore().prune(new Date()) },
      { name: "laws-cited", run: () => laws.citesTick() },
      { name: "stats", run: () => stats.pruneSearches(statsDeps.getStats(), new Date()) },
    ]);
  }
}
