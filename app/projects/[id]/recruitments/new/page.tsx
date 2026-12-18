import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { NewRecruitmentForm } from "./new-recruitment-form";

export default function NewRecruitmentPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <NewRecruitmentForm />
    </Suspense>
  );
}
