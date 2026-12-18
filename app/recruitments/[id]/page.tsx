import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { RecruitmentDetail } from "./recruitment-detail";

export default function RecruitmentPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RecruitmentDetail />
    </Suspense>
  );
}
