"use client";

import { useEffect, useState } from "react";
import { ErrorText, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatDateTime, type MyApplication } from "@/lib/types";

// 남은 시간 문구: "23시간 12분", 1시간 미만이면 "12분"
const remainingText = (ms: number) => {
  const minutes = Math.max(Math.ceil(ms / 60000), 0);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}시간 ${minutes % 60}분` : `${minutes}분`;
};

type OfferActionsProps = {
  applicationId: string;
  offerExpiresAt: string;
  onResponded: (application: MyApplication) => void;
};

// 합류 제안 응답 상자: 남은 시간(30초마다 갱신)과 [합류하기] [거절하기]
export function OfferActions({ applicationId, offerExpiresAt, onResponded }: OfferActionsProps) {
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const left = new Date(offerExpiresAt).getTime() - now;
  const expired = left <= 0;

  const respond = async (action: "accept" | "decline") => {
    if (action === "decline" && !window.confirm("합류 제안을 거절할까요? 거절하면 되돌릴 수 없고, 차례가 다음 지원자에게 넘어가요.")) return;
    setError(null);
    setBusy(true);
    try {
      onResponded(await api<MyApplication>(`/applications/${applicationId}/${action}`, { method: "POST" }));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
      <p className="font-semibold">합격했어요! 팀에 합류할지 알려 주세요.</p>
      <p className="mt-1 text-xs text-emerald-800">
        {expired ? "응답 기한이 지났어요." : <>남은 시간 <b>{remainingText(left)}</b> · {formatDateTime(offerExpiresAt)}까지</>}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => respond("accept")} disabled={busy || expired} className={primaryButtonClass}>
          합류하기
        </button>
        <button type="button" onClick={() => respond("decline")} disabled={busy || expired} className={secondaryButtonClass}>
          거절하기
        </button>
        <ErrorText message={error} />
      </div>
    </div>
  );
}
