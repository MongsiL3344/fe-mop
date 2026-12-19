import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { UserProfileView } from "./user-profile";

// cacheComponents 환경에서 동적 params를 읽는 클라이언트 컴포넌트는 Suspense 안에 둔다
export default function UserProfilePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <UserProfileView />
    </Suspense>
  );
}
