/**
 * Messenger, Facebook, Instagram доторх жижиг хөтөч (in-app browser). Тэнд камер, хэвлэх, файл хадгалах нь ажиллахгүй
 * байж болно, «Миний бичгүүд» ч зөвхөн тэр хөтөч дотор үлдэнэ. Зөвхөн хөтөч дээр (client) дуудна — сервер талд
 * шийдвэл hydration зөрнө. Компонентод: components/InAppHint.tsx-ийн useInAppBrowser.
 */
const IN_APP_UA = /\b(?:FBAN|FBAV|FB_IAB)\b|\bInstagram\b/;

export const isInAppBrowser = (userAgent: string): boolean => IN_APP_UA.test(userAgent);
