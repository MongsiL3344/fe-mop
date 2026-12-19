"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RequireLogin } from "@/components/require-login";
import { Chip, ErrorText, PageLoading, cardClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  MEETING_TYPE_LABEL,
  PURPOSE_LABEL,
  formatDate,
  type Project,
  type ProjectMemberItem,
  type RecruitmentPage,
  type RecruitmentSummary,
} from "@/lib/types";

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
  // 이 프로젝트의 열린 공고(프로젝트당 하나). undefined = 아직 불러오는 중, null = 없음
  const [openRecruitment, setOpenRecruitment] = useState<RecruitmentSummary | null | undefined>(undefined);

  useEffect(() => {
    api<Project>(`/projects/${id}`)
      .then(setProject)
      .catch((err) => setError(errorMessage(err)));
    // 최신순 첫 페이지에서 열린 공고를 찾는다. 실패해도 프로젝트 화면은 그대로 보여준다
    api<RecruitmentPage>(`/recruitments?projectId=${id}`)
      .then((page) => setOpenRecruitment(page.items.find((r) => r.closedAt === null) ?? null))
      .catch(() => setOpenRecruitment(null));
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

      {openRecruitment !== undefined && (openRecruitment || isLeader) && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-indigo-50 p-6">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-indigo-950">팀원 모집</h2>
            {openRecruitment ? (
              <p className="mt-1 text-sm text-indigo-900/70">
                {openRecruitment.selectionConfirmedAt ? "선발 중인 공고" : "모집 중인 공고"} · <span className="font-semibold text-indigo-950">{openRecruitment.title}</span> ·{" "}
                {formatDate(openRecruitment.createdAt)} 등록
              </p>
            ) : (
              <p className="mt-1 text-sm text-indigo-900/70">모집 공고를 올려 함께할 팀원을 찾아보세요</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {openRecruitment && (
              <Link href={`/recruitments/${openRecruitment.id}`} className={primaryButtonClass}>
                공고 보기
              </Link>
            )}
            {isLeader && openRecruitment && (
              <Link href={`/recruitments/${openRecruitment.id}/applications`} className={secondaryButtonClass}>
                지원서 보기
              </Link>
            )}
            {/* 선발 중에는 새 공고를 올릴 수 없다(서버도 409) */}
            {isLeader && !openRecruitment?.selectionConfirmedAt && (
              <Link
                href={`/projects/${project.id}/recruitments/new`}
                className={openRecruitment ? secondaryButtonClass : primaryButtonClass}
              >
                {openRecruitment ? "새 공고로 바꾸기" : "공고 등록"}
              </Link>
            )}
          </div>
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

      <ProjectMembers projectId={project.id} />
    </div>
  );
}

// 팀원 목록. 프로젝트 팀원만 볼 수 있다(이 화면도 팀원만 열 수 있음)
function ProjectMembers({ projectId }: { projectId: string }) {
  const [members, setMembers] = useState<ProjectMemberItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ items: ProjectMemberItem[] }>(`/projects/${projectId}/members`)
      .then((res) => setMembers(res.items))
      .catch((err) => setError(errorMessage(err)));
  }, [projectId]);

  return (
    <section className={cardClass} aria-label="팀원">
      <h2 className="text-lg font-bold">
        팀원 {members && <span className="text-base font-medium text-slate-500">{members.length}명</span>}
      </h2>
      {error ? (
        <ErrorText message={error} />
      ) : !members ? (
        <p className="mt-3 text-sm text-slate-400">불러오는 중...</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-3 text-sm">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                {(m.deleted ? "?" : m.nickname).slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-slate-900">
                  {m.deleted ? (
                    "탈퇴한 사용자"
                  ) : (
                    <Link href={`/users/${m.id}`} className="hover:text-indigo-600 hover:underline">
                      {m.nickname}
                    </Link>
                  )}
                  {m.role === "LEADER" && (
                    <span className="ml-2">
                      <Chip tone="indigo">팀장</Chip>
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-500">
                  {m.position ? m.position.name : m.role === "LEADER" ? "프로젝트 팀장" : "포지션 없음"} · {formatDate(m.joinedAt)} 합류
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
