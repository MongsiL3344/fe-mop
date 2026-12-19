"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProfileForm } from "@/components/profile-form";
import { RequireLogin } from "@/components/require-login";
import { cardClass, secondaryButtonClass } from "@/components/ui";
import { useAuth } from "@/lib/auth";

export default function ProfileEditPage() {
  return (
    <RequireLogin>
      <ProfileEditContent />
    </RequireLogin>
  );
}

function ProfileEditContent() {
  const router = useRouter();
  const { me, profile, refresh } = useAuth();
  const back = me ? `/users/${me.id}` : "/";

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">프로필 수정</h1>
      <div className={`${cardClass} mt-6`}>
        <ProfileForm
          initial={profile}
          submitLabel="저장"
          onSaved={async () => {
            await refresh();
            router.push(back);
          }}
          secondary={
            <Link href={back} className={secondaryButtonClass}>
              취소
            </Link>
          }
        />
      </div>
    </div>
  );
}
