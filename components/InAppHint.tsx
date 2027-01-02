"use client";

import { useState, useSyncExternalStore } from "react";
import { isInAppBrowser } from "@/lib/in-app";
import { pageLink } from "@/lib/share-link";
import { CopyButton } from "./geree/CopyButton";

const never = () => () => undefined;

/** Апп доторх хөтөч мөн эсэх. Сервер, анхны hydration-д үргэлж false — HTML зөрөхгүй */
export const useInAppBrowser = (): boolean =>
  useSyncExternalStore(
    never,
    () => isInAppBrowser(navigator.userAgent),
    () => false,
  );

/**
 * Messenger, Instagram дотор нээсэн хүнд: хөтчөөр нээх заавар. Зөвхөн сануулна — хаахгүй, шилжүүлэхгүй.
 * `type`, `name` — нүүр, холбоосоос сонгосон төрөл (`?type=…&name=…`): хуулсан линк яг ижил хуудсыг нээнэ. fbclid, paid мэт нэмэлт орохгүй.
 */
export function InAppHint({ type = null, name }: { type?: string | null; name?: string }) {
  const inApp = useInAppBrowser();
  const [failed, setFailed] = useState(false);
  if (!inApp) return null;
  const query = new URLSearchParams({ ...(type ? { type } : {}), ...(name ? { name } : {}) }).toString();
  const link = pageLink(location) + (query && `?${query}`);
  return (
    <aside className="no-print rounded-lg border border-accent/50 bg-accent-soft p-3 text-[14px] leading-snug text-ink" aria-label="Хөтчөөр нээх заавар">
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1">••• дараад хөтчөөр нээгээрэй. Тэгвэл бичиг тань алдагдахгүй.</p>
        <CopyButton text={link} label="Линк хуулах" className="!min-h-[44px] shrink-0" onResult={(ok) => setFailed(!ok)} />
      </div>
      {failed && (
        <div className="mt-2" role="status">
          <p>Уучлаарай, линк хуулагдсангүй. Доорх линкийг удаан дараад хуулж аваарай.</p>
          <p className="mt-1.5 select-all break-all rounded-md border border-line bg-surface px-3 py-2 text-[13px]">{link}</p>
        </div>
      )}
    </aside>
  );
}
