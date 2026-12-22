import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/site";

export const OG_SIZE = { width: 1200, height: 630 };

async function font(file: string) {
  return readFile(join(process.cwd(), "node_modules/@fontsource/inter/files", file));
}

/** Гарчгийн мөрүүд: «\n»-ээр хуваасан бол өгүүлбэр дундаа тасрахгүй */
export const titleLines = (title: string): string[] => title.split("\n");

/** Доод мөрийн алхмууд — анхдагч нь «Хувь хүнд»-ийн урсгал (12/19-өөс сайт зөвхөн хувь хүнд) */
const DEFAULT_STEPS = ["Байдлаа сонгоно", "Төлбөр", "Тайлан, бичиг"];

/** «→» тэмдэгт фонтын файлд байхгүй тул SVG-ээр зурна */
const Arrow = () => (
  <svg width="26" height="26" viewBox="0 0 24 24">
    <path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="#FF6B2C" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export async function renderOg({ title, subtitle, tag, steps = DEFAULT_STEPS }: { title: string; subtitle: string; tag?: string; steps?: string[] }) {
  // ү, ө (Монгол) нь Inter-ийн cyrillic-ext хэсэгт — сүлжээнээс фонт татахгүйгээр зурагдана
  const [l400, l800, c400, c800, x400, x800] = await Promise.all([
    font("inter-latin-400-normal.woff"),
    font("inter-latin-800-normal.woff"),
    font("inter-cyrillic-400-normal.woff"),
    font("inter-cyrillic-800-normal.woff"),
    font("inter-cyrillic-ext-400-normal.woff"),
    font("inter-cyrillic-ext-800-normal.woff"),
  ]);
  const logo = `data:image/png;base64,${(await readFile(join(process.cwd(), "public/brand/ochir-logo-128.png"))).toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#EFF0F3",
          color: "#0D0D0D",
          fontFamily: "Inter, InterCyr, InterCyrExt",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* public/brand/ochir-logo-128.png */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={64} height={64} alt="" style={{ borderRadius: 14 }} />
          <span style={{ fontSize: 40, fontWeight: 800, color: "#0D0D0D", letterSpacing: 5 }}>{BRAND}</span>
          {tag && (
            <span
              style={{
                marginLeft: 16,
                fontSize: 24,
                color: "#0D0D0D",
                border: "2px solid #0D0D0D",
                borderRadius: 999,
                padding: "6px 20px",
              }}
            >
              {tag}
            </span>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 68, fontWeight: 800, lineHeight: 1.1, maxWidth: 1000 }}>
            {titleLines(title).map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          <div style={{ marginTop: 24, fontSize: 30, color: "#2A2A2A", maxWidth: 940, lineHeight: 1.35 }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 26, color: "#6B6B6B" }}>
          {steps.flatMap((st, i) => [
            ...(i ? [<Arrow key={`a${i}`} />] : []),
            <span key={st} style={{ color: "#0D0D0D" }}>
              {st}
            </span>,
          ])}
          <span style={{ marginLeft: "auto" }}>ochirservice.com</span>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Inter", data: l400, weight: 400, style: "normal" },
        { name: "InterCyr", data: c400, weight: 400, style: "normal" },
        { name: "Inter", data: l800, weight: 800, style: "normal" },
        { name: "InterCyr", data: c800, weight: 800, style: "normal" },
        { name: "InterCyrExt", data: x400, weight: 400, style: "normal" },
        { name: "InterCyrExt", data: x800, weight: 800, style: "normal" },
      ],
    },
  );
}
