import type { ChatTurn } from "@/lib/chat/types";

export interface ThreadItem {
  id: string;
  title: string;
  updatedAt: Date;
}

/** Зөвхөн нэвтэрсэн хүний яриа. Бүх үйлдэл эзнээр нь шүүгдэнэ */
export interface ChatStore {
  list(accountId: string, limit: number): Promise<ThreadItem[]>;
  /** Асуулт хариултууд, хуучнаас нь эхэлж. Өөр хүнийх, байхгүй бол null */
  turns(id: string, accountId: string): Promise<ChatTurn[] | null>;
  create(t: { id: string; accountId: string; title: string; now: Date }): Promise<void>;
  /** Хооронд нь устгасан бол false — дахин үүсгэхгүй */
  addTurn(threadId: string, accountId: string, t: ChatTurn & { id: string; now: Date }): Promise<boolean>;
  delete(id: string, accountId: string): Promise<boolean>;
  deleteAll(accountId: string): Promise<void>;
}
