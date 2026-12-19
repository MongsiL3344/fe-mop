"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ProfileForm } from "@/components/profile-form";
import { RequireLogin } from "@/components/require-login";
import { cardClass, secondaryButtonClass } from "@/components/ui";
import { useAuth } from "@/lib/auth";

// 등록을 마치고 돌아갈 곳. 같은 사이트 안의 경로만 허용한다(다른 사이트로 보내는 주소는 무시)
const safeNext = (next: string | null) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/");

export function ProfileSetup() {
  return (
    <RequireLogin>
      <ProfileSetupContent />
    </RequireLogin>
  );
}

// 로그인·가입 직후 보이는 프로필 등록 화면. "나중에 하기"로 둘러볼 수 있지만, 프로젝트 만들기·공고 등록·지원은 등록 뒤에 할 수 있다
function ProfileSetupContent() {
  const router = useRouter();
  const { profile, refresh } = useAuth();
  const next = safeNext(useSearchParams().get("next"));

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">프로필을 등록해 주세요</h1>
      <p className="mt-1 text-sm text-slate-500">
        프로젝트 만들기, 공고 등록, 공고 지원은 프로필을 모두 채운 뒤에 할 수 있어요. 팀장은 지원서와 함께 이 프로필을 봐요.
      </p>
      <div className={`${cardClass} mt-6`}>
        <ProfileForm
          initial={profile}
          submitLabel="등록하고 시작하기"
          onSaved={async () => {
            await refresh();
            router.push(next);
          }}
          secondary={
            <Link href="/" className={secondaryButtonClass}>
              나중에 하기
            </Link>
          }
        />
      </div>
    </div>
  );
}
