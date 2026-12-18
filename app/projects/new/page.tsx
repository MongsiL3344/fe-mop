"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { RequireLogin } from "@/components/require-login";
import { ErrorText, cardClass, inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { MEETING_TYPE_LABEL, PURPOSE_LABEL, type MeetingType, type Project, type ProjectPurpose, type Tag } from "@/lib/types";

export default function NewProjectPage() {
  return (
    <RequireLogin>
      <NewProjectForm />
    </RequireLogin>
  );
}

const MAX_TECH_STACKS = 20;
const MAX_POSITIONS = 10;

function NewProjectForm() {
  const router = useRouter();
  const [techStackOptions, setTechStackOptions] = useState<Tag[]>([]);
  const [positionOptions, setPositionOptions] = useState<Tag[]>([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState(3);
  const [meetingType, setMeetingType] = useState<MeetingType>("ONLINE");
  const [purpose, setPurpose] = useState<ProjectPurpose>("PORTFOLIO");
  const [techStackIds, setTechStackIds] = useState<string[]>([]);
  // 포지션 id → 정원
  const [positions, setPositions] = useState<{ positionId: string; capacity: number }[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([api<{ items: Tag[] }>("/tags/tech-stacks"), api<{ items: Tag[] }>("/tags/positions")])
      .then(([stacks, pos]) => {
        setTechStackOptions(stacks.items);
        setPositionOptions(pos.items);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const toggleTechStack = (id: string) => {
    setTechStackIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : ids.length < MAX_TECH_STACKS ? [...ids, id] : ids));
  };

  const togglePosition = (id: string) => {
    setPositions((list) =>
      list.some((p) => p.positionId === id)
        ? list.filter((p) => p.positionId !== id)
        : list.length < MAX_POSITIONS
          ? [...list, { positionId: id, capacity: 1 }]
          : list,
    );
  };

  const setCapacity = (id: string, capacity: number) => {
    setPositions((list) => list.map((p) => (p.positionId === id ? { ...p, capacity } : p)));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const project = await api<Project>("/projects", {
        method: "POST",
        body: JSON.stringify({ name, description, duration, meetingType, purpose, techStackIds, positions }),
      });
      router.push(`/projects/${project.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  const positionName = (id: string) => positionOptions.find((p) => p.id === id)?.name ?? "";

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">새 프로젝트 만들기</h1>
      <p className="mt-1 text-sm text-slate-500">프로젝트를 만들면 내가 팀장이 돼요</p>

      <form onSubmit={onSubmit} className={`${cardClass} mt-6 space-y-6`}>
        <div>
          <label htmlFor="name" className={labelClass}>
            프로젝트 이름 <span className="text-red-500">*</span>
          </label>
          <input id="name" required maxLength={50} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="예) 개발자 팀 매칭 플랫폼 MOP" />
        </div>

        <div>
          <label htmlFor="description" className={labelClass}>
            프로젝트 소개
          </label>
          <textarea id="description" rows={4} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} placeholder="어떤 프로젝트인지 소개해 주세요" />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="duration" className={labelClass}>
              예상 기간(개월) <span className="text-red-500">*</span>
            </label>
            <input id="duration" type="number" min={1} max={36} required value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={inputClass} />
          </div>
          <div>
            <label htmlFor="meetingType" className={labelClass}>
              진행 방식
            </label>
            <select id="meetingType" value={meetingType} onChange={(e) => setMeetingType(e.target.value as MeetingType)} className={inputClass}>
              {(Object.keys(MEETING_TYPE_LABEL) as MeetingType[]).map((k) => (
                <option key={k} value={k}>
                  {MEETING_TYPE_LABEL[k]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="purpose" className={labelClass}>
              목적
            </label>
            <select id="purpose" value={purpose} onChange={(e) => setPurpose(e.target.value as ProjectPurpose)} className={inputClass}>
              {(Object.keys(PURPOSE_LABEL) as ProjectPurpose[]).map((k) => (
                <option key={k} value={k}>
                  {PURPOSE_LABEL[k]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset>
          <legend className={labelClass}>
            기술 스택 <span className="font-normal text-slate-400">({techStackIds.length}/{MAX_TECH_STACKS})</span>
          </legend>
          {techStackOptions.length === 0 ? (
            <p className="text-sm text-slate-400">등록된 기술 스택이 없어요 (관리자가 추가해야 해요)</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {techStackOptions.map((t) => {
                const selected = techStackIds.includes(t.id);
                return (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => toggleTechStack(t.id)}
                    aria-pressed={selected}
                    className={`rounded-full border px-3 py-1 text-sm transition ${selected ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400"}`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          )}
        </fieldset>

        <fieldset>
          <legend className={labelClass}>
            포지션과 팀 정원 <span className="font-normal text-slate-400">({positions.length}/{MAX_POSITIONS})</span>
          </legend>
          <p className="mb-2 text-xs text-slate-500">필요한 포지션을 고르고, 포지션마다 팀에 필요한 총 인원을 정해 주세요. 공고는 이 포지션으로 모집해요.</p>
          {positionOptions.length === 0 ? (
            <p className="text-sm text-slate-400">등록된 포지션이 없어요 (관리자가 추가해야 해요)</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {positionOptions.map((p) => {
                const selected = positions.some((x) => x.positionId === p.id);
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => togglePosition(p.id)}
                    aria-pressed={selected}
                    className={`rounded-full border px-3 py-1 text-sm transition ${selected ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400"}`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          )}
          {positions.length > 0 && (
            <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {positions.map((p) => (
                <li key={p.positionId} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="font-medium">{positionName(p.positionId)}</span>
                  <label className="flex shrink-0 items-center gap-2 whitespace-nowrap text-slate-500">
                    정원
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={p.capacity}
                      onChange={(e) => setCapacity(p.positionId, Number(e.target.value))}
                      aria-label={`${positionName(p.positionId)} 정원`}
                      className={`${inputClass} w-20`}
                    />
                    명
                  </label>
                </li>
              ))}
            </ul>
          )}
        </fieldset>

        <ErrorText message={error} />
        <div className="flex justify-end gap-2">
          <Link href="/" className={secondaryButtonClass}>
            취소
          </Link>
          <button type="submit" disabled={submitting} className={primaryButtonClass}>
            {submitting ? "만드는 중..." : "프로젝트 만들기"}
          </button>
        </div>
      </form>
    </div>
  );
}
