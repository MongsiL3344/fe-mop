"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { OfferActions } from "@/components/offer-actions";
import { RequireLogin } from "@/components/require-login";
import { Chip, ErrorText, PageLoading, cardClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { APPLICATION_STATUS_TONE, applicationStatusText, formatDateTime, type ApplicationDetail } from "@/lib/types";

export function ApplicationDetailView() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequireLogin>
      <ApplicationDetailContent id={id} />
    </RequireLogin>
  );
}

// 지원서 상세. 팀장은 지원자를 검토하고, 지원자 본인은 자기 지원서를 다시 본다
function ApplicationDetailContent({ id }: { id: string }) {
  const { me } = useAuth();
  const [application, setApplication] = useState<ApplicationDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 합류 제안에 응답하면 다시 불러와 바뀐 상태를 보여 준다
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<ApplicationDetail>(`/applications/${id}`)
      .then(setApplication)
      .catch((err) => setError(errorMessage(err)));
  }, [id, version]);

  if (error)
    return (
      <div className="mx-auto max-w-md space-y-4 py-10 text-center">
        <ErrorText message={error} />
        <Link href="/" className="text-sm font-semibold text-indigo-600 hover:underline">
          홈으로
        </Link>
      </div>
    );
  if (!application) return <PageLoading />;

  const { applicant, recruitment } = application;
  const isApplicant = me?.id === applicant.id;
  const statusLabel = applicationStatusText({ ...application, recruitment });
  const back = isApplicant
    ? { href: "/applications", label: "내 지원 내역" }
    : { href: `/recruitments/${recruitment.id}/applications`, label: "지원서 목록" };

  return (
    <div className="space-y-6">
      <Link href={back.href} className="text-sm text-slate-500 hover:text-slate-900">
        ← {back.label}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className={cardClass}>
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone={APPLICATION_STATUS_TONE[application.status]}>{statusLabel}</Chip>
              <Chip>{application.position.name}</Chip>
              {application.reapplied && <Chip tone="amber">재지원</Chip>}
              {application.editPhase && (
                <Chip tone={application.editPhase === "AFTER" ? "slate" : "amber"}>
                  공고 수정 {application.editPhase === "AFTER" ? "이후" : "이전"} 지원
                </Chip>
              )}
            </div>
            <h1 className="mt-3 text-2xl font-bold">
              {applicant.deleted ? "탈퇴한 사용자" : applicant.nickname}
              <span className="ml-2 text-base font-medium text-slate-500">님의 지원서</span>
            </h1>
            <p className="mt-1 text-sm text-slate-500">{formatDateTime(application.createdAt)} 제출</p>
            {isApplicant && application.status === "OFFERED" && application.offerExpiresAt && (
              <OfferActions
                applicationId={application.id}
                offerExpiresAt={application.offerExpiresAt}
                onResponded={() => setVersion((v) => v + 1)}
              />
            )}
            {application.positionRemoved && (
              <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                지원한 &lsquo;{application.position.name}&rsquo; 포지션이 공고 수정으로 모집에서 빠졌어요.
              </p>
            )}

            <h2 className="mt-6 text-sm font-semibold text-slate-500">자기소개</h2>
            <p className="mt-2 whitespace-pre-wrap break-words leading-7 text-slate-800">{application.introduction}</p>

            <h2 className="mt-6 text-sm font-semibold text-slate-500">포트폴리오 링크</h2>
            {application.portfolioLinks.length === 0 ? (
              <p className="mt-2 text-sm text-slate-400">링크가 없어요</p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-sm">
                {application.portfolioLinks.map((link) => (
                  <li key={link}>
                    <a href={link} target="_blank" rel="noopener noreferrer" className="break-all text-indigo-600 hover:underline">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className={cardClass}>
            <h2 className="font-bold">지원자 프로필</h2>
            <p className="mt-3 text-lg font-semibold">
              {applicant.deleted ? (
                "탈퇴한 사용자"
              ) : (
                <Link href={`/users/${applicant.id}`} className="hover:text-indigo-600 hover:underline">
                  {applicant.nickname}
                </Link>
              )}
            </p>
            {applicant.introduction ? (
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{applicant.introduction}</p>
            ) : (
              <p className="mt-1 text-sm text-slate-400">프로필 소개가 없어요</p>
            )}
            {applicant.positions.length > 0 && (
              <>
                <p className="mt-4 text-xs font-semibold text-slate-500">관심 포지션</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {applicant.positions.map((p) => (
                    <Chip key={p.id} tone="indigo">
                      {p.name}
                    </Chip>
                  ))}
                </div>
              </>
            )}
            {applicant.techStacks.length > 0 && (
              <>
                <p className="mt-4 text-xs font-semibold text-slate-500">기술 스택</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {applicant.techStacks.map((t) => (
                    <Chip key={t.id}>{t.name}</Chip>
                  ))}
                </div>
              </>
            )}
            {applicant.links.length > 0 && (
              <ul className="mt-4 space-y-1 text-sm">
                {applicant.links.map((link) => (
                  <li key={link}>
                    <a href={link} target="_blank" rel="noopener noreferrer" className="break-all text-indigo-600 hover:underline">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={cardClass}>
            <h2 className="font-bold">지원한 공고</h2>
            {recruitment.deleted ? (
              <p className="mt-3 font-semibold text-slate-500">{recruitment.title} (취소된 공고)</p>
            ) : (
              <Link href={`/recruitments/${recruitment.id}`} className="mt-3 block font-semibold hover:text-indigo-600">
                {recruitment.title}
              </Link>
            )}
            <p className="mt-1 text-sm text-slate-500">{recruitment.project.name}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
