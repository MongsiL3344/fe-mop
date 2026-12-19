"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { cardClass, primaryButtonClass } from "./ui";

// 프로필 등록 화면 주소. 등록을 마치면 next(같은 사이트 안의 경로)로 돌아온다
export const profileSetupHref = (next: string) => `/profile/setup?next=${encodeURIComponent(next)}`;

export function ProfileRequiredNotice({ next, action }: { next: string; action: string }) {
  return (
    <div className={`${cardClass} mx-auto max-w-md text-center`}>
      <h1 className="text-lg font-bold">프로필을 먼저 등록해 주세요</h1>
      <p className="mt-2 text-sm text-slate-500">
        {action}은(는) 프로필을 모두 채운 뒤에 할 수 있어요. 닉네임, 한 줄 소개, 링크, 관심 포지션, 기술 스택을 입력해 주세요.
      </p>
      <Link href={profileSetupHref(next)} className={`${primaryButtonClass} mt-5 inline-block`}>
        프로필 등록하기
      </Link>
    </div>
  );
}

// 프로필을 모두 채운 사용자에게만 children을 보여 준다(RequireLogin 안에서 쓴다). 서버도 같은 조건으로 403을 준다
export function RequireProfile({ next, action, children }: { next: string; action: string; children: ReactNode }) {
  const { profileComplete } = useAuth();
  if (!profileComplete) return <ProfileRequiredNotice next={next} action={action} />;
  return <>{children}</>;
}
