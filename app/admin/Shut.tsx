import { citeName } from "@/lib/laws/cited";

/** Хууль нь өөрчлөгдөж, эсвэл хараахан мөрдөж эхлээгүй тул захиалга авахгүй байгаа төрлүүд */
export function Shut({ items }: { items: { name: string; from: string | null; refs: string[] }[] }) {
  const waiting = items.filter((x) => x.from);
  return (
    <>
      {waiting.length > 0 && <p>Шинэ хууль мөрдөж эхлэхийг хүлээж байгаа: {waiting.map((x) => `${x.name} (${x.from})`).join(", ")}</p>}
      {items
        .filter((x) => !x.from)
        .map((x) => (
          <p key={x.name} className="text-ink">
            <b>Түр зогссон:</b> {x.name}. Өөрчлөгдсөн, эсвэл сангаас олдоогүй заалт: {x.refs.map(citeName).join(", ")}
          </p>
        ))}
    </>
  );
}
