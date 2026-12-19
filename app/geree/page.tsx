import Link from "next/link";
import { SavedChecks } from "@/components/geree/SavedChecks";
import { UploadForm } from "@/components/geree/UploadForm";
import { gereeConfig } from "@/lib/geree/config";
import { getDeps } from "@/lib/geree/deps";
import { gereeOpen } from "@/lib/geree/service";
import { Hit } from "@/components/stats/Hit";

export const dynamic = "force-dynamic";

export default async function GereeUploadPage() {
  const d = getDeps();
  const { open } = await gereeOpen(d);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <Hit k="view:/geree" />
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Гэрээгээ шалгуулах</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted sm:text-base">
          Гэрээний хуудсуудын зургийг оруулаад төлбөрөө төлөхөд AI заалт бүрийг уншиж, эрсдэл, дутуу зүйл, засах саналыг гаргана.{" "}
          <Link href="/services/geree" className="link">
            Дэлгэрэнгүй
          </Link>
        </p>
      </div>
      {open ? (
        <div className="card p-5 sm:p-8">
          <UploadForm pricing={d.pricing} ask={gereeConfig().v2} />
        </div>
      ) : (
        <div className="card p-5 sm:p-8" role="status">
          <h2 className="text-xl font-bold">Түр хаалттай</h2>
          <p className="mt-2 text-[15px] leading-relaxed">Гэрээ шалгагч түр ажиллахгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу.</p>
        </div>
      )}
      <SavedChecks />
    </div>
  );
}
