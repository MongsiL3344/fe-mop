"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RecruitmentStatusChip } from "@/components/recruitment-status-chip";
import { RecruitmentForm, type RecruitmentFormValues } from "@/components/recruitment-form";
import { Chip, ErrorText, PageLoading, cardClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { ApplyPanel } from "./apply-panel";
import { useAuth } from "@/lib/auth";
import { MEETING_TYPE_LABEL, PURPOSE_LABEL, formatDate, type Project, type ProjectPosition, type Recruitment } from "@/lib/types";

// 공고 상세는 비로그인도 볼 수 있다
export function RecruitmentDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { me, loading: authLoading } = useAuth();
  const [recruitment, setRecruitment] = useState<Recruitment | null>(null);
  const [error, setError] = useState<string | null>(null);
  // 수정 중이면 프로젝트 포지션(정원 포함)을 들고 있다. 수정 폼에서 고를 포지션 목록
  const [editPositions, setEditPositions] = useState<ProjectPosition[] | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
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
  // 선발을 확정한 뒤 마감 전: 새 지원·수정·삭제를 받지 않는다
  const selecting = !closed && recruitment.selectionConfirmedAt !== null;
  const totalCount = recruitment.positions.reduce((sum, p) => sum + p.count, 0);

  // 수정 폼을 열 때 프로젝트 포지션을 불러온다(공고에 없는 포지션도 새로 고를 수 있도록)
  const startEdit = async () => {
    setActionError(null);
    setBusy(true);
    try {
      const detail = await api<Project>(`/projects/${project.id}`);
      setEditPositions(detail.positions);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const onUpdate = async (values: RecruitmentFormValues) => {
    const updated = await api<Recruitment>(`/recruitments/${recruitment.id}`, {
      method: "PATCH",
      body: JSON.stringify(values),
    });
    setRecruitment(updated);
    setEditPositions(null);
  };

  const onDelete = async () => {
    if (!window.confirm("공고를 삭제할까요? 삭제한 공고는 되돌릴 수 없어요.")) return;
    setActionError(null);
    setBusy(true);
    try {
      await api(`/recruitments/${recruitment.id}`, { method: "DELETE" });
      router.push(`/projects/${project.id}`);
    } catch (err) {
      setActionError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <article className="space-y-6">
        {editPositions ? (
          <div className="space-y-3">
            <h1 className="text-xl font-bold">공고 수정</h1>
            <RecruitmentForm
              projectPositions={editPositions}
              initial={{
                title: recruitment.title,
                description: recruitment.description,
                positions: recruitment.positions.map(({ projectPositionId, count }) => ({ projectPositionId, count })),
              }}
              submitLabel="수정 저장"
              submittingLabel="저장 중..."
              onSubmit={onUpdate}
              cancel={
                <button type="button" onClick={() => setEditPositions(null)} className={secondaryButtonClass}>
                  취소
                </button>
              }
            />
          </div>
        ) : (
        <section className={cardClass}>
          <div className="flex flex-wrap items-center gap-2">
            <RecruitmentStatusChip recruitment={recruitment} />
            {isLeader && <Chip tone="indigo">내 공고</Chip>}
          </div>
          <h1 className="mt-3 text-2xl font-bold leading-snug">{recruitment.title}</h1>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-500">
            <Link href={`/users/${project.leader.id}`} className="hover:text-indigo-600 hover:underline">
              {project.leader.nickname}
            </Link>
            <span>·</span>
            <span>{formatDate(recruitment.createdAt)} 등록</span>
            {recruitment.editedAt && (
              <>
                <span>·</span>
                <span className="font-medium text-amber-700">{formatDate(recruitment.editedAt)} 수정됨</span>
              </>
            )}
            <span>·</span>
            <span>조회 {recruitment.viewCount}</span>
          </div>
          {recruitment.closedAt && (
            <p className="mt-4 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">{formatDate(recruitment.closedAt)}에 마감된 공고예요.</p>
          )}
          {selecting && (
            <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              선발이 진행 중이라 지원을 받지 않아요. 합격자의 합류 응답을 기다리고 있어요.
            </p>
          )}
          <div className="mt-6 whitespace-pre-wrap break-words leading-7 text-slate-800">{recruitment.description}</div>
          {isLeader && (
            <div className="mt-8 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <ErrorText message={actionError} />
              {!closed && (
                <Link href={`/recruitments/${recruitment.id}/applications`} className={`${primaryButtonClass} mr-auto`}>
                  지원서 보기
                </Link>
              )}
              {!closed && !selecting && (
                <button type="button" onClick={startEdit} disabled={busy} className={secondaryButtonClass}>
                  수정
                </button>
              )}
              {!selecting && (
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={busy}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  삭제
                </button>
              )}
            </div>
          )}
        </section>
        )}
      </article>

      <aside className="space-y-6">
        {!authLoading && !isLeader && <ApplyPanel recruitment={recruitment} me={me} />}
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
              <dd className="font-medium">
                <Link href={`/users/${project.leader.id}`} className="hover:text-indigo-600 hover:underline">
                  {project.leader.nickname}
                </Link>
              </dd>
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
