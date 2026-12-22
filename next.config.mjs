/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  /** Бүх хариуд (хуудас, API, файл). CSP нь хуудас бүрт өөр тул middleware.ts-д */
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
  ],
  experimental: {
    // instrumentation.ts — цагийн хуваарьт цэвэрлэгээ (Next 14-д туг хэрэгтэй)
    instrumentationHook: true,
    optimizePackageImports: ["framer-motion"],
  },
};

export default nextConfig;
