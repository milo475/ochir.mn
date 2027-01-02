import { QUERY_MAX } from "@/lib/laws/open";

/** Хуулийн хайлт: энгийн GET маягт тул JavaScript-гүй ч ажиллана */
export function SearchBox({ q = "", autoFocus = false }: { q?: string; autoFocus?: boolean }) {
  return (
    <form action="/huuli" method="get" role="search" className="flex flex-col gap-2 sm:flex-row">
      <label htmlFor="law-q" className="sr-only">
        Хуулиас хайх
      </label>
      <input
        id="law-q"
        name="q"
        type="search"
        defaultValue={q}
        maxLength={QUERY_MAX}
        autoFocus={autoFocus}
        placeholder="Жишээ: түрээсийн гэрээ цуцлах, эсвэл «иргэний хууль 232»"
        className="min-h-[52px] w-full flex-1 rounded-xl border border-line bg-surface px-4 text-[16px] text-ink outline-none focus:border-ink"
      />
      <button type="submit" className="btn-primary min-h-[52px] sm:w-36">
        Хайх
      </button>
    </form>
  );
}
