"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ErrorText, cardClass, inputClass, labelClass, primaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function SignupPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    // 백엔드 규칙과 같은 검사를 먼저 해서 친절한 메시지를 보여준다
    if (password !== passwordConfirm) return setError("비밀번호가 서로 달라요");
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return setError("비밀번호는 영문자와 숫자를 포함해 8자 이상이어야 해요");
    }
    const trimmedNickname = nickname.trim();
    if (trimmedNickname.length < 2 || trimmedNickname.length > 20) return setError("닉네임은 2~20자여야 해요");

    setSubmitting(true);
    try {
      await api("/users/signup", { method: "POST", body: JSON.stringify({ email, password, nickname: trimmedNickname }) });
      // 가입 직후 바로 로그인
      await api("/users/login", { method: "POST", body: JSON.stringify({ email, password }) });
      // 새 계정은 프로필이 비어 있으므로 바로 프로필 등록 화면으로
      const result = await refresh();
      router.push(result?.profileComplete ? "/" : "/profile/setup");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto mt-10 max-w-sm">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold">MOP 시작하기</h1>
        <p className="mt-2 text-sm text-slate-500">계정을 만들고 함께할 팀원을 찾아보세요</p>
      </div>
      <form onSubmit={onSubmit} className={`${cardClass} space-y-4`}>
        <div>
          <label htmlFor="email" className={labelClass}>
            이메일
          </label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="nickname" className={labelClass}>
            닉네임
          </label>
          <input id="nickname" required value={nickname} onChange={(e) => setNickname(e.target.value)} className={inputClass} placeholder="2~20자" />
        </div>
        <div>
          <label htmlFor="password" className={labelClass}>
            비밀번호
          </label>
          <input id="password" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} placeholder="영문자·숫자 포함 8자 이상" />
        </div>
        <div>
          <label htmlFor="passwordConfirm" className={labelClass}>
            비밀번호 확인
          </label>
          <input id="passwordConfirm" type="password" required autoComplete="new-password" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} className={inputClass} />
        </div>
        <ErrorText message={error} />
        <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>
          {submitting ? "가입 중..." : "회원가입"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        이미 계정이 있나요?{" "}
        <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
          로그인
        </Link>
      </p>
    </div>
  );
}
