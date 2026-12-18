import { Chip } from "@/components/ui";

// 공고 상태 칩: 모집 중 / 선발 중(선발 확정 뒤 마감 전, 새 지원 불가) / 모집 마감
export function RecruitmentStatusChip({
  recruitment,
}: {
  recruitment: { closedAt: string | null; selectionConfirmedAt: string | null };
}) {
  if (recruitment.closedAt) return <Chip tone="slate">모집 마감</Chip>;
  if (recruitment.selectionConfirmedAt) return <Chip tone="amber">선발 중</Chip>;
  return <Chip tone="emerald">모집 중</Chip>;
}
