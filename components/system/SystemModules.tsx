import { Reveal } from "@/components/Reveal";

/**
 * «Систем» — нэг системд юу орж болох вэ (12/12). Бүгд манай Ochir системд
 * аль хэдийн ажиллаж буй зүйлс; харилцагчид хэрэгтэйгээ л сонгоно.
 */
const modules: { name: string; text: string }[] = [
  { name: "Захиалга", text: "Instagram, утас, сайтаас ирсэн захиалга нэг жагсаалтад — хэн, юу, хэдийд, ямар төлөвтэй." },
  { name: "Агуулах", text: "Бараа бүрийн үлдэгдэл, орлого, зарлага. Дуусах дөхвөл сануулга." },
  { name: "Ажилтан, эрх", text: "Менежер, нярав, борлуулагч, жолооч — хүн бүр зөвхөн өөрт хэрэгтэйгээ харна." },
  { name: "Тайлан", text: "Өдөр, 7 хоногийн борлуулалт, хүргэлт, орлого нэг дэлгэцэнд — Excel-д нэмэх шаардлагагүй." },
  { name: "Төлбөр", text: "QPay холболт — төлбөр ормогц захиалга өөрөө баталгаажна." },
  { name: "Хүргэлт", text: "Захиалгыг жолоочид өгч, хүлээн авагч линкээр хянана." },
];

export function SystemModules() {
  return (
    <section aria-labelledby="modules-title" className="container-page mt-16 sm:mt-24">
      <Reveal className="max-w-2xl">
        <h2 id="modules-title" className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">
          Нэг системд юу юу орох вэ?
        </h2>
        <p className="mt-4 text-[15px] leading-relaxed text-muted sm:text-base">
          Хэрэгтэйгээ л сонгоно. Жагсаалтад байхгүй ажил байвал хэлээрэй — тооцоолж өгнө.
        </p>
      </Reveal>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((m) => (
          <Reveal key={m.name} as="li" className="card min-w-0 p-6">
            <h3 className="text-lg font-bold text-ink">{m.name}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-text">{m.text}</p>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
