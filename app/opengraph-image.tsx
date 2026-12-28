import { draftConfig } from "@/lib/bichuuleh/config";
import { OG_SIZE, renderOg } from "@/lib/og";
import { SITE_NAME } from "@/lib/site";

// «Гэрээ бичүүлэх» нээлттэй эсэх ажиллах үед мэдэгдэнэ (app/layout.tsx)
export const dynamic = "force-dynamic";

export const alt = SITE_NAME;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  if (draftConfig().enabled) {
    return renderOg({ title: "Гэрээ бичиж, шалгаж,\nгомдол бичиж өгье", subtitle: "Гэрээ шалгах, гэрээ бичүүлэх, гомдол бичих — бэлэн бичиг баримт" });
  }
  return renderOg({
    title: "Гэрээг тань шалгаж,\nгомдол бичиж өгье",
    subtitle: "Гэрээ шалгах, гомдол бичих — AI тайлан, бэлэн бичиг баримт",
  });
}
