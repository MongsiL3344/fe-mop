"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RequireLogin } from "@/components/require-login";
import { RequireProfile } from "@/components/require-profile";
import { RecruitmentForm, type RecruitmentFormValues } from "@/components/recruitment-form";
import { ErrorText, PageLoading, secondaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Project, Recruitment } from "@/lib/types";

export function NewRecruitmentForm() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequireLogin>
      <RequireProfile next={`/projects/${id}/recruitments/new`} action="공고 등록">
        <FormContent projectId={id} />
      </RequireProfile>
    </RequireLogin>
  );
}

function FormContent({ projectId }: { projectId: string }) {
  const router = useRouter();
  const { me } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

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

  const onSubmit = async (values: RecruitmentFormValues) => {
    const recruitment = await api<Recruitment>("/recruitments", {
      method: "POST",
      body: JSON.stringify({ projectId, ...values }),
    });
    router.push(`/recruitments/${recruitment.id}`);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/projects/${projectId}`} className="text-sm text-slate-500 hover:text-slate-900">
        ← {project.name}
      </Link>
      <h1 className="mt-3 text-2xl font-bold">모집 공고 등록</h1>
      <p className="mt-1 mb-6 text-sm text-slate-500">
        공고를 등록하면 누구나 볼 수 있어요. 이미 열려 있는 공고가 있으면 그 공고는 마감되고 새 공고로 바뀌어요.
      </p>
      <RecruitmentForm
        projectPositions={project.positions}
        submitLabel="공고 등록"
        submittingLabel="등록 중..."
        onSubmit={onSubmit}
        cancel={
          <Link href={`/projects/${projectId}`} className={secondaryButtonClass}>
            취소
          </Link>
        }
      />
    </div>
  );
}
