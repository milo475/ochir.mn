import Link from "next/link";
import { InstagramIcon, MessengerIcon } from "@/components/SocialIcons";
import { instagramDmUrl, messengerUrl } from "@/lib/site";

/** Хуудасны энгийн төгсгөл — блоггүй, дэвсгэргүй, төвд */
export function TalkEnd({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <section aria-labelledby="talk-title" className="container-page mt-16 sm:mt-24">
      <div className="mx-auto max-w-3xl text-center">
        <h2 id="talk-title" className="text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-4xl">
          Асуух зүйл байна уу?
        </h2>
        <p className="mt-3 text-[16px] leading-relaxed text-text">{text}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          {/^https?:\/\//.test(href) ? (
            <a href={href} className="btn-primary">
              {cta}
            </a>
          ) : (
            <Link href={href} className="btn-primary">
              {cta}
            </Link>
          )}
          <a href={messengerUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
            <MessengerIcon className="h-[18px] w-[18px]" />
            Messenger-ээр бичих
          </a>
          <a href={instagramDmUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
            <InstagramIcon className="h-[18px] w-[18px]" />
            Instagram-аар бичих
          </a>
        </div>
      </div>
    </section>
  );
}
