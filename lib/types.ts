// 백엔드(be-mop) 응답 타입

export type Me = { id: string; email: string; nickname: string };

export type Tag = { id: string; name: string };

export type MeetingType = "ONLINE" | "OFFLINE";
export type ProjectPurpose = "CONTEST" | "PORTFOLIO" | "STARTUP";

export type ProjectPosition = { id: string; capacity: number; position: Tag };

export type Project = {
  id: string;
  name: string;
  description: string | null;
  duration: number;
  meetingType: MeetingType;
  purpose: ProjectPurpose;
  leader: { id: string; nickname: string };
  techStacks: Tag[];
  positions: ProjectPosition[];
  createdAt: string;
  updatedAt: string;
};

export type MyProject = Project & { myRole: "LEADER" | "MEMBER" };

export const MEETING_TYPE_LABEL: Record<MeetingType, string> = {
  ONLINE: "온라인",
  OFFLINE: "오프라인",
};

export const PURPOSE_LABEL: Record<ProjectPurpose, string> = {
  CONTEST: "공모전",
  PORTFOLIO: "포트폴리오",
  STARTUP: "창업",
};
