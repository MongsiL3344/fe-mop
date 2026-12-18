"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RequireLogin } from "@/components/require-login";
import { Chip, ErrorText, PageLoading, cardClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import {
  APPLICATION_STATUS_LABEL,
  formatDate,
  formatDateTime,
  type ApplicationStatus,
  type RecruitmentApplications,
} from "@/lib/types";

const STATUS_TONE: Record<ApplicationStatus, "slate" | "indigo" | "emerald" | "amber"> = {
  SUBMITTED: "indigo",
  ACCEPTED: "emerald",
  INACTIVE: "slate",
  REPLACED: "slate",
};

export function ApplicationsTable() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequireLogin>
      <ApplicationsTableContent recruitmentId={id} />
    </RequireLogin>
  );
}

// 팀장용 지원서 표. 행을 누르면 지원서 상세로 간다
function ApplicationsTableContent({ recruitmentId }: { recruitmentId: string }) {
  const router = useRouter();
  const [data, setData] = useState<RecruitmentApplications | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<RecruitmentApplications>(`/recruitments/${recruitmentId}/applications`)
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, [recruitmentId]);

  if (error)
    return (
      <div className="mx-auto max-w-md space-y-4 py-10 text-center">
        <ErrorText message={error} />
        <Link href="/recruitments/mine" className="text-sm font-semibold text-indigo-600 hover:underline">
          내 공고로 돌아가기
        </Link>
      </div>
    );
  if (!data) return <PageLoading />;

  const { recruitment, items } = data;
  const edited = recruitment.editedAt !== null;
  const open = (applicationId: string) => router.push(`/applications/${applicationId}`);

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/recruitments/${recruitment.id}`} className="text-sm text-slate-500 hover:text-slate-900">
          ← {recruitment.title}
        </Link>
        <h1 className="mt-3 text-2xl font-bold">지원서</h1>
        <p className="mt-1 text-sm text-slate-500">
          총 <b className="text-slate-900">{items.length}</b>명 지원
          {recruitment.editedAt && <> · 공고를 {formatDateTime(recruitment.editedAt)}에 수정했어요. 수정 이전/이후를 함께 표시해요.</>}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="font-semibold text-slate-700">아직 들어온 지원서가 없어요</p>
        </div>
      ) : (
        <div className={`${cardClass} overflow-x-auto p-0`}>
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3">닉네임</th>
                <th scope="col" className="px-5 py-3">지원 직무</th>
                {edited && <th scope="col" className="px-5 py-3">공고 수정</th>}
                <th scope="col" className="px-5 py-3">지원 일시</th>
                <th scope="col" className="px-5 py-3">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => open(row.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") open(row.id);
                  }}
                  tabIndex={0}
                  aria-label={`${row.applicant.nickname} 지원서 열기`}
                  className="cursor-pointer transition hover:bg-indigo-50/50 focus:bg-indigo-50/50 focus:outline-none"
                >
                  <td className="px-5 py-3.5">
                    <span className="font-medium text-slate-900">{row.applicant.deleted ? "탈퇴한 사용자" : row.applicant.nickname}</span>
                    {row.reapplied && (
                      <span className="ml-2">
                        <Chip tone="amber">재지원</Chip>
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    {row.position.name}
                    {row.positionRemoved && <span className="ml-2 text-xs text-amber-700">모집에서 빠진 포지션</span>}
                  </td>
                  {edited && (
                    <td className="px-5 py-3.5">
                      {row.editPhase === "AFTER" ? (
                        <span className="font-medium text-slate-900">이후</span>
                      ) : (
                        <span className="text-slate-400">이전</span>
                      )}
                    </td>
                  )}
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500" title={formatDateTime(row.createdAt)}>
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <Chip tone={STATUS_TONE[row.status]}>{APPLICATION_STATUS_LABEL[row.status]}</Chip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
