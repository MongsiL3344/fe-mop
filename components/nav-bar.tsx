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
      <nav className="mx-auto flex h-14 max-w-5xl items-center gap-1.5 px-2 sm:gap-4 sm:px-4 md:gap-6">
        <Link href="/" className="text-base font-extrabold tracking-tight text-indigo-600 sm:text-lg">
          MOP
        </Link>
        <Link href="/recruitments" className="whitespace-nowrap text-[13px] font-medium text-slate-600 hover:text-slate-900 sm:text-sm">
          공고 찾기
        </Link>
        {me && (
          <Link href="/" className="whitespace-nowrap text-[13px] font-medium text-slate-600 hover:text-slate-900 sm:text-sm">
            내 프로젝트
          </Link>
        )}
        {me && (
          <Link href="/applications" className="whitespace-nowrap text-[13px] font-medium text-slate-600 hover:text-slate-900 sm:text-sm">
            내 지원
          </Link>
        )}
        {me && (
          <Link href="/recruitments/mine" className="hidden whitespace-nowrap text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline">
            내 공고
          </Link>
        )}
        {me && (
          <Link href="/chats" className="hidden whitespace-nowrap text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline">
            채팅
          </Link>
        )}
        <div className="ml-auto flex items-center gap-0.5 text-sm sm:gap-3">
          {loading ? null : me ? (
            <>
              {/* 좁은 화면에서는 채팅을 말풍선 아이콘으로 */}
              <Link href="/chats" aria-label="채팅" className="rounded-lg p-1 text-slate-600 hover:bg-slate-100 sm:hidden">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
                  <path d="M4 5h16v11H9l-5 4V5z" strokeLinejoin="round" />
                </svg>
              </Link>
              <NotificationBell key={me.id} />
              {/* 내 프로필로 가는 링크. 좁은 화면에서는 닉네임 대신 사람 아이콘 */}
              <Link
                href={`/users/${me.id}`}
                className="whitespace-nowrap rounded-lg p-1 text-slate-600 hover:bg-slate-100 sm:p-1.5 sm:px-2"
                aria-label="내 프로필"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5 sm:hidden" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" strokeLinecap="round" />
                </svg>
                <span className="hidden sm:inline">
                  <b className="font-semibold text-slate-900">{me.nickname}</b>님
                </span>
              </Link>
              {/* 좁은 화면에서는 아이콘만(글자는 화면 읽기용으로 남긴다) */}
              <button onClick={onLogout} className="whitespace-nowrap rounded-lg p-1 sm:p-1.5 sm:px-3 font-medium text-slate-600 hover:bg-slate-100">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5 sm:hidden" aria-hidden="true">
                  <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="sr-only sm:not-sr-only">로그아웃</span>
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
