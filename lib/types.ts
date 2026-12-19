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
  selectionConfirmedAt: string | null; // 선발 확정 시각. 있으면 선발 진행 중(새 지원·수정·삭제 불가)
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
export type RecruitmentSummary = Pick<Recruitment, "id" | "title" | "viewCount" | "bumpedAt" | "closedAt" | "selectionConfirmedAt" | "editedAt" | "createdAt" | "positions"> & {
  project: Pick<Recruitment["project"], "id" | "name" | "duration" | "meetingType" | "purpose" | "leader">;
};

export type RecruitmentPage = { items: RecruitmentSummary[]; page: number; pageSize: number; total: number };

// 날짜를 "2026. 12. 18." 형태로
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString("ko-KR");

export type ApplicationStatus =
  | "SUBMITTED"
  | "OFFERED"
  | "WAITLISTED"
  | "REJECTED"
  | "ACCEPTED"
  | "DECLINED"
  | "EXPIRED"
  | "INACTIVE"
  | "REPLACED";

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  SUBMITTED: "검토 중",
  OFFERED: "합격 · 응답 대기",
  WAITLISTED: "예비",
  REJECTED: "탈락",
  ACCEPTED: "팀원 합류",
  DECLINED: "합류 거절",
  EXPIRED: "기한 지남",
  INACTIVE: "탈락", // 공고가 마감됨. 공고가 삭제된 경우 화면에서 "취소됨"으로 보여준다
  REPLACED: "새 지원서로 대체됨",
};

// 내 지원 내역의 한 항목(지원서 제출 응답도 같은 형태)
export type MyApplication = {
  id: string;
  introduction: string;
  status: ApplicationStatus;
  waitlistRank: number | null; // 예비 번호(WAITLISTED일 때)
  offeredAt: string | null;
  offerExpiresAt: string | null; // 합류 제안 응답 기한
  acceptedAt: string | null;
  createdAt: string;
  position: { projectPositionId: string; name: string };
  recruitment: {
    id: string;
    title: string;
    closedAt: string | null;
    selectionConfirmedAt: string | null;
    editedAt: string | null;
    deleted: boolean;
    project: { id: string; name: string };
  };
  editedAfterApply: boolean; // 지원한 뒤 공고가 수정됨
  positionRemoved: boolean; // 지원한 포지션이 공고에서 빠짐
  canReapply: boolean; // 한 번 더 지원할 수 있음
  // 합류한 뒤 그 프로젝트에서 추방됐으면 사유와 시각(내 지원 내역에서만 온다)
  removal?: { reason: string; removedAt: string } | null;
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
  waitlistRank: number | null;
  offerExpiresAt: string | null;
  createdAt: string;
  applicant: { id: string; nickname: string; deleted: boolean };
  position: { projectPositionId: string; name: string };
  editPhase: EditPhase;
  reapplied: boolean;
  positionRemoved: boolean;
};

export type RecruitmentApplications = {
  recruitment: {
    id: string;
    title: string;
    editedAt: string | null;
    selectionConfirmedAt: string | null;
    positions: RecruitmentPosition[];
  };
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

export type MyRecruitmentStatus = "OPEN" | "SELECTING" | "CLOSED" | "CANCELED";

export const MY_RECRUITMENT_STATUS_LABEL: Record<MyRecruitmentStatus, string> = {
  OPEN: "모집 중",
  SELECTING: "선발 중",
  CLOSED: "마감",
  CANCELED: "취소됨",
};

// 내 공고 기록의 한 항목
export type MyRecruitment = {
  id: string;
  title: string;
  createdAt: string;
  closedAt: string | null;
  selectionConfirmedAt: string | null;
  deletedAt: string | null;
  project: { id: string; name: string };
  status: MyRecruitmentStatus;
};

// 지원서 상태 문구. 예비는 번호를 붙이고, 공고가 삭제돼 비활성이 된 지원서는 "취소됨"
export const applicationStatusText = (a: {
  status: ApplicationStatus;
  waitlistRank: number | null;
  recruitment?: { deleted: boolean };
  removal?: { reason: string } | null;
}) => {
  if (a.status === "ACCEPTED" && a.removal) return "추방됨";
  if (a.status === "WAITLISTED" && a.waitlistRank !== null) return `예비 ${a.waitlistRank}번`;
  if (a.status === "INACTIVE" && a.recruitment?.deleted) return "취소됨";
  return APPLICATION_STATUS_LABEL[a.status];
};

export const APPLICATION_STATUS_TONE: Record<ApplicationStatus, "slate" | "indigo" | "emerald" | "amber" | "rose"> = {
  SUBMITTED: "indigo",
  OFFERED: "emerald",
  WAITLISTED: "amber",
  REJECTED: "slate",
  ACCEPTED: "emerald",
  DECLINED: "slate",
  EXPIRED: "slate",
  INACTIVE: "slate",
  REPLACED: "slate",
};

// 프로젝트 팀원(GET /projects/:id/members). 팀장 먼저, 그다음 합류 순
export type ProjectMemberItem = {
  id: string;
  nickname: string;
  deleted: boolean;
  role: "LEADER" | "MEMBER";
  position: { projectPositionId: string; name: string } | null;
  joinedAt: string;
};

// 사용자 프로필(GET /users/:id, PATCH /users/me 응답)
export type UserProfile = {
  id: string;
  nickname: string;
  introduction: string | null;
  links: string[];
  positions: Tag[];
  techStacks: Tag[];
};

// 프로필 완성 조건(서버와 같음): 닉네임·한 줄 소개·링크 1개 이상·관심 포지션 1개 이상·기술 스택 1개 이상
export const isProfileComplete = (p: UserProfile | null) =>
  p !== null && p.nickname !== "" && !!p.introduction && p.links.length > 0 && p.positions.length > 0 && p.techStacks.length > 0;

// 대화 메시지(GET /chats/:id/messages, 실시간 "chat:message"). 시스템 메시지(합류·퇴장 안내)는 sender가 null
export type ChatMessage = {
  id: string;
  roomId: string;
  type: "TEXT" | "SYSTEM";
  content: string;
  createdAt: string;
  sender: { id: string; nickname: string; deleted: boolean } | null;
};

// 내 대화방 목록의 한 줄(GET /chats)
export type ChatRoomItem = {
  id: string;
  project: { id: string; name: string };
  memberCount: number;
  lastMessage: ChatMessage | null;
};

// 대화방 정보와 현재 참여자(GET /chats/:id)
export type ChatRoomDetail = {
  id: string;
  project: { id: string; name: string };
  members: { id: string; nickname: string; deleted: boolean; role: "LEADER" | "MEMBER" }[];
};

// 대화 메시지 규칙(서버와 같음): 한글·영어·숫자·키보드 기호·띄어쓰기·줄바꿈만, 1~1000자
export const CHAT_MESSAGE_MAX = 1000;
export const CHAT_ALLOWED = /^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9 \n!-/:-@[-`{-~]*$/;
