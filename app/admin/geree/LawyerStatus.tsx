import { tg } from "@/data/prices";
import { lawyerConfig } from "@/lib/huulch/config";

/** Хуульчийн хяналт нээлттэй эсэх, нээхэд юу дутуу байгаа */
export function LawyerStatus() {
  const c = lawyerConfig();
  return (
    <section className="card space-y-2 p-5 text-sm">
      <h2 className="text-base font-bold">Хуульчаар хянуулах</h2>
      {c.open ? (
        <p className="text-ink">
          Нээлттэй · {c.name} · {tg(c.priceMnt)} · {c.hours} цагт хариулна. Хуульч{" "}
          <a href="/huulch" className="link">
            /huulch
          </a>{" "}
          хуудсанд хариулна.
        </p>
      ) : (
        <p className="text-ink">
          Хаалттай, хүнд харагдахгүй. Нээхэд Railway дээр: LAWYER_ENABLED=1{c.missing.length > 0 && `, мөн дутуу байгаа ${c.missing.join(", ")}`}.
        </p>
      )}
    </section>
  );
}
