"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { PageLoading } from "./ui";

// 로그인한 사용자만 children을 보여주고, 비로그인이면 로그인 화면으로 보낸다
export function RequireLogin({ children }: { children: ReactNode }) {
  const { me, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !me) router.replace("/login");
  }, [loading, me, router]);

  if (loading || !me) return <PageLoading />;
  return <>{children}</>;
}
