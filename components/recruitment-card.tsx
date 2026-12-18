import Link from "next/link";
import { RecruitmentStatusChip } from "@/components/recruitment-status-chip";
import { Chip, cardClass } from "@/components/ui";
import { MEETING_TYPE_LABEL, PURPOSE_LABEL, formatDate, type RecruitmentSummary } from "@/lib/types";

// 모집게시판의 공고 카드. 누르면 공고 상세로 간다
export function RecruitmentCard({ recruitment }: { recruitment: RecruitmentSummary }) {
  const { project } = recruitment;
  const closed = recruitment.closedAt !== null;
  const totalCount = recruitment.positions.reduce((sum, p) => sum + p.count, 0);

  return (
    <Link
      href={`/recruitments/${recruitment.id}`}
      className={`${cardClass} block transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md ${closed ? "opacity-70" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <RecruitmentStatusChip recruitment={recruitment} />
        <Chip tone="indigo">{PURPOSE_LABEL[project.purpose]}</Chip>
        <span className="ml-auto text-xs text-slate-400">{formatDate(recruitment.bumpedAt)}</span>
      </div>
      <h3 className="mt-3 line-clamp-2 text-lg font-bold leading-snug text-slate-900">{recruitment.title}</h3>
      <p className="mt-1 text-sm text-slate-500">
        {project.name} · {project.leader.nickname}
      </p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {recruitment.positions.map((p) => (
          <Chip key={p.projectPositionId}>
            {p.name} {p.count}명
          </Chip>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>총 {totalCount}명 모집</span>
        <span>{project.duration}개월</span>
        <span>{MEETING_TYPE_LABEL[project.meetingType]}</span>
        <span className="ml-auto">조회 {recruitment.viewCount}</span>
      </div>
    </Link>
  );
}
