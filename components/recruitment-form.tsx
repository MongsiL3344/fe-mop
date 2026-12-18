"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ErrorText, cardClass, inputClass, labelClass, primaryButtonClass } from "@/components/ui";
import { errorMessage } from "@/lib/api";
import type { ProjectPosition } from "@/lib/types";

const TITLE_MAX = 100;
const DESCRIPTION_MAX = 5000;

export type RecruitmentFormValues = {
  title: string;
  description: string;
  positions: { projectPositionId: string; count: number }[];
};

type Props = {
  // 프로젝트의 포지션(정원 포함). 이 중에서 모집할 포지션을 고른다
  projectPositions: ProjectPosition[];
  initial?: RecruitmentFormValues;
  submitLabel: string;
  submittingLabel: string;
  // 실패하면 throw. 오류 메시지는 폼이 보여준다
  onSubmit: (values: RecruitmentFormValues) => Promise<void>;
  cancel: ReactNode;
};

// 공고 등록·수정에 함께 쓰는 입력 폼
export function RecruitmentForm({ projectPositions, initial, submitLabel, submittingLabel, onSubmit, cancel }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  // 프로젝트 포지션 id → 모집 인원. 목록에 있는 포지션만 모집한다
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries((initial?.positions ?? []).map((p) => [p.projectPositionId, p.count])),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const togglePosition = (projectPositionId: string) => {
    setCounts((prev) => {
      const next = { ...prev };
      if (projectPositionId in next) delete next[projectPositionId];
      else next[projectPositionId] = 1;
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const positions = Object.entries(counts).map(([projectPositionId, count]) => ({ projectPositionId, count }));
    if (positions.length === 0) return setError("모집할 포지션을 하나 이상 골라 주세요");

    setSubmitting(true);
    try {
      await onSubmit({ title, description, positions });
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`${cardClass} space-y-6`}>
      <div>
        <label htmlFor="title" className={labelClass}>
          제목 <span className="text-red-500">*</span>
        </label>
        <input
          id="title"
          required
          maxLength={TITLE_MAX}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputClass}
          placeholder="예) 함께 MOP을 만들 프론트엔드 개발자를 찾아요"
        />
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="description" className={labelClass}>
            본문 <span className="text-red-500">*</span>
          </label>
          <span className="text-xs text-slate-400">
            {[...description].length}/{DESCRIPTION_MAX}
          </span>
        </div>
        <textarea
          id="description"
          required
          rows={10}
          maxLength={DESCRIPTION_MAX}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputClass}
          placeholder="프로젝트 소개, 하는 일, 원하는 팀원, 진행 방식 등을 자유롭게 적어 주세요"
        />
      </div>

      <fieldset>
        <legend className={labelClass}>
          모집 포지션과 인원 <span className="text-red-500">*</span>
        </legend>
        <p className="mb-3 text-xs text-slate-500">모집 인원은 포지션의 남은 자리(팀 정원 − 현재 팀원)를 넘을 수 없어요.</p>
        {projectPositions.length === 0 ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">이 프로젝트에는 포지션이 없어서 공고를 등록할 수 없어요.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {projectPositions.map((p) => {
              const selected = p.id in counts;
              return (
                <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input type="checkbox" checked={selected} onChange={() => togglePosition(p.id)} className="h-4 w-4 accent-indigo-600" />
                    <span className="font-medium">{p.position.name}</span>
                    <span className="text-xs text-slate-400">팀 정원 {p.capacity}명</span>
                  </label>
                  {selected && (
                    <label className="flex shrink-0 items-center gap-2 whitespace-nowrap text-slate-500">
                      모집
                      <input
                        type="number"
                        min={1}
                        max={p.capacity}
                        value={counts[p.id]}
                        onChange={(e) => setCounts((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))}
                        aria-label={`${p.position.name} 모집 인원`}
                        className={`${inputClass} w-20`}
                      />
                      명
                    </label>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>

      <ErrorText message={error} />
      <div className="flex justify-end gap-2">
        {cancel}
        <button type="submit" disabled={submitting || projectPositions.length === 0} className={primaryButtonClass}>
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
