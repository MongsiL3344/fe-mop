"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireLogin } from "@/components/require-login";
import { ErrorText, PageLoading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatDateTime, type ChatRoomItem } from "@/lib/types";

export default function ChatsPage() {
  return (
    <RequireLogin>
      <ChatList />
    </RequireLogin>
  );
}

// 내가 참여 중인 팀 대화방 목록(최근 대화 순)
function ChatList() {
  const [items, setItems] = useState<ChatRoomItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ items: ChatRoomItem[] }>("/chats")
      .then((res) => setItems(res.items))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">채팅</h1>
        <p className="mt-1 text-sm text-slate-500">참여 중인 팀의 대화방이에요</p>
      </div>
      {error ? (
        <ErrorText message={error} />
      ) : !items ? (
        <PageLoading />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="font-semibold text-slate-700">참여 중인 대화방이 없어요</p>
          <p className="mt-1 text-sm text-slate-500">공고를 올리거나 팀에 합류하면 팀 대화방이 생겨요.</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {items.map((room) => (
            <li key={room.id}>
              <Link href={`/chats/${room.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                  {room.project.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <p className="truncate font-semibold text-slate-900">{room.project.name}</p>
                    <span className="shrink-0 text-xs text-slate-400">{room.memberCount}명</span>
                    {room.lastMessage && (
                      <span className="ml-auto shrink-0 text-xs text-slate-400">{formatDateTime(room.lastMessage.createdAt)}</span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-slate-500">
                    {!room.lastMessage
                      ? "아직 대화가 없어요"
                      : room.lastMessage.sender
                        ? `${room.lastMessage.sender.deleted ? "탈퇴한 사용자" : room.lastMessage.sender.nickname}: ${room.lastMessage.content}`
                        : room.lastMessage.content}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
