import { ServiceGroupNav } from "@/components/ServiceGroupNav";

/** /services/* — бүлгийн 3 таб бүх үйлчилгээний хуудсын дээд талд */
export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ServiceGroupNav />
      {children}
    </>
  );
}
