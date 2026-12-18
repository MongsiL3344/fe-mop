"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProjectCard } from "@/components/project-card";
import { RequireLogin } from "@/components/require-login";
import { ErrorText, PageLoading, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { MyProject } from "@/lib/types";

export default function HomePage() {
  return (
    <RequireLogin>
      <MyProjects />
    </RequireLogin>
  );
}

function MyProjects() {
  const { me } = useAuth();
  const [projects, setProjects] = useState<MyProject[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ items: MyProject[] }>("/projects")
      .then((res) => setProjects(res.items))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">안녕하세요, {me?.nickname}님</p>
          <h1 className="mt-1 text-2xl font-bold">내 프로젝트</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/recruitments/mine" className={secondaryButtonClass}>
            내 공고 기록
          </Link>
          <Link href="/projects/new" className={primaryButtonClass}>
            + 새 프로젝트
          </Link>
        </div>
      </div>

      <ErrorText message={error} />
      {!projects && !error && <PageLoading />}
      {projects && projects.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-lg font-semibold">아직 참여 중인 프로젝트가 없어요</p>
          <p className="mt-2 text-sm text-slate-500">프로젝트를 만들고 팀장이 되어 팀원을 모집해 보세요</p>
          <Link href="/projects/new" className={`${primaryButtonClass} mt-6`}>
            첫 프로젝트 만들기
          </Link>
        </div>
      )}
      {projects && projects.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      )}
    </div>
  );
}
