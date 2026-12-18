"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { RequireLogin } from "@/components/require-login";
import { ErrorText, PageLoading, cardClass, inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Project, Recruitment } from "@/lib/types";

export function NewRecruitmentForm() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequireLogin>
      <FormContent projectId={id} />
    </RequireLogin>
  );
}

const TITLE_MAX = 100;
const DESCRIPTION_MAX = 5000;

function FormContent({ projectId }: { projectId: string }) {
  const router = useRouter();
  const { me } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  // 프로젝트 포지션 id → 모집 인원. 목록에 있는 포지션만 모집한다
  const [counts, setCounts] = useState<Record<string, number>>({});

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api<Project>(`/projects/${projectId}`)
      .then(setProject)
      .catch((err) => setLoadError(errorMessage(err)));
  }, [projectId]);

  if (loadError) return <ErrorText message={loadError} />;
  if (!project) return <PageLoading />;

  if (me?.id !== project.leader.id) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-10 text-center">
        <ErrorText message="프로젝트 팀장만 공고를 등록할 수 있어요" />
        <Link href={`/projects/${projectId}`} className="text-sm font-semibold text-indigo-600 hover:underline">
          프로젝트로 돌아가기
        </Link>
      </div>
    );
  }

  const togglePosition = (projectPositionId: string) => {
    setCounts((prev) => {
      const next = { ...prev };
      if (projectPositionId in next) delete next[projectPositionId];
      else next[projectPositionId] = 1;
      return next;
    });
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const positions = Object.entries(counts).map(([projectPositionId, count]) => ({ projectPositionId, count }));
    if (positions.length === 0) return setError("모집할 포지션을 하나 이상 골라 주세요");

    setSubmitting(true);
    try {
      const recruitment = await api<Recruitment>("/recruitments", {
        method: "POST",
        body: JSON.stringify({ projectId, title, description, positions }),
      });
      router.push(`/recruitments/${recruitment.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/projects/${projectId}`} className="text-sm text-slate-500 hover:text-slate-900">
        ← {project.name}
      </Link>
      <h1 className="mt-3 text-2xl font-bold">모집 공고 등록</h1>
      <p className="mt-1 text-sm text-slate-500">
        공고를 등록하면 누구나 볼 수 있어요. 이미 열려 있는 공고가 있으면 그 공고는 마감되고 새 공고로 바뀌어요.
      </p>

      <form onSubmit={onSubmit} className={`${cardClass} mt-6 space-y-6`}>
        <div>
          <label htmlFor="title" className={labelClass}>
            제목 <span className="text-red-500">*</span>
          </label>
          <input id="title" required maxLength={TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="예) 함께 MOP을 만들 프론트엔드 개발자를 찾아요" />
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="description" className={labelClass}>
              본문 <span className="text-red-500">*</span>
            </label>
            <span className="text-xs text-slate-400">
              {[...description].length}/{DESCRIPTION_MAX}
            </span>
          </div>
          <textarea
            id="description"
            required
            rows={10}
            maxLength={DESCRIPTION_MAX}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
            placeholder={"프로젝트 소개, 하는 일, 원하는 팀원, 진행 방식 등을 자유롭게 적어 주세요"}
          />
        </div>

        <fieldset>
          <legend className={labelClass}>
            모집 포지션과 인원 <span className="text-red-500">*</span>
          </legend>
          <p className="mb-3 text-xs text-slate-500">모집 인원은 포지션의 남은 자리(팀 정원 − 현재 팀원)를 넘을 수 없어요.</p>
          {project.positions.length === 0 ? (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">이 프로젝트에는 포지션이 없어서 공고를 등록할 수 없어요.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {project.positions.map((p) => {
                const selected = p.id in counts;
                return (
                  <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                    <label className="flex cursor-pointer items-center gap-3">
                      <input type="checkbox" checked={selected} onChange={() => togglePosition(p.id)} className="h-4 w-4 accent-indigo-600" />
                      <span className="font-medium">{p.position.name}</span>
                      <span className="text-xs text-slate-400">팀 정원 {p.capacity}명</span>
                    </label>
                    {selected && (
                      <label className="flex shrink-0 items-center gap-2 whitespace-nowrap text-slate-500">
                        모집
                        <input
                          type="number"
                          min={1}
                          max={p.capacity}
                          value={counts[p.id]}
                          onChange={(e) => setCounts((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))}
                          aria-label={`${p.position.name} 모집 인원`}
                          className={`${inputClass} w-20`}
                        />
                        명
                      </label>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </fieldset>

        <ErrorText message={error} />
        <div className="flex justify-end gap-2">
          <Link href={`/projects/${projectId}`} className={secondaryButtonClass}>
            취소
          </Link>
          <button type="submit" disabled={submitting || project.positions.length === 0} className={primaryButtonClass}>
            {submitting ? "등록 중..." : "공고 등록"}
          </button>
        </div>
      </form>
    </div>
  );
}
