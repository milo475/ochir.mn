import { draftConfig } from "@/lib/bichuuleh/config";
import { renderOg } from "@/lib/og";

/**
 * Хуваалцах зураг. `opengraph-image.tsx` биш route: тэр нь үйлчилгээ хаалттай үед ч 404 хуудасны толгойд орж,
 * нэрийг нь ил гаргадаг.
 */
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  if (!draftConfig().enabled) return new Response(null, { status: 404 });
  return renderOg({ title: "Амаар тохирсноо\nгэрээ болгоорой", subtitle: "Асуултад хариулаарай — зээл, байр, машин, ажлын гэрээ, хавсралттай нь", tag: "Гэрээ бичүүлэх", steps: ["Асуулт", "Төлбөр", "Гэрээ"] });
}
