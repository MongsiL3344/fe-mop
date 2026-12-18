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

// 공고 상세(POST /recruitments, GET /recruitments/:id 응답)
export type RecruitmentPosition = { projectPositionId: string; name: string; count: number };

export type Recruitment = {
  id: string;
  title: string;
  description: string;
  viewCount: number;
  bumpedAt: string;
  closedAt: string | null;
  editedAt: string | null; // 마지막 수정 시각. null = 수정한 적 없음
  createdAt: string;
  updatedAt: string;
  project: {
    id: string;
    name: string;
    description: string | null;
    duration: number;
    meetingType: MeetingType;
    purpose: ProjectPurpose;
    leader: { id: string; nickname: string };
    techStacks: Tag[];
  };
  positions: RecruitmentPosition[];
};

// 공고 목록의 한 항목. 본문은 없고 프로젝트는 요약만
export type RecruitmentSummary = Pick<Recruitment, "id" | "title" | "viewCount" | "bumpedAt" | "closedAt" | "editedAt" | "createdAt" | "positions"> & {
  project: Pick<Recruitment["project"], "id" | "name" | "duration" | "meetingType" | "purpose" | "leader">;
};

export type RecruitmentPage = { items: RecruitmentSummary[]; page: number; pageSize: number; total: number };

// 날짜를 "2026. 12. 18." 형태로
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString("ko-KR");

export type ApplicationStatus = "SUBMITTED" | "ACCEPTED" | "INACTIVE" | "REPLACED";

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  SUBMITTED: "검토 중",
  ACCEPTED: "합격",
  INACTIVE: "탈락", // 공고가 마감됨. 공고가 삭제된 경우 화면에서 "취소됨"으로 보여준다
  REPLACED: "새 지원서로 대체됨",
};

// 내 지원 내역의 한 항목(지원서 제출 응답도 같은 형태)
export type MyApplication = {
  id: string;
  introduction: string;
  portfolioLinks: string[];
  status: ApplicationStatus;
  acceptedAt: string | null;
  createdAt: string;
  position: { projectPositionId: string; name: string };
  recruitment: {
    id: string;
    title: string;
    closedAt: string | null;
    editedAt: string | null;
    deleted: boolean;
    project: { id: string; name: string };
  };
  editedAfterApply: boolean; // 지원한 뒤 공고가 수정됨
  positionRemoved: boolean; // 지원한 포지션이 공고에서 빠짐
  canReapply: boolean; // 한 번 더 지원할 수 있음
};

export type Notification = { id: string; content: string; readAt: string | null; createdAt: string };

// 날짜와 시각을 "2026. 12. 18. 오후 7:30" 형태로
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" });

// 지원서가 공고의 마지막 수정 이후/이전에 제출됐는지. 수정한 적 없으면 null
export type EditPhase = "AFTER" | "BEFORE" | null;

// 팀장용 지원서 표의 한 행
export type RecruitmentApplicationRow = {
  id: string;
  status: ApplicationStatus;
  createdAt: string;
  applicant: { id: string; nickname: string; deleted: boolean };
  position: { projectPositionId: string; name: string };
  editPhase: EditPhase;
  reapplied: boolean;
  positionRemoved: boolean;
};

export type RecruitmentApplications = {
  recruitment: { id: string; title: string; editedAt: string | null };
  items: RecruitmentApplicationRow[];
};

// 지원서 상세(팀장·지원자 본인)
export type ApplicationDetail = Omit<MyApplication, "editedAfterApply" | "canReapply"> & {
  applicant: {
    id: string;
    nickname: string;
    deleted: boolean;
    introduction: string | null;
    links: string[];
    positions: Tag[];
    techStacks: Tag[];
  };
  editPhase: EditPhase;
  reapplied: boolean;
};

export type MyRecruitmentStatus = "OPEN" | "CLOSED" | "CANCELED";

export const MY_RECRUITMENT_STATUS_LABEL: Record<MyRecruitmentStatus, string> = {
  OPEN: "모집 중",
  CLOSED: "마감",
  CANCELED: "취소됨",
};

// 내 공고 기록의 한 항목
export type MyRecruitment = {
  id: string;
  title: string;
  createdAt: string;
  closedAt: string | null;
  deletedAt: string | null;
  project: { id: string; name: string };
  status: MyRecruitmentStatus;
};
