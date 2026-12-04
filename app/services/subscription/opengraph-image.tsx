import { OG_SIZE, renderOg } from "@/lib/og";

export const alt = "Ochir — Давтан хүргэлт";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOg({ title: "Нэг удаа зарсан барааг сар бүр зарна", subtitle: "Давтан хүргэлт — SMS сануулга, QPay төлбөр, хүргэлт", tag: "Давтан хүргэлт" });
}
