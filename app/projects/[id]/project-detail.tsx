"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RequireLogin } from "@/components/require-login";
import { Chip, ErrorText, PageLoading, cardClass, primaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { MEETING_TYPE_LABEL, PURPOSE_LABEL, type Project } from "@/lib/types";

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequireLogin>
      <ProjectDetailContent id={id} />
    </RequireLogin>
  );
}

function ProjectDetailContent({ id }: { id: string }) {
  const { me } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Project>(`/projects/${id}`)
      .then(setProject)
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  if (error)
    return (
      <div className="mx-auto max-w-md space-y-4 py-10 text-center">
        <ErrorText message={error} />
        <Link href="/" className="text-sm font-semibold text-indigo-600 hover:underline">
          내 프로젝트로 돌아가기
        </Link>
      </div>
    );
  if (!project) return <PageLoading />;

  const isLeader = me?.id === project.leader.id;

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-slate-500 hover:text-slate-900">
        ← 내 프로젝트
      </Link>

      <section className={cardClass}>
        <div className="flex flex-wrap items-center gap-2">
          {isLeader && <Chip tone="indigo">내가 팀장</Chip>}
          <Chip>{PURPOSE_LABEL[project.purpose]}</Chip>
          <Chip>{MEETING_TYPE_LABEL[project.meetingType]}</Chip>
          <Chip>{project.duration}개월</Chip>
        </div>
        <h1 className="mt-3 text-2xl font-bold">{project.name}</h1>
        <p className="mt-1 text-sm text-slate-500">팀장 {project.leader.nickname}</p>
        <p className="mt-4 whitespace-pre-wrap text-slate-700">{project.description ?? "소개가 없어요"}</p>
        {project.techStacks.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.techStacks.map((t) => (
              <Chip key={t.id}>{t.name}</Chip>
            ))}
          </div>
        )}
      </section>

      {isLeader && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50 p-6">
          <div>
            <h2 className="text-lg font-bold text-indigo-950">팀원 모집</h2>
            <p className="mt-1 text-sm text-indigo-900/70">모집 공고를 올려 함께할 팀원을 찾아보세요</p>
          </div>
          <Link href={`/projects/${project.id}/recruitments/new`} className={primaryButtonClass}>
            공고 등록
          </Link>
        </section>
      )}

      <section className={cardClass}>
        <h2 className="text-lg font-bold">포지션과 팀 정원</h2>
        {project.positions.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">정한 포지션이 없어요</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {project.positions.map((p) => (
              <li key={p.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm">
                <span className="font-medium">{p.position.name}</span>
                <span className="text-slate-500">정원 {p.capacity}명</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
