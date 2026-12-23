import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "next-env.d.ts", "public/**"]),
  {
    rules: {
      // Ноорог, линк, нэр зөвхөн хөтчийн localStorage-д байдаг: хуудас ачаалсны дараа useEffect дотор сэргээнэ (сервер, хөтчийн HTML ижил байх ёстой)
      "react-hooks/set-state-in-effect": "off",
      // Захиалга үүссэний дараа хуудсыг санаатай бүтнээр нь ачаална: төлбөрийн гадаад хаяг руу ч мөн эндээс шилжинэ
      "@next/next/no-location-assign-relative-destination": "off",
    },
  },
]);
