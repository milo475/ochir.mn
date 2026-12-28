import "server-only";
import { gereeConfig } from "@/lib/geree/config";
import type { PassStore } from "@/lib/pass/store";
import { memoryPassStore } from "@/lib/pass/store-memory";
import { prismaPassStore } from "@/lib/pass/store-prisma";

const g = globalThis as unknown as { __passMemory?: ReturnType<typeof memoryPassStore>; __passStore?: PassStore };

/** Локал туршилтын сан; жинхэнэ сан ашиглаж байвал null */
export const passMemory = () => (gereeConfig().store === "memory" ? (g.__passMemory ??= memoryPassStore()) : null);
export const passStore = (): PassStore => (g.__passStore ??= passMemory() ?? prismaPassStore(() => import("@/lib/prisma").then((m) => m.prisma)));
