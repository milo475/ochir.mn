import { OG_SIZE, renderOg } from "@/lib/og";

export const alt = "Ochir — Гомдол бичих";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOg({
    title: "Гомдол, нэхэмжлэлээ\nбичүүл",
    subtitle: "Дэлгүүр, ажил олгогч, үйлчилгээний байгууллагад — хуулийн үндэслэлтэй албан гомдол",
    tag: "Гомдол бичих",
    steps: ["Юу болсныг бичнэ", "Төлбөр", "Гомдол"],
  });
}
