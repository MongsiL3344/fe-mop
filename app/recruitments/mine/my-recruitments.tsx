"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireLogin } from "@/components/require-login";
import { Chip, ErrorText, PageLoading, cardClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { MY_RECRUITMENT_STATUS_LABEL, formatDate, type MyRecruitment } from "@/lib/types";

export function MyRecruitments() {
  return (
    <RequireLogin>
      <MyRecruitmentsContent />
    </RequireLogin>
  );
}

// 내가 올린 공고 기록. 모집 중인 공고만 들어갈 수 있고, 마감·취소된 공고는 기록으로만 남는다
function MyRecruitmentsContent() {
  const [items, setItems] = useState<MyRecruitment[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ items: MyRecruitment[] }>("/recruitments/mine")
      .then((res) => setItems(res.items))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">내 공고</h1>
        <p className="mt-1 text-sm text-slate-500">내가 올린 모집 공고 기록이에요. 모집 중인 공고에서 지원서를 볼 수 있어요.</p>
      </div>
      {error ? (
        <ErrorText message={error} />
      ) : !items ? (
        <PageLoading />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="font-semibold text-slate-700">아직 올린 공고가 없어요</p>
          <Link href="/" className="mt-2 inline-block text-sm font-semibold text-indigo-600 hover:underline">
            내 프로젝트에서 공고 올리기 →
          </Link>
        </div>
      ) : (
        <ul className={`${cardClass} divide-y divide-slate-100 p-0`}>
          {items.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
              <span className="w-16 shrink-0">
                <Chip tone={r.status === "OPEN" ? "emerald" : r.status === "SELECTING" ? "amber" : "slate"}>{MY_RECRUITMENT_STATUS_LABEL[r.status]}</Chip>
              </span>
              <div className="min-w-0 flex-1">
                {r.status === "OPEN" || r.status === "SELECTING" ? (
                  <Link href={`/recruitments/${r.id}`} className="font-semibold hover:text-indigo-600">
                    {r.title}
                  </Link>
                ) : (
                  <p className="font-semibold text-slate-500">{r.title}</p>
                )}
                <p className="mt-0.5 text-xs text-slate-500">
                  {r.project.name} · {formatDate(r.createdAt)} 등록
                  {r.status === "CLOSED" && r.closedAt && <> · {formatDate(r.closedAt)} 마감</>}
                  {r.status === "CANCELED" && r.deletedAt && <> · {formatDate(r.deletedAt)} 취소</>}
                </p>
              </div>
              {(r.status === "OPEN" || r.status === "SELECTING") && (
                <Link href={`/recruitments/${r.id}/applications`} className="text-sm font-semibold text-indigo-600 hover:underline">
                  {r.status === "SELECTING" ? "선발 현황 →" : "지원서 보기 →"}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
