"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RequireLogin } from "@/components/require-login";
import { Chip, ErrorText, PageLoading, cardClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import {
  APPLICATION_STATUS_TONE,
  applicationStatusText,
  formatDate,
  formatDateTime,
  type RecruitmentApplicationRow,
  type RecruitmentApplications,
} from "@/lib/types";

export function ApplicationsTable() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequireLogin>
      <ApplicationsTableContent recruitmentId={id} />
    </RequireLogin>
  );
}

// 팀장용 지원서 표. 행을 누르면 지원서 상세로 간다. 선발 확정 전이면 "선발하기"로 합격·예비를 고른다
function ApplicationsTableContent({ recruitmentId }: { recruitmentId: string }) {
  const [data, setData] = useState<RecruitmentApplications | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);

  useEffect(() => {
    api<RecruitmentApplications>(`/recruitments/${recruitmentId}/applications`)
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, [recruitmentId]);

  if (error)
    return (
      <div className="mx-auto max-w-md space-y-4 py-10 text-center">
        <ErrorText message={error} />
        <Link href="/recruitments/mine" className="text-sm font-semibold text-indigo-600 hover:underline">
          내 공고로 돌아가기
        </Link>
      </div>
    );
  if (!data) return <PageLoading />;

  const { recruitment, items } = data;
  const confirmed = recruitment.selectionConfirmedAt !== null;
  const canSelect = !confirmed && items.some((i) => i.status === "SUBMITTED" && !i.positionRemoved);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={`/recruitments/${recruitment.id}`} className="text-sm text-slate-500 hover:text-slate-900">
            ← {recruitment.title}
          </Link>
          <h1 className="mt-3 text-2xl font-bold">{selecting ? "선발하기" : "지원서"}</h1>
          <p className="mt-1 text-sm text-slate-500">
            총 <b className="text-slate-900">{items.length}</b>명 지원
            {recruitment.editedAt && <> · 공고를 {formatDateTime(recruitment.editedAt)}에 수정했어요. 수정 이전/이후를 함께 표시해요.</>}
          </p>
        </div>
        {canSelect && !selecting && (
          <button type="button" onClick={() => setSelecting(true)} className={primaryButtonClass}>
            선발하기
          </button>
        )}
      </div>

      {confirmed && recruitment.selectionConfirmedAt && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {formatDateTime(recruitment.selectionConfirmedAt)}에 선발을 확정했어요. 합격자가 거절하거나 24시간 안에 응답하지 않으면
          다음 예비 합격자에게 차례가 넘어가요. 모든 포지션이 정해지면 공고가 자동으로 마감돼요.
        </p>
      )}
      {confirmed && <SelectionProgress data={data} />}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="font-semibold text-slate-700">아직 들어온 지원서가 없어요</p>
        </div>
      ) : selecting ? (
        <SelectionBoard
          data={data}
          onCancel={() => setSelecting(false)}
          onConfirmed={(next) => {
            setData(next);
            setSelecting(false);
          }}
        />
      ) : (
        <ApplicationRows data={data} />
      )}
    </div>
  );
}

// 선발 진행 현황: 포지션별 합류 인원과 응답 대기·예비 인원
function SelectionProgress({ data }: { data: RecruitmentApplications }) {
  const { recruitment, items } = data;
  return (
    <ul className="grid gap-3 sm:grid-cols-2" aria-label="포지션별 합류 현황">
      {recruitment.positions.map((p) => {
        const rows = items.filter((i) => i.position.projectPositionId === p.projectPositionId);
        const count = (status: string) => rows.filter((i) => i.status === status).length;
        const joined = count("ACCEPTED");
        return (
          <li key={p.projectPositionId} className={`${cardClass} p-4`}>
            <div className="flex items-baseline justify-between">
              <span className="font-semibold">{p.name}</span>
              <span className="text-sm text-slate-600">
                합류 <b className={joined >= p.count ? "text-emerald-700" : "text-slate-900"}>{joined}</b>/{p.count}명
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {joined >= p.count ? "모집 완료" : `응답 대기 ${count("OFFERED")}명 · 예비 ${count("WAITLISTED")}명`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

// 지원서 표(읽기). 공고를 수정했으면 "공고 수정" 열이 붙는다
function ApplicationRows({ data }: { data: RecruitmentApplications }) {
  const router = useRouter();
  const { recruitment, items } = data;
  const edited = recruitment.editedAt !== null;
  const open = (applicationId: string) => router.push(`/applications/${applicationId}`);

  return (
    <div className={`${cardClass} overflow-x-auto p-0`}>
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-5 py-3">닉네임</th>
            <th scope="col" className="px-5 py-3">지원 직무</th>
            {edited && <th scope="col" className="px-5 py-3">공고 수정</th>}
            <th scope="col" className="px-5 py-3">지원 일시</th>
            <th scope="col" className="px-5 py-3">상태</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((row) => (
            <tr
              key={row.id}
              onClick={() => open(row.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter") open(row.id);
              }}
              tabIndex={0}
              aria-label={`${row.applicant.nickname} 지원서 열기`}
              className="cursor-pointer transition hover:bg-indigo-50/50 focus:bg-indigo-50/50 focus:outline-none"
            >
              <td className="px-5 py-3.5">
                <ApplicantName row={row} />
              </td>
              <td className="px-5 py-3.5">
                {row.position.name}
                {row.positionRemoved && <span className="ml-2 text-xs text-amber-700">모집에서 빠진 포지션</span>}
              </td>
              {edited && (
                <td className="px-5 py-3.5">
                  {row.editPhase === "AFTER" ? (
                    <span className="font-medium text-slate-900">이후</span>
                  ) : (
                    <span className="text-slate-400">이전</span>
                  )}
                </td>
              )}
              <td className="whitespace-nowrap px-5 py-3.5 text-slate-500" title={formatDateTime(row.createdAt)}>
                {formatDate(row.createdAt)}
              </td>
              <td className="px-5 py-3.5">
                <Chip tone={APPLICATION_STATUS_TONE[row.status]}>{applicationStatusText(row)}</Chip>
                {row.status === "OFFERED" && row.offerExpiresAt && (
                  <p className="mt-1 text-xs text-slate-500">{formatDateTime(row.offerExpiresAt)}까지 응답</p>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ApplicantName({ row }: { row: RecruitmentApplicationRow }) {
  return (
    <>
      <span className="font-medium text-slate-900">{row.applicant.deleted ? "탈퇴한 사용자" : row.applicant.nickname}</span>
      {row.reapplied && (
        <span className="ml-2">
          <Chip tone="amber">재지원</Chip>
        </span>
      )}
    </>
  );
}

// 포지션별 선택: 합격자 id 목록과 예비 합격자 id 목록(순서 = 예비 번호)
type Draft = Record<string, { offers: string[]; waitlist: string[] }>;

const draftKey = (recruitmentId: string) => `mop:selection:${recruitmentId}`;

// 브라우저에 저장해 둔 선택을 읽는다. 지금 고를 수 없는 지원서(상태가 바뀜 등)는 뺀다
const loadDraft = (recruitmentId: string, eligible: Map<string, string>): Draft => {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(draftKey(recruitmentId)) ?? "{}");
    if (typeof saved !== "object" || saved === null) return {};
    const draft: Draft = {};
    for (const [positionId, value] of Object.entries(saved)) {
      if (typeof value !== "object" || value === null) continue;
      const pick = (key: "offers" | "waitlist") => {
        const ids: unknown = key in value ? Reflect.get(value, key) : [];
        return Array.isArray(ids)
          ? ids.filter((id): id is string => typeof id === "string" && eligible.get(id) === positionId)
          : [];
      };
      draft[positionId] = { offers: pick("offers"), waitlist: pick("waitlist") };
    }
    return draft;
  } catch {
    return {};
  }
};

type SelectionBoardProps = {
  data: RecruitmentApplications;
  onCancel: () => void;
  onConfirmed: (next: RecruitmentApplications) => void;
};

// 선발 화면. 포지션별로 합격(모집 인원까지)·예비(합격을 다 채운 뒤, 합쳐서 모집 인원의 3배까지)를 고르고 확정한다.
// 고른 내용은 브라우저에 저장돼 새로고침해도 남는다
function SelectionBoard({ data, onCancel, onConfirmed }: SelectionBoardProps) {
  const router = useRouter();
  const { recruitment, items } = data;
  const submitted = items.filter((i) => i.status === "SUBMITTED");
  const eligible = new Map(submitted.filter((i) => !i.positionRemoved).map((i) => [i.id, i.position.projectPositionId]));
  const removed = submitted.filter((i) => i.positionRemoved);
  const byId = new Map(items.map((i) => [i.id, i]));

  const [draft, setDraftState] = useState<Draft>(() => loadDraft(recruitment.id, eligible));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const setDraft = (next: Draft) => {
    setDraftState(next);
    window.localStorage.setItem(draftKey(recruitment.id), JSON.stringify(next));
  };
  const groupOf = (positionId: string) => draft[positionId] ?? { offers: [], waitlist: [] };

  // 한 지원서의 선택을 바꾼다: 합격 / 예비 / 선택 안 함
  const choose = (positionId: string, applicationId: string, choice: "offer" | "waitlist" | "none") => {
    const group = groupOf(positionId);
    const offers = group.offers.filter((id) => id !== applicationId);
    const waitlist = group.waitlist.filter((id) => id !== applicationId);
    if (choice === "offer") offers.push(applicationId);
    if (choice === "waitlist") waitlist.push(applicationId);
    setDraft({ ...draft, [positionId]: { offers, waitlist } });
  };
  // 예비 순서를 한 칸 옮긴다
  const move = (positionId: string, index: number, delta: -1 | 1) => {
    const waitlist = [...groupOf(positionId).waitlist];
    const target = index + delta;
    const a = waitlist[index];
    const b = waitlist[target];
    if (a === undefined || b === undefined) return;
    waitlist[index] = b;
    waitlist[target] = a;
    setDraft({ ...draft, [positionId]: { ...groupOf(positionId), waitlist } });
  };

  const totalOffers = recruitment.positions.reduce((sum, p) => sum + groupOf(p.projectPositionId).offers.length, 0);
  const totalWaitlist = recruitment.positions.reduce((sum, p) => sum + groupOf(p.projectPositionId).waitlist.length, 0);
  const totalRejected = submitted.length - totalOffers - totalWaitlist;

  const confirm = async () => {
    setError(null);
    if (totalOffers === 0) return setError("합격자를 한 명 이상 골라 주세요");
    const ok = window.confirm(
      `합격 ${totalOffers}명 · 예비 ${totalWaitlist}명 · 탈락 ${totalRejected}명으로 선발을 확정할까요?\n확정하면 되돌릴 수 없고, 합격자에게 합류 제안이 바로 가요.`,
    );
    if (!ok) return;
    setSubmitting(true);
    try {
      const positions = recruitment.positions
        .map((p) => ({ projectPositionId: p.projectPositionId, ...groupOf(p.projectPositionId) }))
        .filter((p) => p.offers.length > 0 || p.waitlist.length > 0);
      const next = await api<RecruitmentApplications>(`/recruitments/${recruitment.id}/selection`, {
        method: "POST",
        body: JSON.stringify({ positions }),
      });
      window.localStorage.removeItem(draftKey(recruitment.id));
      onConfirmed(next);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-600">
        포지션마다 합격자를 모집 인원만큼 고르고, 다 채웠다면 예비 합격자를 순서대로 골라요(합격+예비는 모집 인원의 3배까지).
        고르지 않은 지원자는 확정할 때 탈락해요. 고른 내용은 이 브라우저에 저장돼요.
      </p>

      {recruitment.positions.map((position) => {
        const group = groupOf(position.projectPositionId);
        const limit = position.count * 3;
        const offersFull = group.offers.length >= position.count;
        const totalFull = group.offers.length + group.waitlist.length >= limit;
        const rows = submitted.filter((i) => i.position.projectPositionId === position.projectPositionId && !i.positionRemoved);
        return (
          <section key={position.projectPositionId} className={cardClass} aria-label={`${position.name} 선발`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">
                {position.name} <span className="text-sm font-medium text-slate-500">모집 {position.count}명</span>
              </h2>
              <p className="text-sm text-slate-600">
                합격 <b className="text-slate-900">{group.offers.length}</b>/{position.count} · 예비{" "}
                <b className="text-slate-900">{group.waitlist.length}</b>/{Math.max(limit - position.count, 0)}
              </p>
            </div>

            {rows.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">이 포지션의 지원자가 없어요</p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {rows.map((row) => {
                  const choice = group.offers.includes(row.id) ? "offer" : group.waitlist.includes(row.id) ? "waitlist" : "none";
                  const option = (value: "offer" | "waitlist" | "none", label: string, disabled: boolean) => (
                    <button
                      type="button"
                      aria-pressed={choice === value}
                      disabled={disabled && choice !== value}
                      onClick={() => choose(position.projectPositionId, row.id, value)}
                      className={`px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        choice === value
                          ? value === "offer"
                            ? "bg-emerald-600 text-white"
                            : value === "waitlist"
                              ? "bg-amber-500 text-white"
                              : "bg-slate-600 text-white"
                          : "bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {label}
                    </button>
                  );
                  return (
                    <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                      <div className="min-w-0">
                        <ApplicantName row={row} />
                        <span className="ml-2 text-xs text-slate-400">{formatDate(row.createdAt)} 지원</span>
                        <button
                          type="button"
                          onClick={() => router.push(`/applications/${row.id}`)}
                          className="ml-2 text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          지원서 보기
                        </button>
                      </div>
                      <div role="group" aria-label={`${row.applicant.nickname} 선발`} className="flex overflow-hidden rounded-lg border border-slate-300 divide-x divide-slate-300">
                        {option("offer", "합격", offersFull)}
                        {option("waitlist", "예비", !offersFull || totalFull)}
                        {option("none", "–", false)}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {group.waitlist.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-slate-500">예비 순서</p>
                <ol className="mt-2 space-y-1.5">
                  {group.waitlist.map((id, index) => {
                    const row = byId.get(id);
                    return (
                      <li key={id} className="flex items-center gap-3 rounded-lg bg-amber-50 px-3 py-2 text-sm">
                        <span className="w-14 shrink-0 font-semibold text-amber-800">예비 {index + 1}번</span>
                        <span className="flex-1">{row?.applicant.nickname}</span>
                        <button
                          type="button"
                          aria-label={`${row?.applicant.nickname} 순서 올리기`}
                          disabled={index === 0}
                          onClick={() => move(position.projectPositionId, index, -1)}
                          className="rounded px-2 text-slate-500 hover:bg-amber-100 disabled:opacity-30"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          aria-label={`${row?.applicant.nickname} 순서 내리기`}
                          disabled={index === group.waitlist.length - 1}
                          onClick={() => move(position.projectPositionId, index, 1)}
                          className="rounded px-2 text-slate-500 hover:bg-amber-100 disabled:opacity-30"
                        >
                          ▼
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </section>
        );
      })}

      {removed.length > 0 && (
        <section className={`${cardClass} bg-slate-50`}>
          <h2 className="font-bold text-slate-700">모집에서 빠진 포지션의 지원자</h2>
          <p className="mt-1 text-sm text-slate-500">공고 수정으로 빠진 포지션이라 선발할 수 없어요. 확정하면 탈락 처리돼요.</p>
          <ul className="mt-3 space-y-1 text-sm text-slate-600">
            {removed.map((row) => (
              <li key={row.id}>
                {row.applicant.nickname} · {row.position.name}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-5 py-4 shadow-lg backdrop-blur">
        <p className="text-sm text-slate-600">
          합격 <b className="text-emerald-700">{totalOffers}</b>명 · 예비 <b className="text-amber-700">{totalWaitlist}</b>명 · 탈락{" "}
          <b className="text-slate-900">{totalRejected}</b>명
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <ErrorText message={error} />
          <button type="button" onClick={onCancel} className={secondaryButtonClass}>
            나가기
          </button>
          <button type="button" onClick={confirm} disabled={submitting} className={primaryButtonClass}>
            {submitting ? "확정 중..." : "선발 확정"}
          </button>
        </div>
      </div>
    </div>
  );
}
