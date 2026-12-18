"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RecruitmentCard } from "@/components/recruitment-card";
import { ErrorText, PageLoading, secondaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { RecruitmentPage } from "@/lib/types";

// 모집게시판. 누구나 볼 수 있고 최신순. 페이지는 ?page=로 주소에 남겨 뒤로 가기가 자연스럽게 한다
export function RecruitmentBoard() {
  const searchParams = useSearchParams();
  const parsed = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;

  // 응답은 요청한 페이지와 함께 보관해, 페이지가 바뀌면 이전 결과 대신 로딩을 보여준다
  const [result, setResult] = useState<{ page: number; data: RecruitmentPage } | null>(null);
  const [error, setError] = useState<{ page: number; message: string } | null>(null);

  useEffect(() => {
    api<RecruitmentPage>(`/recruitments?page=${page}`)
      .then((data) => setResult({ page, data }))
      .catch((err) => setError({ page, message: errorMessage(err) }));
  }, [page]);

  const data = result?.page === page ? result.data : null;
  const loadError = error?.page === page ? error.message : null;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">공고 찾기</h1>
        <p className="mt-1 text-sm text-slate-500">지금 팀원을 찾고 있는 프로젝트를 최신순으로 모아 봤어요</p>
      </div>

      {loadError ? (
        <ErrorText message={loadError} />
      ) : !data ? (
        <PageLoading />
      ) : data.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="font-semibold text-slate-700">{page === 1 ? "아직 등록된 공고가 없어요" : "이 페이지에는 공고가 없어요"}</p>
          <p className="mt-1 text-sm text-slate-500">프로젝트를 만들고 첫 공고를 올려 보세요</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            공고 <b className="text-slate-900">{data.total}</b>개
          </p>
          <ul className="grid gap-4 sm:grid-cols-2">
            {data.items.map((r) => (
              <li key={r.id}>
                <RecruitmentCard recruitment={r} />
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <nav aria-label="페이지" className="flex items-center justify-center gap-3 text-sm">
              {page > 1 ? (
                <Link href={`/recruitments?page=${page - 1}`} className={secondaryButtonClass}>
                  이전
                </Link>
              ) : (
                <span className={`${secondaryButtonClass} pointer-events-none opacity-40`}>이전</span>
              )}
              <span className="text-slate-600">
                {page} / {totalPages}
              </span>
              {page < totalPages ? (
                <Link href={`/recruitments?page=${page + 1}`} className={secondaryButtonClass}>
                  다음
                </Link>
              ) : (
                <span className={`${secondaryButtonClass} pointer-events-none opacity-40`}>다음</span>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
