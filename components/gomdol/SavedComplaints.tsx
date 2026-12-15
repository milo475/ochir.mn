"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dateMn } from "@/lib/geree/date";
import { loadSaved, type SavedComplaint } from "./storage";

/** Энэ хөтөч дээр хадгалагдсан өмнөх гомдлууд */
export function SavedComplaints() {
  const [list, setList] = useState<SavedComplaint[]>([]);
  useEffect(() => setList(loadSaved()), []);
  if (!list.length) return null;
  return (
    <section aria-labelledby="saved-h" className="card p-5">
      <h2 id="saved-h" className="text-base font-bold">
        Миний гомдлууд <span className="text-[13px] font-normal text-muted">(энэ төхөөрөмж дээр)</span>
      </h2>
      <ul className="mt-3 divide-y divide-line">
        {list.map((c) => (
          <li key={c.id}>
            <Link href={`/gomdol/${c.token}`} className="flex min-h-[44px] items-center justify-between gap-3 py-2 text-[15px] text-ink hover:underline">
              <span>{c.type}</span>
              <span className="text-[13px] text-muted">{dateMn(c.createdAt)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
