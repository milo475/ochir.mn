import { OG_SIZE, renderOg } from "@/lib/og";

export const alt = "Ochir — Хүргэлтийн апп";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOg({
    title: "«Хаана явна?» гэдэгт линкээр хариулна",
    subtitle: "Хүргэлтийн апп — жолоочийн апп, хянах линк, өдрийн тайлан",
    tag: "Хүргэлтийн апп",
  });
}
