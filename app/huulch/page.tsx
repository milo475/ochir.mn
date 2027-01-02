import type { Metadata } from "next";
import { ContractDocument } from "@/components/bichuuleh/ContractDocument";
import { LetterDocument } from "@/components/gomdol/LetterDocument";
import { ClaimDocument } from "@/components/gomdol/v2/ClaimDocument";
import { ReportDocument } from "@/components/gomdol/v2/ReportDocument";
import { ReportView } from "@/components/geree/ReportView";
import { compose } from "@/lib/bichuuleh/compose";
import { displayAnswer, visibleIn } from "@/lib/bichuuleh/questions";
import { kindLabel } from "@/lib/geree/check/kinds";
import { dateTimeMn } from "@/lib/geree/date";
import { claimModel, demandLetter, EMPTY_ME, reportModel } from "@/lib/gomdol/v2/docs";
import { PAPER_TITLE } from "@/lib/gomdol/v3/brief";
import { claimOf, flowOf, letterOf, officeOf, type FlowPaper } from "@/lib/gomdol/v3/flow";
import { isLawyer } from "@/lib/huulch/auth";
import { getReviewDeps } from "@/lib/huulch/deps";
import type { LawyerDoc } from "@/lib/huulch/docs";
import type { ReviewRecord } from "@/lib/huulch/store";
import { orderNo } from "@/lib/order-no";
import { lawyerLogout } from "./actions";
import { AnswerForm, LawyerLogin } from "./Forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Хуульч", robots: { index: false, follow: false } };

/** Хуульчийн ажлын хуудас: төлсөн хяналтууд, бичиг нь, хариу бичих */
export default async function LawyerPage() {
  if (!(await isLawyer()))
    return (
      <div className="container-page min-h-dvh py-8">
        <div className="card mx-auto mt-20 max-w-sm p-8">
          <h1 className="text-center text-xl font-bold">Хуульч нэвтрэх</h1>
          <LawyerLogin />
        </div>
      </div>
    );
  const d = getReviewDeps();
  const rows = await d.store.listForLawyer(50);
  const full = await Promise.all(rows.map(async (r) => ({ r, doc: await d.doc(r.kind, r.refId) })));
  // Хүлээж байгааг хугацаагаар нь, дараа нь хариулсныг
  const waiting = full.filter((x) => x.r.status === "PAID").sort((a, b) => (a.r.dueAt?.getTime() ?? 0) - (b.r.dueAt?.getTime() ?? 0));
  const done = full.filter((x) => x.r.status === "ANSWERED");
  return (
    <div className="container-page min-h-dvh py-8">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">Хяналт</h1>
          <form action={lawyerLogout}>
            <button className="btn-ghost min-h-[44px] text-sm">Гарах</button>
          </form>
        </header>
        <p className="text-[15px] leading-relaxed">
          Хариу илгээмэгц хүний нууц хуудсанд шууд харагдана. Хүнд мэдэгдэл очдоггүй тул дараа нь утсаар нь хэлээрэй. Эдгээр нь хувийн бичиг: хуулж тараахгүй, өөр хүнд үзүүлэхгүй.
        </p>
        <List title={`Хариу хүлээж байгаа (${waiting.length})`} items={waiting} empty="Хүлээж байгаа хяналт алга." open />
        <List title={`Хариулсан (${done.length})`} items={done} empty="Хариулсан хяналт алга." />
      </div>
    </div>
  );
}

function List({ title, items, empty, open = false }: { title: string; items: { r: ReviewRecord; doc: LawyerDoc | null }[]; empty: string; open?: boolean }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">{title}</h2>
      {items.length === 0 && <p className="card p-4 text-[15px]">{empty}</p>}
      {items.map(({ r, doc }) => (
        <details key={r.id} className="card p-5" open={open && items.length === 1}>
          <summary className="cursor-pointer text-[16px] font-bold text-ink">
            {orderNo(r.id)} · {r.kind === "geree" ? "Гэрээний тайлан" : "Гомдол"}
            {r.dueAt && r.status === "PAID" && <span className="font-normal"> · {dateTimeMn(r.dueAt)} хүртэл</span>}
          </summary>
          <div className="mt-4 space-y-5">
            <div className="space-y-1 text-[15px] leading-relaxed">
              <p>
                Утас: <a className="link" href={`tel:${r.phone}`}>{r.phone}</a>
              </p>
              <p className="whitespace-pre-wrap text-ink">
                <b>Асуулт:</b> {r.question}
              </p>
            </div>
            {doc ? <Doc doc={doc} id={r.id} /> : <p className="text-[15px] text-ink">Бичгийг нь одоо харах боломжгүй: хүн дахин бичүүлж байгаа байж магадгүй. Хэсэг хугацааны дараа дахин ороорой.</p>}
            <AnswerForm id={r.id} initial={r.answer ?? ""} />
          </div>
        </details>
      ))}
    </section>
  );
}

/** Бэлэн заалтаас угсарсан багц: хүний хариулт, бичиг бүр. Нэр, хаяг серверт байхгүй тул хоосон зайтай */
function flowParts({ input, laws, contract, transcript, pages, date }: Extract<LawyerDoc, { kind: "flow" }>): [string, React.ReactNode][] {
  const papers = [letterOf(input), officeOf(input), claimOf(input)].filter((p): p is FlowPaper => !!p && "input" in p);
  const answers = visibleIn(flowOf(input.kind)?.questions ?? [], input.answers).map((q) => [q.label, displayAnswer(q, input.answers[q.id])]);
  return [
    [
      "Хүний хариулт",
      <dl key="a" className="space-y-2 text-[15px] leading-relaxed">
        {[...answers, ["Өөрийнх нь үгээр", input.situation]].map(([k, v]) => (
          <div key={k}>
            <dt className="font-semibold text-ink">{k}</dt>
            <dd className="whitespace-pre-line">{v}</dd>
          </div>
        ))}
      </dl>,
    ],
    ...(contract ? [["Гэрээний тайлан", <ReportView key="c" report={contract} transcript={transcript} typeLabel={kindLabel(contract.key)} date={date.toISOString()} pages={pages} />] as [string, React.ReactNode]] : []),
    ...papers.map((p): [string, React.ReactNode] => [PAPER_TITLE[p.key], <ContractDocument key={p.key} m={compose(p.def, p.input, { version: 2, clauses: [], laws })} />]),
  ];
}

function Doc({ doc, id }: { doc: LawyerDoc; id: string }) {
  const parts: [string, React.ReactNode][] =
    doc.kind === "geree"
      ? [["Шалгалтын тайлан", <ReportView key="r" report={doc.report} transcript={doc.transcript} typeLabel={doc.typeLabel} date={doc.date.toISOString()} pages={doc.pages} />]]
      : doc.kind === "flow"
        ? flowParts(doc)
        : [
            ["Тайлан", <ReportDocument key="r" m={reportModel(doc.result, doc.input, doc.date)} id={`r-${id}`} />],
            ["Шаардлага", <LetterDocument key="l" m={demandLetter(doc.result, EMPTY_ME, doc.date)} id={`l-${id}`} />],
            [doc.result.kind === "labor" ? "Өргөдөл" : "Нэхэмжлэл", <ClaimDocument key="c" m={claimModel(doc.result, doc.input, EMPTY_ME, doc.date, null)} id={`c-${id}`} />],
          ];
  if (doc.transcript?.length)
    parts.push([
      "Гэрээний уншилт",
      <div key="t" className="space-y-3 whitespace-pre-wrap text-[15px] leading-relaxed">
        {doc.transcript.map((p) => (
          <p key={p.page}>{p.text}</p>
        ))}
      </div>,
    ]);
  return (
    <div className="divide-y divide-line border-y border-line">
      {parts.map(([t, x]) => (
        <details key={t}>
          <summary className="cursor-pointer py-3 text-[15px] font-semibold text-ink">{t}</summary>
          <div className="pb-4">{x}</div>
        </details>
      ))}
    </div>
  );
}
