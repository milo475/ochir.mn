import Link from "next/link";
import { Fragment } from "react";

interface WrongDoor {
  q: string;
  href: string;
  label: string;
}

/** Маягтын хуудсуудын дээд хэсэг: юу хийх, хэд, хэр удаан, юу авах. Буруу хаалгаар орсон хүнд зөвийг нь заана. */
export function FormIntro({
  title,
  lead,
  price,
  time,
  get,
  wrong,
  more,
}: {
  title: string;
  lead: string;
  price: string;
  time: string;
  get: string;
  wrong?: WrongDoor | WrongDoor[];
  more?: string;
}) {
  const facts = [
    { k: "Үнэ", v: price },
    { k: "Хугацаа", v: time },
    { k: "Та авна", v: get },
  ];
  const doors = wrong ? [wrong].flat() : [];
  return (
    <div>
      <h1 className="text-balance text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-3 text-[16px] leading-relaxed text-text">{lead}</p>
      <dl className="mt-5 grid gap-x-6 gap-y-2 border-y border-line py-4 text-[15px] leading-snug sm:grid-cols-[auto_auto_1fr]">
        {facts.map((f) => (
          <div key={f.k} className="grid grid-cols-[5rem_1fr] gap-x-2 sm:block">
            <dt className="text-muted">{f.k}</dt>
            <dd className="font-semibold text-ink sm:mt-0.5">{f.v}</dd>
          </div>
        ))}
      </dl>
      {(doors.length > 0 || more) && (
        <p className="mt-3 text-[14px] leading-relaxed text-muted">
          {doors.map((d) => (
            <Fragment key={d.href}>
              {d.q}{" "}
              <Link href={d.href} className="link">
                {d.label}
              </Link>
              {(more || d !== doors[doors.length - 1]) && " · "}
            </Fragment>
          ))}
          {more && (
            <Link href={more} className="link">
              Дэлгэрэнгүй, жишээ
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
