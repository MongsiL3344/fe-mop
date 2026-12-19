import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { ProfileSetup } from "./profile-setup";

// cacheComponents 환경에서 검색 파라미터(next)를 읽는 클라이언트 컴포넌트는 Suspense 안에 둔다
export default function ProfileSetupPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ProfileSetup />
    </Suspense>
  );
}
