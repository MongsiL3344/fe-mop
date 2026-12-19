"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { TechStackPicker } from "@/components/tech-stack-picker";
import { ErrorText, inputClass, labelClass, primaryButtonClass } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { Tag, UserProfile } from "@/lib/types";

const NICKNAME_MIN = 2;
const NICKNAME_MAX = 20;
const INTRODUCTION_MAX = 100;
const LINKS_MAX = 5;
const LINK_MAX_LENGTH = 500;
const POSITIONS_MAX = 10;
const TECH_STACKS_MAX = 20;

// 서버와 같은 링크 규칙: http(s), 도메인 주소, 500자 이하
const isValidLink = (link: string) => {
  if (link.length > LINK_MAX_LENGTH) return false;
  try {
    const url = new URL(link);
    return (url.protocol === "http:" || url.protocol === "https:") && /^[^.]+(\.[^.]+)+$/.test(url.hostname);
  } catch {
    return false;
  }
};

type ProfileFormProps = {
  initial: UserProfile | null;
  submitLabel: string;
  onSaved: () => void;
  secondary?: ReactNode;
};

// 프로필 입력 폼(등록·수정 공용). 모든 항목이 필수다: 닉네임, 한 줄 소개, 링크 1개 이상, 관심 포지션 1개 이상, 기술 스택 1개 이상
export function ProfileForm({ initial, submitLabel, onSaved, secondary }: ProfileFormProps) {
  const [positionOptions, setPositionOptions] = useState<Tag[]>([]);
  const [techStackOptions, setTechStackOptions] = useState<Tag[]>([]);
  const [nickname, setNickname] = useState(initial?.nickname ?? "");
  const [introduction, setIntroduction] = useState(initial?.introduction ?? "");
  const [links, setLinks] = useState<string[]>(initial && initial.links.length > 0 ? initial.links : [""]);
  const [positionIds, setPositionIds] = useState<string[]>(initial?.positions.map((p) => p.id) ?? []);
  const [techStackIds, setTechStackIds] = useState<string[]>(initial?.techStacks.map((t) => t.id) ?? []);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([api<{ items: Tag[] }>("/tags/positions"), api<{ items: Tag[] }>("/tags/tech-stacks")])
      .then(([positions, stacks]) => {
        setPositionOptions(positions.items);
        setTechStackOptions(stacks.items);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const toggle = (ids: string[], id: string, max: number) =>
    ids.includes(id) ? ids.filter((x) => x !== id) : ids.length < max ? [...ids, id] : ids;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedNickname = nickname.trim();
    const trimmedIntroduction = introduction.trim();
    const trimmedLinks = links.map((l) => l.trim()).filter((l) => l !== "");
    if ([...trimmedNickname].length < NICKNAME_MIN || [...trimmedNickname].length > NICKNAME_MAX) {
      return setError(`닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자여야 해요`);
    }
    if (trimmedIntroduction === "") return setError("한 줄 소개를 입력해 주세요");
    if ([...trimmedIntroduction].length > INTRODUCTION_MAX) return setError(`한 줄 소개는 ${INTRODUCTION_MAX}자 이하여야 해요`);
    if (trimmedLinks.length === 0) return setError("링크를 1개 이상 입력해 주세요");
    const invalid = trimmedLinks.find((l) => !isValidLink(l));
    if (invalid) return setError(`올바른 http(s) 주소가 아니에요: ${invalid}`);
    if (new Set(trimmedLinks).size !== trimmedLinks.length) return setError("같은 링크를 두 번 넣을 수 없어요");
    if (positionIds.length === 0) return setError("관심 포지션을 1개 이상 골라 주세요");
    if (techStackIds.length === 0) return setError("기술 스택을 1개 이상 골라 주세요");

    setSubmitting(true);
    try {
      await api<UserProfile>("/users/me", {
        method: "PATCH",
        body: JSON.stringify({ nickname: trimmedNickname, introduction: trimmedIntroduction, links: trimmedLinks, positionIds, techStackIds }),
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      // 저장 뒤 다른 화면으로 가도 이 화면 상태가 남아 있을 수 있어(숨겨 둔 이전 화면) 항상 되돌린다
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div>
        <label htmlFor="profile-nickname" className={labelClass}>
          닉네임 <span className="text-red-500">*</span>
        </label>
        <input id="profile-nickname" value={nickname} maxLength={NICKNAME_MAX} onChange={(e) => setNickname(e.target.value)} className={inputClass} />
      </div>

      <div>
        <label htmlFor="profile-introduction" className={labelClass}>
          한 줄 소개 <span className="text-red-500">*</span>
        </label>
        <input
          id="profile-introduction"
          value={introduction}
          maxLength={INTRODUCTION_MAX}
          onChange={(e) => setIntroduction(e.target.value)}
          className={inputClass}
          placeholder="예) 사용자 경험을 고민하는 프론트엔드 개발자예요"
        />
        <p className="mt-1 text-right text-xs text-slate-400">
          {[...introduction].length}/{INTRODUCTION_MAX}
        </p>
      </div>

      <fieldset>
        <legend className={labelClass}>
          링크 <span className="text-red-500">*</span>{" "}
          <span className="font-normal text-slate-400">
            ({links.filter((l) => l.trim() !== "").length}/{LINKS_MAX})
          </span>
        </legend>
        <p className="mb-2 text-xs text-slate-500">GitHub, 블로그, 포트폴리오 같은 http(s) 주소를 1개 이상 넣어 주세요.</p>
        <div className="space-y-2">
          {links.map((link, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={link}
                maxLength={LINK_MAX_LENGTH}
                onChange={(e) => setLinks(links.map((l, j) => (j === i ? e.target.value : l)))}
                aria-label={`링크 ${i + 1}`}
                placeholder="https://"
                className={inputClass}
              />
              {links.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLinks(links.filter((_, j) => j !== i))}
                  aria-label={`링크 ${i + 1} 지우기`}
                  className="shrink-0 rounded-lg px-3 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
        {links.length < LINKS_MAX && (
          <button type="button" onClick={() => setLinks([...links, ""])} className="mt-2 text-sm font-semibold text-indigo-600 hover:underline">
            + 링크 추가
          </button>
        )}
      </fieldset>

      <fieldset>
        <legend className={labelClass}>
          관심 포지션 <span className="text-red-500">*</span>{" "}
          <span className="font-normal text-slate-400">
            ({positionIds.length}/{POSITIONS_MAX})
          </span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {positionOptions.map((p) => {
            const selected = positionIds.includes(p.id);
            return (
              <button
                type="button"
                key={p.id}
                onClick={() => setPositionIds(toggle(positionIds, p.id, POSITIONS_MAX))}
                aria-pressed={selected}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  selected ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400"
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className={labelClass}>
          기술 스택 <span className="text-red-500">*</span>{" "}
          <span className="font-normal text-slate-400">
            ({techStackIds.length}/{TECH_STACKS_MAX})
          </span>
        </legend>
        <TechStackPicker
          options={techStackOptions}
          selectedIds={techStackIds}
          max={TECH_STACKS_MAX}
          onToggle={(id) => setTechStackIds(toggle(techStackIds, id, TECH_STACKS_MAX))}
        />
      </fieldset>

      <ErrorText message={error} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {secondary}
        <button type="submit" disabled={submitting} className={primaryButtonClass}>
          {submitting ? "저장 중..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
