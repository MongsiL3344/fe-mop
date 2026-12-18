"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export function NavBar() {
  const { me, loading, logout } = useAuth();
  const router = useRouter();

  const onLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4">
        <Link href="/" className="text-lg font-extrabold tracking-tight text-indigo-600">
          MOP
        </Link>
        {me && (
          <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            내 프로젝트
          </Link>
        )}
        <div className="ml-auto flex items-center gap-3 text-sm">
          {loading ? null : me ? (
            <>
              <span className="text-slate-600">
                <b className="font-semibold text-slate-900">{me.nickname}</b>님
              </span>
              <button onClick={onLogout} className="rounded-lg px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100">
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100">
                로그인
              </Link>
              <Link href="/signup" className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700">
                회원가입
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
