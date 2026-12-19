"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { RequireLogin } from "@/components/require-login";
import { ErrorText, PageLoading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getSocket } from "@/lib/socket";
import { CHAT_ALLOWED, CHAT_MESSAGE_MAX, type ChatMessage, type ChatRoomDetail } from "@/lib/types";

const PAGE_SIZE = 50;
// 마지막으로 본 메시지를 찾으려고 처음 열 때 자동으로 불러오는 최대 메시지 수
const AUTO_LOAD_MAX = 300;

// 대화방에서 마지막으로 본(화면 맨 아래에 보이던) 메시지 id를 사용자·대화방별로 브라우저에 기억한다
const lastSeenKey = (userId: string, roomId: string) => `mop:chat:lastSeen:${userId}:${roomId}`;

export function ChatRoomView() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequireLogin>
      <ChatRoom key={id} roomId={id} />
    </RequireLogin>
  );
}

// 같은 id의 메시지는 한 번만(보낸 응답과 실시간 전달이 겹칠 수 있다), 시간 순서로
const mergeMessages = (current: ChatMessage[], incoming: ChatMessage[]) => {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
};

const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" });
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });

// 팀 대화방. 처음에는 최근 메시지를, 위의 버튼으로 이전 메시지를 불러오고, 새 메시지는 실시간으로 받는다
function ChatRoom({ roomId }: { roomId: string }) {
  const { me } = useAuth();
  const [room, setRoom] = useState<ChatRoomDetail | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  // 처음 열 때 마지막으로 본 메시지. 그 뒤에 새 메시지가 있으면 아래에 "여기까지 읽었어요" 구분선을 넣는다
  const [readMarkerId, setReadMarkerId] = useState<string | null>(null);
  // 다음 렌더 뒤 스크롤을 어떻게 맞출지: 맨 아래로, 맨 위로, 마지막으로 본 위치로, 또는 이전 메시지를 위에 붙였을 때 보던 위치 유지
  const scrollPlan = useRef<
    { kind: "bottom" } | { kind: "top" } | { kind: "marker" } | { kind: "keep"; fromBottom: number } | null
  >(null);
  // 처음 위치를 맞춘 뒤부터 스크롤 위치를 기억한다(불러오는 중의 스크롤은 기억하지 않음)
  const positioned = useRef(false);
  const myId = me?.id;

  const loadRoom = useCallback(
    () =>
      api<ChatRoomDetail>(`/chats/${roomId}`)
        .then(setRoom)
        .catch((err) => setLoadError(errorMessage(err))),
    [roomId],
  );

  /**
   * 처음 불러오기(다른 화면에 갔다 돌아올 때도). 최근 메시지를 불러오고, 마지막으로 본 메시지가 그 안에 없으면
   * 최대 AUTO_LOAD_MAX개까지 이전 메시지를 더 불러와 찾는다.
   * - 찾았고 그 뒤에 새 메시지가 있으면 그 위치로(새 메시지가 한 화면에 다 들어오면 결국 맨 아래)
   * - 끝까지 못 찾았으면(너무 오래전) 불러온 것 중 가장 오래된 메시지부터
   * - 기억이 없거나 마지막 메시지까지 봤으면 맨 아래로
   */
  useEffect(() => {
    let cancelled = false;
    positioned.current = false;
    loadRoom();
    const fetchPage = (before?: string) =>
      api<{ items: ChatMessage[]; hasMore: boolean }>(
        `/chats/${roomId}/messages?limit=${PAGE_SIZE}${before ? `&before=${before}` : ""}`,
      );
    const load = async () => {
      const saved = myId ? window.localStorage.getItem(lastSeenKey(myId, roomId)) : null;
      const first = await fetchPage();
      let items = first.items;
      let more = first.hasMore;
      while (saved && more && items.length < AUTO_LOAD_MAX && !items.some((m) => m.id === saved)) {
        const oldest = items[0];
        if (!oldest || cancelled) break;
        const older = await fetchPage(oldest.id);
        items = [...older.items, ...items];
        more = older.hasMore;
      }
      if (cancelled) return;
      const index = saved ? items.findIndex((m) => m.id === saved) : -1;
      if (index >= 0 && index < items.length - 1) {
        setReadMarkerId(saved);
        scrollPlan.current = { kind: "marker" };
      } else if (saved && index < 0 && more) {
        setReadMarkerId(null);
        scrollPlan.current = { kind: "top" };
      } else {
        setReadMarkerId(null);
        scrollPlan.current = { kind: "bottom" };
      }
      setMessages((current) => mergeMessages(current, items));
      setHasMore(more);
    };
    load().catch((err) => {
      if (!cancelled) setLoadError(errorMessage(err));
    });
    return () => {
      cancelled = true;
    };
  }, [roomId, loadRoom, myId]);

  // 실시간: 연결되면(다시 연결될 때도) 대화방에 들어가고, 새 메시지와 내보내짐을 받는다
  useEffect(() => {
    const socket = getSocket();
    const joinRoom = () => socket.emit("chat:join", roomId);
    const onMessage = (message: ChatMessage) => {
      if (message.roomId !== roomId) return;
      const list = listRef.current;
      // 맨 아래 근처를 보고 있었다면 새 메시지를 따라 내려간다
      if (list && list.scrollHeight - list.scrollTop - list.clientHeight < 120) scrollPlan.current = { kind: "bottom" };
      setMessages((current) => mergeMessages(current, [message]));
      // 합류·퇴장 안내가 오면 참여자 목록을 다시 읽는다
      if (message.type === "SYSTEM") loadRoom();
    };
    const onRemoved = (payload: { roomId: string }) => {
      if (payload.roomId === roomId) setRemoved(true);
    };
    socket.on("connect", joinRoom);
    socket.on("chat:message", onMessage);
    socket.on("chat:removed", onRemoved);
    if (socket.connected) joinRoom();
    else socket.connect();
    return () => {
      socket.emit("chat:leave", roomId);
      socket.off("connect", joinRoom);
      socket.off("chat:message", onMessage);
      socket.off("chat:removed", onRemoved);
    };
  }, [roomId, loadRoom]);

  /**
   * 지금 화면 맨 아래에 보이는 메시지를 마지막으로 본 메시지로 기억한다.
   * 목록이 숨겨져 있거나(다른 화면으로 이동) 처음 위치를 맞추기 전에는 기억하지 않는다
   */
  const rememberLastSeen = useCallback(() => {
    const list = listRef.current;
    if (!list || !myId || !positioned.current || list.clientHeight === 0) return;
    const bottom = list.getBoundingClientRect().bottom;
    const rows = list.querySelectorAll<HTMLElement>("[data-message-id]");
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      const row = rows[i];
      if (row && row.getBoundingClientRect().top < bottom) {
        const id = row.dataset.messageId;
        if (id) window.localStorage.setItem(lastSeenKey(myId, roomId), id);
        return;
      }
    }
  }, [myId, roomId]);

  // 메시지(또는 대화방 정보)가 바뀐 뒤 스크롤 맞추기. 목록이 아직 그려지지 않았으면 계획을 남겨 둔다
  useLayoutEffect(() => {
    const list = listRef.current;
    const plan = scrollPlan.current;
    if (!list || !plan) return;
    if (plan.kind === "bottom") list.scrollTop = list.scrollHeight;
    else if (plan.kind === "top") list.scrollTop = 0;
    else if (plan.kind === "keep") list.scrollTop = list.scrollHeight - plan.fromBottom;
    else {
      // 구분선이 화면 위쪽에 오도록(마지막으로 본 메시지 끝이 살짝 보이게). 새 메시지가 짧으면 브라우저가 맨 아래로 맞춘다
      const marker = list.querySelector("[data-read-marker]");
      if (marker) {
        const top = marker.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
        list.scrollTop = top - 48;
      } else list.scrollTop = list.scrollHeight;
    }
    scrollPlan.current = null;
    positioned.current = true;
    rememberLastSeen();
  }, [messages, room, rememberLastSeen]);

  // 스크롤할 때마다(한 프레임에 한 번) 마지막으로 본 메시지를 기억한다
  const scrollFrame = useRef<number | null>(null);
  const onListScroll = () => {
    if (scrollFrame.current !== null) return;
    scrollFrame.current = window.requestAnimationFrame(() => {
      scrollFrame.current = null;
      rememberLastSeen();
    });
  };

  const loadOlder = async () => {
    const first = messages[0];
    if (!first || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await api<{ items: ChatMessage[]; hasMore: boolean }>(
        `/chats/${roomId}/messages?limit=${PAGE_SIZE}&before=${first.id}`,
      );
      const list = listRef.current;
      if (list) scrollPlan.current = { kind: "keep", fromBottom: list.scrollHeight - list.scrollTop };
      setMessages((current) => mergeMessages(current, res.items));
      setHasMore(res.hasMore);
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoadingOlder(false);
    }
  };

  const onSent = (message: ChatMessage) => {
    scrollPlan.current = { kind: "bottom" };
    setMessages((current) => mergeMessages(current, [message]));
  };

  if (loadError && !room) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-10 text-center">
        <ErrorText message={loadError} />
        <Link href="/chats" className="text-sm font-semibold text-indigo-600 hover:underline">
          ← 채팅 목록
        </Link>
      </div>
    );
  }
  if (!room) return <PageLoading />;

  return (
    <div className="mx-auto flex h-[calc(100dvh-8.5rem)] max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
        <Link href="/chats" aria-label="채팅 목록" className="rounded-lg px-1.5 py-1 text-slate-500 hover:bg-slate-100">
          ←
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/projects/${room.project.id}`} className="block truncate font-bold hover:text-indigo-600">
            {room.project.name}
          </Link>
          <p className="truncate text-xs text-slate-500" aria-label="참여자">
            참여자 {room.members.length}명 · {room.members.map((m) => (m.deleted ? "탈퇴한 사용자" : m.nickname)).join(", ")}
          </p>
        </div>
      </header>

      <div ref={listRef} onScroll={onListScroll} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4" aria-label="메시지 목록">
        {hasMore && (
          <div className="text-center">
            <button
              type="button"
              onClick={loadOlder}
              disabled={loadingOlder}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              {loadingOlder ? "불러오는 중..." : "이전 메시지 더 보기"}
            </button>
          </div>
        )}
        {messages.length === 0 && <p className="py-10 text-center text-sm text-slate-400">아직 대화가 없어요. 첫 메시지를 보내 보세요.</p>}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const newDay = !prev || dayLabel(prev.createdAt) !== dayLabel(m.createdAt);
          return (
            <div key={m.id}>
              {newDay && <p className="my-2 text-center text-xs text-slate-400">{dayLabel(m.createdAt)}</p>}
              <div data-message-id={m.id}>
                <MessageRow message={m} mine={m.sender?.id === me?.id} />
              </div>
              {m.id === readMarkerId && (
                <div data-read-marker className="mt-3 flex items-center gap-2 text-xs font-medium text-indigo-600" role="separator">
                  <span className="h-px flex-1 bg-indigo-200" />
                  여기까지 읽었어요
                  <span className="h-px flex-1 bg-indigo-200" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {removed ? (
        <p className="border-t border-rose-200 bg-rose-50 px-4 py-3 text-center text-sm text-rose-800">
          팀에서 나가게 되어 더 이상 이 대화방에 참여할 수 없어요.
        </p>
      ) : (
        <MessageInput roomId={roomId} onSent={onSent} />
      )}
    </div>
  );
}

function MessageRow({ message: m, mine }: { message: ChatMessage; mine: boolean }) {
  if (m.type === "SYSTEM" || !m.sender) {
    return (
      <p className="text-center">
        <span className="inline-block rounded-full bg-slate-200/70 px-3 py-1 text-xs text-slate-600">{m.content}</span>
      </p>
    );
  }
  const name = m.sender.deleted ? "탈퇴한 사용자" : m.sender.nickname;
  return (
    <div className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
      <div className={`max-w-[75%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
        {!mine &&
          (m.sender.deleted ? (
            <span className="mb-0.5 text-xs text-slate-500">{name}</span>
          ) : (
            <Link href={`/users/${m.sender.id}`} className="mb-0.5 text-xs text-slate-500 hover:text-indigo-600">
              {name}
            </Link>
          ))}
        <p
          className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm leading-6 ${
            mine ? "rounded-br-sm bg-indigo-600 text-white" : "rounded-bl-sm border border-slate-200 bg-white text-slate-900"
          }`}
        >
          {m.content}
        </p>
      </div>
      <span className="shrink-0 pb-1 text-[11px] text-slate-400">{timeLabel(m.createdAt)}</span>
    </div>
  );
}

// 입력창. Enter로 보내고 Shift+Enter로 줄을 바꾼다(한글 조합 중 Enter는 보내지 않음)
function MessageInput({ roomId, onSent }: { roomId: string; onSent: (message: ChatMessage) => void }) {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const trimmed = content.replace(/\r\n?/g, "\n").trim();
  const length = [...trimmed].length;

  const send = async () => {
    setError(null);
    if (length === 0 || sending) return;
    if (length > CHAT_MESSAGE_MAX) return setError(`메시지는 ${CHAT_MESSAGE_MAX}자까지 보낼 수 있어요`);
    if (!CHAT_ALLOWED.test(trimmed)) return setError("한글, 영어, 숫자, 기호만 보낼 수 있어요");
    setSending(true);
    try {
      const message = await api<ChatMessage>(`/chats/${roomId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content: trimmed }),
      });
      setContent("");
      onSent(message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send();
    }
  };

  return (
    <form onSubmit={onSubmit} className="border-t border-slate-200 bg-white px-3 py-3">
      <ErrorText message={error} />
      <div className="flex items-end gap-2">
        <textarea
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            // 오류를 본 뒤 다시 입력하기 시작하면 안내를 숨긴다
            setError(null);
          }}
          onKeyDown={onKeyDown}
          rows={2}
          aria-label="메시지 입력"
          placeholder="메시지를 입력하세요 (Enter 보내기, Shift+Enter 줄바꿈)"
          className="max-h-40 min-h-[2.75rem] flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
        <button
          type="submit"
          disabled={sending || length === 0}
          className="h-11 shrink-0 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          보내기
        </button>
      </div>
      <p className={`mt-1 text-right text-xs ${length > CHAT_MESSAGE_MAX ? "text-red-600" : "text-slate-400"}`}>
        {length}/{CHAT_MESSAGE_MAX}
      </p>
    </form>
  );
}
