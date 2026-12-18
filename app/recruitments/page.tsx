import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { RecruitmentBoard } from "./recruitment-board";

// cacheComponents 환경에서 검색 파라미터를 읽는 클라이언트 컴포넌트는 Suspense 안에 둔다
export default function RecruitmentsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RecruitmentBoard />
    </Suspense>
  );
}
