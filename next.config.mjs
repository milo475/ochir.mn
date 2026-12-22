/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // instrumentation.ts — цагийн хуваарьт цэвэрлэгээ (Next 14-д туг хэрэгтэй)
    instrumentationHook: true,
    optimizePackageImports: ["framer-motion"],
  },
};

export default nextConfig;
