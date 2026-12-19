"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Chip, ErrorText, PageLoading, cardClass, primaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { isProfileComplete, type UserProfile } from "@/lib/types";

// 사용자 프로필 보기. 프로필은 공개라 로그인하지 않아도 볼 수 있다
export function UserProfileView() {
  const { id } = useParams<{ id: string }>();
  const { me } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<UserProfile>(`/users/${id}`)
      .then(setProfile)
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
  if (!profile) return <PageLoading />;

  const isMe = me?.id === profile.id;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {isMe && !isProfileComplete(profile) && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          프로필이 아직 다 채워지지 않았어요. 프로젝트 만들기, 공고 등록, 공고 지원은 프로필을 모두 채운 뒤에 할 수 있어요.
        </p>
      )}
      <section className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xl font-bold text-indigo-700">
              {profile.nickname.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <h1 className="text-2xl font-bold">{profile.nickname}</h1>
              <p className="mt-1 text-slate-600">{profile.introduction ?? <span className="text-slate-400">한 줄 소개가 없어요</span>}</p>
            </div>
          </div>
          {isMe && (
            <Link href="/profile/edit" className={primaryButtonClass}>
              프로필 수정
            </Link>
          )}
        </div>

        <h2 className="mt-8 text-sm font-semibold text-slate-500">관심 포지션</h2>
        {profile.positions.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">없어요</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {profile.positions.map((p) => (
              <Chip key={p.id} tone="indigo">
                {p.name}
              </Chip>
            ))}
          </div>
        )}

        <h2 className="mt-6 text-sm font-semibold text-slate-500">기술 스택</h2>
        {profile.techStacks.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">없어요</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {profile.techStacks.map((t) => (
              <Chip key={t.id}>{t.name}</Chip>
            ))}
          </div>
        )}

        <h2 className="mt-6 text-sm font-semibold text-slate-500">링크</h2>
        {profile.links.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">없어요</p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-sm">
            {profile.links.map((link) => (
              <li key={link}>
                <a href={link} target="_blank" rel="noopener noreferrer" className="break-all text-indigo-600 hover:underline">
                  {link}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
