type Env = Record<string, string | undefined>;

/** Google-ээр нэвтрэх (заавал биш). Хоёр түлхүүрийг эзэн Railway-д оруулсан үед л нээгдэнэ */
export interface AccountConfig {
  open: boolean;
  /** Локал туршилт: Google руу явахгүй, туршилтын хүнээр шууд нэвтэрнэ */
  fake: boolean;
  clientId: string;
  clientSecret: string;
}

export function accountConfig(env: Env = process.env): AccountConfig {
  const v = (k: string) => env[k]?.trim() ?? "";
  const fake = v("GEREE_DEV_FAKES") === "1" && v("GOOGLE_LOGIN") === "fake";
  const [clientId, clientSecret] = [v("GOOGLE_CLIENT_ID"), v("GOOGLE_CLIENT_SECRET")];
  return { open: fake || (!!clientId && !!clientSecret), fake, clientId, clientSecret };
}

/** «30 хоногийн дараа устна» гэсэн өгүүлбэрийн ард: нэвтрэлт хаалттай үед хоосон */
export const keepNote = (): string => (accountConfig().open ? " Нэвтэрч бүртгэлдээ хадгалсан бичиг өөрөө устгах хүртэл тань үлдэнэ." : "");
