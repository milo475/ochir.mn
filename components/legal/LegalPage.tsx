import { Breadcrumb } from "@/components/Breadcrumb";
import { instagramDmUrl, instagramHandle, messengerUrl, phone, phoneHref } from "@/lib/site";

/** Нууцлал, нөхцлийн хуудсуудын нэг баганат текст загвар (max 760px) */
export function LegalPage({ href, title, updated, children }: { href: string; title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="container-page pt-8 sm:pt-12">
      <div className="mx-auto max-w-[760px]">
        <Breadcrumb items={[{ href, label: title }]} />
        <h1 className="mt-10 text-[32px] font-bold leading-tight tracking-tight sm:text-[40px]">{title}</h1>
        <p className="mt-3 text-sm text-muted">
          Сүүлд шинэчилсэн: <time dateTime={updated}>{updated}</time>
        </p>
        <div className="mt-8 space-y-4 text-[16px] leading-relaxed text-text">{children}</div>
      </div>
    </article>
  );
}

export function H2({ id, children }: { id?: string; children: React.ReactNode }) {
  return <h2 id={id} className="!mt-10 scroll-mt-24 text-xl font-bold tracking-tight text-ink sm:text-2xl">{children}</h2>;
}

export function H3({ id, children }: { id?: string; children: React.ReactNode }) {
  return <h3 id={id} className="!mt-7 scroll-mt-24 text-lg font-semibold tracking-tight text-ink">{children}</h3>;
}

export function List({ children, ordered = false }: { children: React.ReactNode; ordered?: boolean }) {
  const cls = `space-y-2 pl-5 marker:text-muted ${ordered ? "list-decimal" : "list-disc"}`;
  return ordered ? <ol className={cls}>{children}</ol> : <ul className={cls}>{children}</ul>;
}

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

export const MessengerLink = () => (
  <a href={messengerUrl} {...ext} className="link">
    m.me/100081803454757
  </a>
);
export const InstagramLink = () => (
  <a href={instagramDmUrl} {...ext} className="link">
    {instagramHandle}
  </a>
);
export const PhoneLink = () => (
  <a href={phoneHref} className="link">
    {phone}
  </a>
);
