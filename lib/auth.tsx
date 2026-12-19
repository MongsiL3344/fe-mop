"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "./api";
import { getSocket } from "./socket";
import { isProfileComplete, type Me, type UserProfile } from "./types";

type AuthState = {
  me: Me | null;
  // 내 프로필. 프로젝트 만들기·공고 등록·지원은 프로필을 모두 채워야 쓸 수 있다
  profile: UserProfile | null;
  profileComplete: boolean;
  loading: boolean;
  // 로그인 상태와 프로필을 다시 읽는다. 로그인했으면 { me, profileComplete }
  refresh: () => Promise<{ me: Me; profileComplete: boolean } | null>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

// 내 프로필을 읽는다. 실패해도 로그인 상태는 유지한다(프로필 미완성으로 본다)
const loadProfile = (id: string) =>
  api<UserProfile>(`/users/${id}`).catch((err) => {
    console.error(err);
    return null;
  });

// 세션 쿠키 기반 로그인 상태. GET /users/me가 401이면 비로그인
export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const user = await api<Me>("/users/me");
      const loaded = await loadProfile(user.id);
      setMe(user);
      setProfile(loaded);
      return { me: user, profileComplete: isProfileComplete(loaded) };
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) console.error(err);
      setMe(null);
      setProfile(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await api("/users/logout", { method: "POST" });
    // 실시간 통로는 로그인한 사람으로 연결되므로 로그아웃하면 끊는다
    getSocket().disconnect();
    setMe(null);
    setProfile(null);
  }, []);

  // 첫 화면에서 로그인 상태와 프로필 확인
  useEffect(() => {
    api<Me>("/users/me")
      .then(async (user) => {
        const loaded = await loadProfile(user.id);
        setMe(user);
        setProfile(loaded);
      })
      .catch((err) => {
        if (!(err instanceof ApiError && err.status === 401)) console.error(err);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AuthContext.Provider
      value={{ me, profile, profileComplete: isProfileComplete(profile), loading, refresh, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth는 AuthProvider 안에서만 쓸 수 있어요");
  return ctx;
}
