import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { ApplicationsTable } from "./applications-table";

// cacheComponents 환경에서 동적 params를 읽는 클라이언트 컴포넌트는 Suspense 안에 둔다
export default function RecruitmentApplicationsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ApplicationsTable />
    </Suspense>
  );
}
