import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OrderWizard } from "@/components/order/OrderWizard";
import { getPackage, getService } from "@/data/packages";

export const metadata: Metadata = {
  title: "Захиалга өгөх",
  description: "Хүргэлт, вэб сайт, AI автоматжуулалтын багцаа сонгоод онлайнаар захиалга өгөөрэй. 24 цагийн дотор холбогдоно.",
  alternates: { canonical: "/order" },
  openGraph: { title: "Захиалга өгөх | Ochir", url: "/order" },
};

export default function OrderPage({ searchParams }: { searchParams: { service?: string | string[]; plan?: string | string[] } }) {
  // Өөрөө нэгддэг үйлчилгээ (давтан хүргэлт, хүргэлтийн апп) — захиалгын хүсэлтийн оронд
  // бизнес Ochir-ийн системд шууд бүртгүүлж, онлайнаар төлөөд эхэлнэ; сонгосон багц нь дамжина
  const svc = typeof searchParams.service === "string" ? getService(searchParams.service) : undefined;
  if (svc?.join) {
    const pkg = typeof searchParams.plan === "string" ? getPackage(searchParams.plan) : undefined;
    redirect(pkg?.service === svc.slug && pkg.cta ? pkg.cta.href : svc.join);
  }
  return (
    <div className="container-page py-10 sm:py-16">
      <div className="mx-auto mb-8 max-w-3xl">
        <h1 className="mt-3 text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Багцаа сонгоод илгээгээрэй</h1>
        <p className="mt-3 text-[15px] text-muted sm:text-base">4 алхам, 1 минут. Төлбөр одоо төлөхгүй — эхлээд бид холбогдож нөхцөлөө тохирно.</p>
      </div>
      <OrderWizard />
    </div>
  );
}
