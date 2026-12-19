"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { OfferActions } from "@/components/offer-actions";
import { RequireLogin } from "@/components/require-login";
import { Chip, ErrorText, PageLoading, cardClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import {
  APPLICATION_STATUS_TONE,
  applicationStatusText,
  formatDate,
  formatDateTime,
  type MyApplication,
} from "@/lib/types";

export function MyApplications() {
  return (
    <RequireLogin>
      <MyApplicationsContent />
    </RequireLogin>
  );
}

function MyApplicationsContent() {
  const [items, setItems] = useState<MyApplication[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ items: MyApplication[] }>("/applications/me")
      .then((res) => setItems(res.items))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">내 지원 내역</h1>
        <p className="mt-1 text-sm text-slate-500">내가 보낸 지원서를 최신순으로 모았어요</p>
      </div>
      {error ? (
        <ErrorText message={error} />
      ) : !items ? (
        <PageLoading />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="font-semibold text-slate-700">아직 지원한 공고가 없어요</p>
          <Link href="/recruitments" className="mt-2 inline-block text-sm font-semibold text-indigo-600 hover:underline">
            공고 찾으러 가기 →
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((a) => (
            <li key={a.id}>
              <ApplicationItem
                application={a}
                onChange={(next) => setItems((current) => current?.map((item) => (item.id === next.id ? next : item)) ?? null)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ApplicationItem({ application: a, onChange }: { application: MyApplication; onChange: (next: MyApplication) => void }) {
  const { recruitment } = a;
  const faded = ["INACTIVE", "REPLACED", "REJECTED", "DECLINED", "EXPIRED"].includes(a.status) || !!a.removal;

  return (
    <article className={`${cardClass} ${faded ? "opacity-75" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone={a.removal ? "rose" : APPLICATION_STATUS_TONE[a.status]}>{applicationStatusText(a)}</Chip>
        <Chip>{a.position.name}</Chip>
        {a.status === "SUBMITTED" && a.editedAfterApply && <Chip tone="amber">지원 후 공고 수정됨</Chip>}
        <span className="ml-auto text-xs text-slate-400">{formatDate(a.createdAt)} 지원</span>
      </div>

      {recruitment.deleted ? (
        <h2 className="mt-3 text-lg font-bold text-slate-500">
          {recruitment.title} <span className="text-sm font-medium">(취소된 공고)</span>
        </h2>
      ) : (
        <Link href={`/recruitments/${recruitment.id}`} className="mt-3 block text-lg font-bold hover:text-indigo-600">
          {recruitment.title}
        </Link>
      )}
      <p className="mt-0.5 text-sm text-slate-500">{recruitment.project.name}</p>

      {a.status === "INACTIVE" && (
        <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">
          {recruitment.deleted ? "공고가 취소되어 더 이상 진행되지 않는 지원서예요." : "공고가 마감되어 탈락 처리된 지원서예요."}
        </p>
      )}
      {a.status === "OFFERED" && a.offerExpiresAt && (
        <OfferActions applicationId={a.id} offerExpiresAt={a.offerExpiresAt} onResponded={onChange} />
      )}
      {a.status === "ACCEPTED" && a.removal && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-900">
          <p className="font-semibold">팀에서 추방되었어요 ({formatDateTime(a.removal.removedAt)})</p>
          <p className="mt-1 whitespace-pre-wrap break-words">
            <span className="font-medium">사유:</span> {a.removal.reason}
          </p>
          <p className="mt-1 text-xs text-rose-800">이 프로젝트의 공고에는 다시 지원할 수 없어요.</p>
        </div>
      )}
      {a.status === "ACCEPTED" && !a.removal && (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          팀에 합류했어요{a.acceptedAt && ` (${formatDateTime(a.acceptedAt)})`}.{" "}
          <Link href={`/projects/${recruitment.project.id}`} className="font-semibold underline">
            프로젝트로 가기 →
          </Link>
        </p>
      )}
      {a.status === "DECLINED" && (
        <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">합류 제안을 거절했어요.</p>
      )}
      {a.status === "EXPIRED" && (
        <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">
          응답 기한이 지나 다음 지원자에게 차례가 넘어갔어요.
        </p>
      )}
      {a.status === "WAITLISTED" && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          예비 {a.waitlistRank}번이에요. 앞선 합격자가 제안을 거절하면 차례가 와요.
        </p>
      )}
      {a.status === "REJECTED" && (
        <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">아쉽게도 이번 선발에서는 함께하지 못하게 됐어요.</p>
      )}
      {a.canReapply && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
          <span>
            {a.positionRemoved
              ? `지원한 '${a.position.name}' 포지션이 모집에서 빠졌어요. 다른 포지션으로 다시 지원할 수 있어요.`
              : "지원한 뒤 공고가 수정됐어요. 바뀐 내용을 확인하고 한 번 더 지원할 수 있어요."}
          </span>
          <Link href={`/recruitments/${recruitment.id}`} className="shrink-0 font-semibold text-amber-900 underline">
            다시 지원하기
          </Link>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
      <details className="group min-w-0 flex-1">
        <summary className="cursor-pointer text-sm font-medium text-slate-600 hover:text-slate-900">내가 쓴 지원서 보기</summary>
        <div className="mt-3 space-y-3 border-t border-slate-100 pt-3 text-sm">
          <p className="whitespace-pre-wrap break-words leading-6 text-slate-800">{a.introduction}</p>
        </div>
      </details>
      <Link href={`/applications/${a.id}`} className="shrink-0 text-sm font-semibold text-indigo-600 hover:underline">
        자세히 보기 →
      </Link>
      </div>
    </article>
  );
}
