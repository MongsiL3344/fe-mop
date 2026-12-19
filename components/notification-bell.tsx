"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { formatDateTime, type Notification } from "@/lib/types";

// 읽음 처리 API가 없어서, 마지막으로 알림을 열어 본 시각을 브라우저에 저장해 새 알림 점을 표시한다
const LAST_SEEN_KEY = "mop:notifications:lastSeen";

const readLastSeen = () => Number(window.localStorage.getItem(LAST_SEEN_KEY) ?? 0);

export function NotificationBell() {
  const [items, setItems] = useState<Notification[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [hasNew, setHasNew] = useState(false);
  const [open, setOpen] = useState(false);

  const load = useCallback(
    () =>
      api<{ items: Notification[] }>("/notifications")
        .then((res) => {
          setItems(res.items);
          setFailed(false);
          const newest = res.items[0];
          setHasNew(newest !== undefined && new Date(newest.createdAt).getTime() > readLastSeen());
        })
        .catch(() => setFailed(true)),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  // 새 알림이 생기면 서버가 실시간 통로로 알려 준다 → 바로 다시 불러와 빨간 점을 띄운다
  useEffect(() => {
    const socket = getSocket();
    const onNew = () => load();
    socket.on("notification:new", onNew);
    if (!socket.connected) socket.connect();
    return () => {
      socket.off("notification:new", onNew);
    };
  }, [load]);

  const toggle = () => {
    if (open) return setOpen(false);
    setOpen(true);
    window.localStorage.setItem(LAST_SEEN_KEY, String(Date.now()));
    setHasNew(false);
    load();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={hasNew ? "알림 (새 알림 있음)" : "알림"}
        aria-expanded={open}
        className="relative rounded-lg p-1 text-slate-600 hover:bg-slate-100 sm:p-2"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {hasNew && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />}
      </button>

      {open && (
        <>
          {/* 바깥을 누르면 닫힘 */}
          <button type="button" aria-label="알림 닫기" onClick={() => setOpen(false)} className="fixed inset-0 z-10 cursor-default" />
          <div role="dialog" aria-label="알림 목록" className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
            <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold">알림</p>
            <div className="max-h-96 overflow-y-auto">
              {failed ? (
                <p className="px-4 py-6 text-center text-sm text-slate-500">알림을 불러오지 못했어요</p>
              ) : !items ? (
                <p className="px-4 py-6 text-center text-sm text-slate-500">불러오는 중...</p>
              ) : items.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-slate-500">아직 알림이 없어요</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {items.map((n) => (
                    <li key={n.id} className="px-4 py-3">
                      <p className="text-sm leading-5 text-slate-800">{n.content}</p>
                      <p className="mt-1 text-xs text-slate-400">{formatDateTime(n.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link href="/applications" onClick={() => setOpen(false)} className="block border-t border-slate-100 px-4 py-2.5 text-center text-sm font-semibold text-indigo-600 hover:bg-slate-50">
              내 지원 내역 보기
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
