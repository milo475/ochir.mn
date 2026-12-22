/**
 * Цагийн хуваарьт цэвэрлэгээ. Өмнө нь цэвэрлэгээ зөвхөн хүн хуудас нээхэд ажилладаг байсан тул хэн ч орохгүй бол
 * төлөөгүй хүсэлт, 30 хоног хэтэрсэн тайлан амласан хугацаандаа устахгүй үлддэг байв. instrumentation.ts-ээс
 * сервер асахад нэг удаа эхэлнэ. Ажил бүр DB-ийн нөхцөлт шинэчлэлтээр хамгаалагдсан тул давхцахад аюулгүй.
 */
export interface MaintenanceTask {
  name: string;
  run(): Promise<unknown>;
}

export const MAINTENANCE_FIRST_MS = 30_000;
export const MAINTENANCE_EVERY_MS = 15 * 60_000;

/** Буцаах функц нь хуваарийг зогсооно */
export function startMaintenance(tasks: MaintenanceTask[]): () => void {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      for (const t of tasks) {
        try {
          await t.run();
        } catch (e) {
          // Алдааны мессежид хүний мэдээлэл орж болзошгүй тул зөвхөн төрлийг нь
          console.warn(`[maintenance] ${t.name}: ${e instanceof Error ? e.name : "Error"}`);
        }
      }
    } finally {
      running = false;
    }
  };
  const first = setTimeout(() => void tick(), MAINTENANCE_FIRST_MS);
  const every = setInterval(() => void tick(), MAINTENANCE_EVERY_MS);
  return () => {
    clearTimeout(first);
    clearInterval(every);
  };
}
