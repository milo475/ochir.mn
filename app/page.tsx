import { Hero } from "@/components/home/Hero";
import { Familiar } from "@/components/home/Familiar";
import { ServiceDoors } from "@/components/home/ServiceDoors";
import { StartTerms } from "@/components/StartTerms";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { Hit } from "@/components/stats/Hit";

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: SITE_NAME,
    url: SITE_URL,
    areaServed: "Улаанбаатар",
    description: "Хүргэлт, хүргэлтийн апп, давтан хүргэлт, вэб сайт, систем, AI автоматжуулалт; хувь хүнд гэрээ шалгах, гомдол бичих үйлчилгээ",
  };
  return (
    <>
      <Hit k="view:/" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Hero />
      <Familiar />
      <ServiceDoors />
      <StartTerms />
    </>
  );
}
