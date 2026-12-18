"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Chip, ErrorText, PageLoading, cardClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { MEETING_TYPE_LABEL, PURPOSE_LABEL, formatDate, type Recruitment } from "@/lib/types";

// 공고 상세는 비로그인도 볼 수 있다
export function RecruitmentDetail() {
  const { id } = useParams<{ id: string }>();
  const { me } = useAuth();
  const [recruitment, setRecruitment] = useState<Recruitment | null>(null);
  const [error, setError] = useState<string | null>(null);
  // 조회할 때마다 조회 수가 오르므로, 개발 모드(StrictMode)의 effect 두 번 실행으로 두 번 요청하지 않게 막는다
  const requestedId = useRef<string | null>(null);

  useEffect(() => {
    if (requestedId.current === id) return;
    requestedId.current = id;
    api<Recruitment>(`/recruitments/${id}`)
      .then(setRecruitment)
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  if (error)
    return (
      <div className="mx-auto max-w-md space-y-4 py-10 text-center">
        <ErrorText message={error} />
        <Link href="/" className="text-sm font-semibold text-indigo-600 hover:underline">
          홈으로
        </Link>
      </div>
    );
  if (!recruitment) return <PageLoading />;

  const { project } = recruitment;
  const isLeader = me?.id === project.leader.id;
  const closed = recruitment.closedAt !== null;
  const totalCount = recruitment.positions.reduce((sum, p) => sum + p.count, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <article className="space-y-6">
        <section className={cardClass}>
          <div className="flex flex-wrap items-center gap-2">
            {closed ? <Chip tone="slate">모집 마감</Chip> : <Chip tone="emerald">모집 중</Chip>}
            {isLeader && <Chip tone="indigo">내 공고</Chip>}
          </div>
          <h1 className="mt-3 text-2xl font-bold leading-snug">{recruitment.title}</h1>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-500">
            <span>{project.leader.nickname}</span>
            <span>·</span>
            <span>{formatDate(recruitment.createdAt)} 등록</span>
            <span>·</span>
            <span>조회 {recruitment.viewCount}</span>
          </div>
          {recruitment.closedAt && (
            <p className="mt-4 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">{formatDate(recruitment.closedAt)}에 마감된 공고예요.</p>
          )}
          <div className="mt-6 whitespace-pre-wrap break-words leading-7 text-slate-800">{recruitment.description}</div>
        </section>
      </article>

      <aside className="space-y-6">
        <section className={cardClass}>
          <h2 className="font-bold">모집 포지션</h2>
          <p className="mt-1 text-xs text-slate-500">총 {totalCount}명 모집</p>
          <ul className="mt-3 space-y-2">
            {recruitment.positions.map((p) => (
              <li key={p.projectPositionId} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
                <span className="font-medium">{p.name}</span>
                <span className="text-slate-600">{p.count}명</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={cardClass}>
          <h2 className="font-bold">프로젝트 정보</h2>
          <p className="mt-3 text-lg font-semibold">{project.name}</p>
          {project.description && <p className="mt-1 line-clamp-4 whitespace-pre-wrap text-sm text-slate-500">{project.description}</p>}
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">목적</dt>
              <dd className="font-medium">{PURPOSE_LABEL[project.purpose]}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">예상 기간</dt>
              <dd className="font-medium">{project.duration}개월</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">진행 방식</dt>
              <dd className="font-medium">{MEETING_TYPE_LABEL[project.meetingType]}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">팀장</dt>
              <dd className="font-medium">{project.leader.nickname}</dd>
            </div>
          </dl>
          {project.techStacks.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {project.techStacks.map((t) => (
                <Chip key={t.id}>{t.name}</Chip>
              ))}
            </div>
          )}
          {isLeader && (
            <Link href={`/projects/${project.id}`} className="mt-5 block text-center text-sm font-semibold text-indigo-600 hover:underline">
              프로젝트 관리로 이동 →
            </Link>
          )}
        </section>
      </aside>
    </div>
  );
}
