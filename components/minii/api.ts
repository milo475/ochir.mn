/** JSON хүсэлт; алдааг хүнд ойлгомжтой үгээр шиднэ */
export async function send<T = unknown>(path: string, method: "POST" | "DELETE", body: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("Уучлаарай, интернэт холболтоо шалгаад дахин оролдоно уу.");
  }
  const b = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new Error(b.error ?? "Уучлаарай, болсонгүй. Дахин оролдоно уу.");
  return b;
}
