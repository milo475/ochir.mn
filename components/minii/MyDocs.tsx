"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dateMn } from "@/lib/geree/date";
import { messengerUrl } from "@/lib/site";
import { allSaved, type SavedDoc } from "./saved";

/** Захиалсан бичгүүдийн жагсаалт; хадгалсан зүйл алга бол хаанаас олохыг хэлнэ */
export function MyDocs() {
  const [list, setList] = useState<SavedDoc[] | null>(null);
  useEffect(() => setList(allSaved()), []);
  // Хөтчийн санах ойг уншиж дуустал «алга» гэж эндүүрүүлэхгүй
  if (!list) return <div className="card min-h-[180px]" aria-hidden="true" />;
  if (!list.length) {
    return (
      <div className="card p-5 sm:p-8" role="status">
        <h2 className="text-xl font-bold">Энэ төхөөрөмж дээр хадгалсан бичиг алга байна</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">
          <li>Өөр утас, компьютерээс захиалсан бол тэр төхөөрөмж дээрээ энэ хуудсыг нээгээрэй.</li>
          <li>Захиалгын линкээ хадгалсан бол түүгээрээ шууд орж болно.</li>
          <li>
            Олохгүй байвал бидэнд{" "}
            <a href={messengerUrl} target="_blank" rel="noopener noreferrer" className="link">
              Messenger-ээр бичээрэй
            </a>
            .
          </li>
        </ul>
        <Link href="/#songolt" className="btn-primary mt-6">
          Шинээр эхлэх
        </Link>
      </div>
    );
  }
  return (
    <ul className="card divide-y divide-line">
      {list.map((d) => (
        <li key={d.href}>
          <Link href={d.href} className="flex min-h-[64px] items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-bg">
            <span className="min-w-0">
              <span className="block text-[16px] font-semibold text-ink">{d.type}</span>
              <span className="block text-[14px] text-muted">
                {d.service} · {dateMn(d.createdAt)}
              </span>
            </span>
            <span className="link shrink-0 text-[15px]">Нээх</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
