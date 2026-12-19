"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ErrorText, cardClass, inputClass, labelClass, primaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const { me, profileComplete, refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // 로그인했으면 홈으로. 프로필을 다 채우지 않았으면 먼저 프로필 등록 화면으로
  useEffect(() => {
    if (me) router.replace(profileComplete ? "/" : "/profile/setup");
  }, [me, profileComplete, router]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api("/users/login", { method: "POST", body: JSON.stringify({ email, password }) });
      // 이동은 위 useEffect가 프로필 완성 여부를 보고 한다
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto mt-10 max-w-sm">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold">다시 오신 걸 환영해요</h1>
        <p className="mt-2 text-sm text-slate-500">로그인하고 프로젝트 팀원을 모집해 보세요</p>
      </div>
      <form onSubmit={onSubmit} className={`${cardClass} space-y-4`}>
        <div>
          <label htmlFor="email" className={labelClass}>
            이메일
          </label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="password" className={labelClass}>
            비밀번호
          </label>
          <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </div>
        <ErrorText message={error} />
        <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>
          {submitting ? "로그인 중..." : "로그인"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        아직 계정이 없나요?{" "}
        <Link href="/signup" className="font-semibold text-indigo-600 hover:underline">
          회원가입
        </Link>
      </p>
    </div>
  );
}
