"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { OfferActions } from "@/components/offer-actions";
import { profileSetupHref } from "@/components/require-profile";
import { ErrorText, cardClass, inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, type ApplicationStatus, type Me, type MyApplication, type Recruitment } from "@/lib/types";

// 지원 패널 제목. 없는 상태(대체됨·비활성)는 "지원했던 공고"
const STATUS_TITLE: Partial<Record<ApplicationStatus, string>> = {
  SUBMITTED: "지원 완료",
  OFFERED: "합격했어요 🎉",
  WAITLISTED: "예비 합격",
  REJECTED: "이번에는 함께하지 못하게 됐어요",
  ACCEPTED: "팀원으로 합류했어요",
  DECLINED: "합류 제안을 거절했어요",
  EXPIRED: "응답 기한이 지났어요",
};

const INTRODUCTION_MAX = 2000;
const LINKS_MAX = 5;

// 공고 상세 옆의 지원 영역. 팀장에게는 보이지 않는다(공고 상세에서 거름)
export function ApplyPanel({ recruitment, me }: { recruitment: Recruitment; me: Me | null }) {
  if (!me) {
    return (
      <section className={cardClass}>
        <h2 className="font-bold">지원하기</h2>
        <p className="mt-2 text-sm text-slate-500">로그인하면 이 공고에 지원할 수 있어요.</p>
        <Link href="/login" className={`${primaryButtonClass} mt-4 w-full`}>
          로그인하고 지원하기
        </Link>
      </section>
    );
  }
  return <ApplyPanelContent key={recruitment.id} recruitment={recruitment} />;
}

// 프로필을 다 채우지 않은 사용자에게 지원 버튼 대신 보여 준다. 등록을 마치면 이 공고로 돌아온다
function ProfileFirst({ recruitmentId }: { recruitmentId: string }) {
  return (
    <div className="mt-4">
      <p className="text-sm text-amber-800">지원하려면 프로필을 먼저 모두 채워 주세요.</p>
      <Link href={profileSetupHref(`/recruitments/${recruitmentId}`)} className={`${primaryButtonClass} mt-2 block w-full text-center`}>
        프로필 등록하고 지원하기
      </Link>
    </div>
  );
}

function ApplyPanelContent({ recruitment }: { recruitment: Recruitment }) {
  const { profileComplete } = useAuth();
  // undefined = 불러오는 중, null = 지원한 적 없음
  const [latest, setLatest] = useState<MyApplication | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    api<{ items: MyApplication[] }>(`/applications/me?recruitmentId=${recruitment.id}`)
      .then((res) => setLatest(res.items[0] ?? null))
      .catch((err) => setLoadError(errorMessage(err)));
  }, [recruitment.id]);

  const onSubmitted = (application: MyApplication) => {
    setLatest(application);
    setFormOpen(false);
    setJustSubmitted(true);
  };

  if (loadError) return <ErrorText message={loadError} />;
  if (latest === undefined) return null;

  const closed = recruitment.closedAt !== null;
  const selecting = !closed && recruitment.selectionConfirmedAt !== null;

  if (formOpen) {
    return (
      <ApplyForm
        recruitment={recruitment}
        previous={latest}
        onCancel={() => setFormOpen(false)}
        onSubmitted={onSubmitted}
      />
    );
  }

  return (
    <section className={cardClass}>
      <h2 className="font-bold">지원하기</h2>

      {latest === null ? (
        closed ? (
          <p className="mt-2 text-sm text-slate-500">모집이 마감된 공고예요.</p>
        ) : selecting ? (
          <p className="mt-2 text-sm text-slate-500">선발이 진행 중이라 지원을 받지 않아요.</p>
        ) : (
          <>
            <p className="mt-2 text-sm text-slate-500">포지션 하나를 골라 자기소개와 포트폴리오 링크로 지원해요.</p>
            {profileComplete ? (
              <button type="button" onClick={() => setFormOpen(true)} className={`${primaryButtonClass} mt-4 w-full`}>
                지원하기
              </button>
            ) : (
              <ProfileFirst recruitmentId={recruitment.id} />
            )}
          </>
        )
      ) : (
        <>
          <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
            <p className="font-medium text-slate-900">
              {STATUS_TITLE[latest.status] ?? "지원했던 공고"}
              {latest.status === "WAITLISTED" && latest.waitlistRank !== null && ` · 예비 ${latest.waitlistRank}번`}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {latest.position.name} · {formatDate(latest.createdAt)} 지원
            </p>
          </div>
          {latest.status === "OFFERED" && latest.offerExpiresAt && (
            <OfferActions applicationId={latest.id} offerExpiresAt={latest.offerExpiresAt} onResponded={setLatest} />
          )}
          {latest.status === "ACCEPTED" && (
            <Link
              href={`/projects/${latest.recruitment.project.id}`}
              className={`${primaryButtonClass} mt-3 block w-full text-center`}
            >
              프로젝트로 가기
            </Link>
          )}
          {latest.status === "WAITLISTED" && (
            <p className="mt-3 text-sm text-amber-800">앞선 합격자가 제안을 거절하면 차례가 와요.</p>
          )}
          {justSubmitted && <p className="mt-3 text-sm text-emerald-700">지원서를 보냈어요.</p>}

          {latest.canReapply && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
              <p className="font-semibold">
                {latest.positionRemoved ? `지원한 '${latest.position.name}' 모집이 빠졌어요` : "지원한 뒤 공고가 수정됐어요"}
              </p>
              <p className="mt-1 text-xs text-amber-800">
                바뀐 내용을 확인하고 한 번 더 지원할 수 있어요. 다시 지원하면 팀장에게는 새 지원서만 보여요.
              </p>
              {profileComplete ? (
                <button type="button" onClick={() => setFormOpen(true)} className={`${primaryButtonClass} mt-3 w-full`}>
                  다시 지원하기
                </button>
              ) : (
                <ProfileFirst recruitmentId={recruitment.id} />
              )}
            </div>
          )}

          <Link href="/applications" className="mt-4 block text-center text-sm font-semibold text-indigo-600 hover:underline">
            내 지원 내역 보기 →
          </Link>
        </>
      )}
    </section>
  );
}

type ApplyFormProps = {
  recruitment: Recruitment;
  // 재지원이면 이전 지원서. 자기소개·링크를 미리 채운다
  previous: MyApplication | null;
  onCancel: () => void;
  onSubmitted: (application: MyApplication) => void;
};

function ApplyForm({ recruitment, previous, onCancel, onSubmitted }: ApplyFormProps) {
  // 이전 포지션이 아직 모집 중이면 그대로 고른 상태로
  const [projectPositionId, setProjectPositionId] = useState(() =>
    previous && recruitment.positions.some((p) => p.projectPositionId === previous.position.projectPositionId)
      ? previous.position.projectPositionId
      : "",
  );
  const [introduction, setIntroduction] = useState(previous?.introduction ?? "");
  const [links, setLinks] = useState<string[]>(previous?.portfolioLinks ?? []);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const setLink = (index: number, value: string) => setLinks((prev) => prev.map((l, i) => (i === index ? value : l)));
  const removeLink = (index: number) => setLinks((prev) => prev.filter((_, i) => i !== index));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!projectPositionId) return setError("지원할 포지션을 골라 주세요");
    const portfolioLinks = links.map((l) => l.trim()).filter((l) => l !== "");

    setSubmitting(true);
    try {
      const application = await api<MyApplication>("/applications", {
        method: "POST",
        body: JSON.stringify({ recruitmentId: recruitment.id, projectPositionId, introduction, portfolioLinks }),
      });
      onSubmitted(application);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className={`${cardClass} space-y-5`}>
      <h2 className="font-bold">{previous ? "다시 지원하기" : "지원서 작성"}</h2>

      <fieldset>
        <legend className={labelClass}>
          지원 포지션 <span className="text-red-500">*</span>
        </legend>
        <div className="space-y-2">
          {recruitment.positions.map((p) => (
            <label
              key={p.projectPositionId}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-sm transition ${
                projectPositionId === p.projectPositionId ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="position"
                  value={p.projectPositionId}
                  checked={projectPositionId === p.projectPositionId}
                  onChange={() => setProjectPositionId(p.projectPositionId)}
                  className="accent-indigo-600"
                />
                <span className="font-medium">{p.name}</span>
              </span>
              <span className="text-xs text-slate-500">{p.count}명 모집</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="introduction" className={labelClass}>
            자기소개 <span className="text-red-500">*</span>
          </label>
          <span className="text-xs text-slate-400">
            {[...introduction].length}/{INTRODUCTION_MAX}
          </span>
        </div>
        <textarea
          id="introduction"
          required
          rows={7}
          maxLength={INTRODUCTION_MAX}
          value={introduction}
          onChange={(e) => setIntroduction(e.target.value)}
          className={inputClass}
          placeholder="경험, 할 수 있는 일, 참여 가능한 시간 등을 적어 주세요"
        />
      </div>

      <div>
        <p className={labelClass}>포트폴리오 링크 (선택, 최대 {LINKS_MAX}개)</p>
        <div className="space-y-2">
          {links.map((link, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="url"
                value={link}
                onChange={(e) => setLink(i, e.target.value)}
                aria-label={`포트폴리오 링크 ${i + 1}`}
                placeholder="https://github.com/..."
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => removeLink(i)}
                aria-label={`포트폴리오 링크 ${i + 1} 삭제`}
                className="shrink-0 rounded-lg px-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        {links.length < LINKS_MAX && (
          <button
            type="button"
            onClick={() => setLinks((prev) => [...prev, ""])}
            className="mt-2 text-sm font-semibold text-indigo-600 hover:underline"
          >
            + 링크 추가
          </button>
        )}
      </div>

      {previous && (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          다시 지원하면 이전 지원서는 &lsquo;새 지원서로 대체됨&rsquo;이 되고, 팀장에게는 새 지원서만 보여요.
        </p>
      )}
      <ErrorText message={error} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>
          취소
        </button>
        <button type="submit" disabled={submitting} className={primaryButtonClass}>
          {submitting ? "보내는 중..." : "지원서 보내기"}
        </button>
      </div>
    </form>
  );
}
