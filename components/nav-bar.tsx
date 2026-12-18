"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { NotificationBell } from "./notification-bell";

export function NavBar() {
  const { me, loading, logout } = useAuth();
  const router = useRouter();

  const onLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex h-14 max-w-5xl items-center gap-2.5 px-3 sm:gap-6 sm:px-4">
        <Link href="/" className="text-base font-extrabold tracking-tight text-indigo-600 sm:text-lg">
          MOP
        </Link>
        <Link href="/recruitments" className="whitespace-nowrap text-sm font-medium text-slate-600 hover:text-slate-900">
          공고 찾기
        </Link>
        {me && (
          <Link href="/" className="whitespace-nowrap text-sm font-medium text-slate-600 hover:text-slate-900">
            내 프로젝트
          </Link>
        )}
        {me && (
          <Link href="/applications" className="whitespace-nowrap text-sm font-medium text-slate-600 hover:text-slate-900">
            내 지원
          </Link>
        )}
        {me && (
          <Link href="/recruitments/mine" className="hidden whitespace-nowrap text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline">
            내 공고
          </Link>
        )}
        <div className="ml-auto flex items-center gap-1 text-sm sm:gap-3">
          {loading ? null : me ? (
            <>
              <NotificationBell key={me.id} />
              <span className="hidden text-slate-600 sm:inline">
                <b className="font-semibold text-slate-900">{me.nickname}</b>님
              </span>
              <button onClick={onLogout} className="whitespace-nowrap rounded-lg px-1.5 py-1.5 sm:px-3 font-medium text-slate-600 hover:bg-slate-100">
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
