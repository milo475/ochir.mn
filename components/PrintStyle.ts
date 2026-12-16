import { createElement } from "react";

/**
 * Хуудасны хэвлэлтийн CSS. React серверээс <style>-ийн текстийн «>»-г «&gt;» болгодог — хөтөч style-ийн
 * агуулгыг тайлдаггүй тул сонгогч эвдэрч, hydration алдаа (#425) гардаг. Тиймээс dangerouslySetInnerHTML.
 * Зөвхөн кодын тогтмол CSS дамжуулна (хэрэглэгчийн текст биш). JSX-гүй — vitest шууд уншина.
 */
export const PRINT_A4_CSS =
  "@media print { @page { size: A4; margin: 20mm 15mm 20mm 30mm; } main .container-page { padding: 0 !important; max-width: none !important; } main .space-y-6 > * { margin-top: 0 !important; } }";

/** Гэрээ шалгасан тайлангийн хэвлэх хуудас (/geree/<token>/print) */
export const PRINT_GEREE_CSS =
  "@media print { @page { size: A4; margin: 20mm 15mm 20mm 30mm; } main .container-page { padding: 0 !important; max-width: none !important; } .geree-print > * { margin-top: 0 !important; } }";

export function PrintStyle({ css }: { css: string }) {
  return createElement("style", { dangerouslySetInnerHTML: { __html: css } });
}
