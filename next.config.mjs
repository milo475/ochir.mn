/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  /** Бүх хариуд (хуудас, API, файл). CSP нь хуудас бүрт өөр тул proxy.ts-д */
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        // 180 хоног зөвхөн https; дэд домэйныг хамруулаагүй
        { key: "Strict-Transport-Security", value: "max-age=15552000" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
      ],
    },
    // PDF-ийн фонт: хавтасны нэр нь хувилбартай тул хөтөч дахин татахгүй
    { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
  ],
  // next/image хэрэглэдэггүй: зураг хувиргадаг нээлттэй хаягийг (/_next/image) хаана
  images: { unoptimized: true },
  // `next dev` нь AGENTS.md файл өөрөө үүсгэдгийг унтраав
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
