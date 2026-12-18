import Link from "next/link";
import { Chip } from "./ui";
import { MEETING_TYPE_LABEL, PURPOSE_LABEL, type MyProject } from "@/lib/types";

export function ProjectCard({ project }: { project: MyProject }) {
  return (
    <Link
      href={`/projects/${project.id}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
    >
      <div className="mb-3 flex items-center gap-2">
        <Chip tone={project.myRole === "LEADER" ? "indigo" : "emerald"}>{project.myRole === "LEADER" ? "팀장" : "팀원"}</Chip>
        <Chip>{PURPOSE_LABEL[project.purpose]}</Chip>
      </div>
      <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600">{project.name}</h3>
      <p className="mt-1 line-clamp-2 min-h-10 text-sm text-slate-500">{project.description ?? "소개가 없어요"}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {project.techStacks.slice(0, 5).map((t) => (
          <Chip key={t.id}>{t.name}</Chip>
        ))}
        {project.techStacks.length > 5 && <Chip>+{project.techStacks.length - 5}</Chip>}
      </div>
      <div className="mt-4 flex gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>{project.duration}개월</span>
        <span>·</span>
        <span>{MEETING_TYPE_LABEL[project.meetingType]}</span>
        <span>·</span>
        <span>팀장 {project.leader.nickname}</span>
      </div>
    </Link>
  );
}
