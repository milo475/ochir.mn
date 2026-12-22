import { OG_SIZE, renderOg } from "@/lib/og";

export const alt = "Ochir — Гэрээ шалгах";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOg({ title: "Гэрээгээ гарын үсэг\nзурахаас өмнө шалгуул", subtitle: "Утсаараа зураг авч оруулна — эрсдэл, дутуу зүйл, засах санал", tag: "Гэрээ шалгах", steps: ["Зураг", "Төлбөр", "Тайлан"] });
}
