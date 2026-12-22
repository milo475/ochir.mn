import { OG_SIZE, renderOg } from "@/lib/og";

export const alt = "Ochir — Гэрээ шалгах, гомдол бичих";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOg({
    title: "Гэрээг тань шалгаж,\nгомдол бичиж өгье",
    subtitle: "Гэрээ шалгах, гомдол бичих — AI тайлан, бэлэн бичиг баримт",
  });
}
