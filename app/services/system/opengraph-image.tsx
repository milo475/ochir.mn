import { OG_SIZE, renderOg } from "@/lib/og";

export const alt = "Ochir — Систем";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOg({ title: "Excel, дэвтрийн оронд нэг систем", subtitle: "Захиалга, агуулах, ажилтан, тайлан — нэг дор", tag: "Систем" });
}
