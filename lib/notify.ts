import "server-only";

/**
 * ORDER_WEBHOOK_URL тохируулсан бол мэдэгдэл явуулна (Гэрээ шалгагч, Гомдол бичих — нэр нь түүхэн).
 * Telegram: https://api.telegram.org/bot<TOKEN>/sendMessage?chat_id=<CHAT_ID>
 * Бусад webhook-д { text, ...extra } JSON илгээнэ. Алдаа гарвал үндсэн үйлдлийг унагахгүй.
 */
export async function notifyText(text: string, extra: Record<string, unknown> = {}): Promise<void> {
  const raw = process.env.ORDER_WEBHOOK_URL;
  if (!raw) return;
  try {
    const url = new URL(raw);
    const body: Record<string, unknown> = { text, ...extra };
    const chatId = url.searchParams.get("chat_id");
    if (chatId) body.chat_id = chatId;
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) console.error("[notify] webhook", res.status, await res.text().catch(() => ""));
  } catch (err) {
    console.error("[notify] webhook failed", err);
  }
}
