import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Calculators } from "@/components/guide/Calculators";
import { CourtFinder } from "@/components/guide/CourtFinder";
import { Steps } from "@/components/guide/Steps";
import { LegalAid } from "@/components/laws/LegalAid";
import { casesEnabled, getCasesStore } from "@/lib/cases/deps";
import { courtStats, type GroupStat } from "@/lib/cases/stats";
import { chatConfig } from "@/lib/chat/config";
import { CALC_LAWS, CALCS } from "@/lib/guide/calc";
import { AFTER_COMMISSION, AFTER_OFFICE, courtSteps, GUIDE_LAWS, LEGAL_AID_LAWS } from "@/lib/guide/steps";
import { lawProblems, lawTexts } from "@/lib/laws/cited";
import { getLibrary } from "@/lib/laws/deps";

export const dynamic = "force-dynamic";

const DESCRIPTION = "Шүүхийн хураамж, алданги, тэтгэмж, гомдол гаргах хугацааг хуулийн томьёогоор үнэгүй тооцоолоорой. Аль шүүхэд хандах, нэхэмжлэл гаргасны дараах алхмууд, улсын үнэ төлбөргүй хууль зүйн туслалцаа.";

export const metadata: Metadata = {
  title: "Заавар, тооцоолуур",
  description: DESCRIPTION,
  alternates: { canonical: "/zaavar" },
  openGraph: { title: "Заавар, тооцоолуур | Vexo", description: DESCRIPTION, url: "/zaavar" },
};

/** Улаанбаатарын цагаар өнөөдөр */
const todayUb = (now: Date): string => new Date(now.getTime() + 8 * 3_600_000).toISOString().slice(0, 10);

function Stats({ stats }: { stats: GroupStat[] }) {
  if (!stats.length) return null;
  const parts = (s: GroupStat) =>
    [
      { label: "Бүрэн хангасан", n: s.granted },
      { label: "Хэсэгчлэн хангасан", n: s.partial },
      { label: "Хэрэгсэхгүй болгосон", n: s.dismissed },
      { label: "Эвлэрсэн, хүлээн зөвшөөрсөн", n: s.agreed },
      { label: "Нэхэмжлэлээсээ татгалзсан", n: s.withdrawn },
    ].filter((p) => p.n > 0);
  return (
    <section id="statistik" className="mt-12 scroll-mt-24">
      <h2 className="text-2xl font-bold tracking-tight">Шүүх ийм маргааныг хэрхэн шийдсэн бэ</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">shuukh.mn-д нийтлэгдсэн анхан шатны шүүхийн шийдвэрүүдийн тоо. Өнгөрсөн шийдвэрүүдийн дүн бөгөөд таны хэрэг хэрхэн шийдэгдэхийг хэлэхгүй: шүүх хэрэг бүрийг баримтаар нь шийддэг.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {stats.map((s) => (
          <li key={s.id} className="card p-4 sm:p-5">
            <h3 className="text-[16px] font-bold text-ink">{s.label}</h3>
            <p className="text-[13px] text-muted">
              {s.total} шийдвэр, {s.from.slice(0, 4)}
              {s.to.slice(0, 4) !== s.from.slice(0, 4) ? `–${s.to.slice(0, 4)}` : ""} он
            </p>
            <dl className="mt-3 space-y-1.5 text-[15px]">
              {parts(s).map((p) => (
                <div key={p.label}>
                  <div className="flex justify-between gap-3">
                    <dt>{p.label}</dt>
                    <dd className="font-semibold text-ink">{p.n}%</dd>
                  </div>
                  <div aria-hidden="true" className="mt-0.5 h-1.5 rounded-full bg-line">
                    <div className="h-1.5 rounded-full bg-ink" style={{ width: `${p.n}%` }} />
                  </div>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function GuidePage() {
  const library = getLibrary();
  const now = new Date();
  const refs = [...new Set([...GUIDE_LAWS.calc!, ...GUIDE_LAWS.gomdol!, ...LEGAL_AID_LAWS])];
  const [texts, oldCalc, oldGuide, oldAid, stats] = await Promise.all([
    lawTexts(library, refs),
    lawProblems(library, "guide:calc", now),
    lawProblems(library, "guide:gomdol", now),
    lawProblems(library, "guide:aid", now),
    casesEnabled() ? courtStats(getCasesStore(), now).catch(() => []) : [],
  ]);
  // Шалгаснаас хойш үг нь өөрчлөгдсөн заалтад тулгуурласан тооцоолуур, алхам, тайлбарыг харуулахгүй
  const old = new Set([...oldCalc, ...oldGuide, ...oldAid]);
  const ok = (r: string) => !old.has(r) && !!texts[r];
  const shown = CALCS.filter((c) => CALC_LAWS[c].every(ok));
  const calcLaws = Object.fromEntries(shown.map((c) => [c, CALC_LAWS[c].map((ref) => ({ ref, law: texts[ref]! }))]));
  const live = Object.fromEntries(Object.entries(texts).filter(([r]) => ok(r)));
  const chat = chatConfig().enabled;

  return (
    <div className="container-page pt-8 sm:pt-12">
      <Breadcrumb items={[{ href: "/zaavar", label: "Заавар, тооцоолуур" }]} />
      <div className="mx-auto mt-8 max-w-3xl">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight sm:text-5xl">Заавар, тооцоолуур</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-muted sm:text-lg">Бүгд үнэгүй, бүртгэлгүй. Тооцоолуур нь хуульд бичсэн томьёогоор тооцдог: AI оролцохгүй, таны бичсэн тоо хаашаа ч явахгүй.</p>

        <section id="tootsoo" className="mt-8 scroll-mt-24">
          <h2 className="text-2xl font-bold tracking-tight">Тооцоолуур</h2>
          <div className="mt-4">
            <Calculators shown={shown} laws={calcLaws} today={todayUb(now)} />
          </div>
        </section>

        <section id="shuukh" className="mt-12 scroll-mt-24">
          <h2 className="text-2xl font-bold tracking-tight">Аль шүүхэд хандах вэ</h2>
          <div className="mt-4">
            <CourtFinder />
          </div>
        </section>

        <section id="alham" className="mt-12 scroll-mt-24 space-y-4">
          <h2 className="text-2xl font-bold tracking-tight">Дараа нь юу болох вэ</h2>
          <Steps title="Шүүхэд нэхэмжлэл гаргасны дараа" steps={courtSteps({ quick: false })} laws={live} />
          <Steps title="Бага дүнтэй нэхэмжлэл (тусгайлсан журам) бол" steps={courtSteps({ quick: true }).slice(0, 2)} laws={live} />
          <Steps title="Төрийн байгууллагад гомдол гаргасны дараа" steps={AFTER_OFFICE} laws={live} />
          <Steps title="Ажлын маргаанаар комисс, гурван талт хороонд хандсаны дараа" steps={AFTER_COMMISSION} laws={live} />
        </section>

        <Stats stats={stats} />

        <div className="mt-12">
          <LegalAid laws={oldAid.length ? {} : live} />
        </div>

        <section className="mt-12 card p-5 sm:p-6">
          <h2 className="text-lg font-bold">Цааш нь</h2>
          <ul className="mt-3 space-y-2 text-[15px]">
            <li>
              <Link href="/huuli" className="link">
                Хуулийн сангаас заалтаа хайх
              </Link>
            </li>
            {chat && (
              <li>
                <Link href="/chat" className="link">
                  Хуульд юу гэж заасныг AI чатаас асуух
                </Link>
              </li>
            )}
            <li>
              <Link href="/services/gomdol" className="link">
                Шаардах бичиг, гомдол, нэхэмжлэлээ бичүүлэх
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
