"use client";

import { useId, useState } from "react";
import { OTHER_CATEGORY, TECH_STACK_CATEGORIES } from "@/lib/tech-stack-categories";
import type { Tag } from "@/lib/types";

type TechStackPickerProps = {
  options: Tag[];
  selectedIds: string[];
  max: number;
  onToggle: (id: string) => void;
};

// 기술 스택 선택. 범주 버튼을 누르면 그 범주의 기술 스택이 펼쳐지고, 범주는 한 번에 하나만 열린다(같은 범주를 다시 누르면 닫힘).
// 고른 기술 스택은 위에 모아 보여 주고 ×로 뺄 수 있다
export function TechStackPicker({ options, selectedIds, max, onToggle }: TechStackPickerProps) {
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  // 한 화면에 선택기가 둘 이상 있어도(숨겨 둔 이전 화면 포함) 펼침 영역 id가 겹치지 않게 한다
  const panelId = `${useId()}-tech-stack-panel`;

  const byName = new Map(options.map((t) => [t.name.toLowerCase(), t]));
  const categories = TECH_STACK_CATEGORIES.map(({ name, stacks }) => ({
    name,
    items: stacks.flatMap((stack) => byName.get(stack.toLowerCase()) ?? []),
  })).filter((c) => c.items.length > 0);
  // 범주 정의에 없는 기술 스택(관리자가 나중에 추가한 것 등)은 "기타"로
  const categorized = new Set(categories.flatMap((c) => c.items.map((t) => t.id)));
  const others = options.filter((t) => !categorized.has(t.id));
  if (others.length > 0) categories.push({ name: OTHER_CATEGORY, items: others });

  const selected = selectedIds.flatMap((id) => options.find((t) => t.id === id) ?? []);
  const full = selectedIds.length >= max;
  const open = categories.find((c) => c.name === openCategory);

  return (
    <div className="space-y-3">
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="고른 기술 스택">
          {selected.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onToggle(t.id)}
                aria-label={`${t.name} 빼기`}
                className="inline-flex items-center gap-1 rounded-full bg-indigo-600 py-1 pl-3 pr-2 text-sm text-white hover:bg-indigo-700"
              >
                {t.name} <span aria-hidden>×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="기술 스택 범주">
        {categories.map((c) => {
          const expanded = c.name === openCategory;
          const count = c.items.filter((t) => selectedIds.includes(t.id)).length;
          return (
            <button
              type="button"
              key={c.name}
              onClick={() => setOpenCategory(expanded ? null : c.name)}
              aria-expanded={expanded}
              aria-controls={panelId}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                expanded ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-slate-500"
              }`}
            >
              {c.name}
              {count > 0 && (
                <span className={`ml-1.5 text-xs ${expanded ? "text-indigo-200" : "text-indigo-600"}`}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {open && (
        <div id={panelId} role="region" aria-label={`${open.name} 기술 스택`} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex flex-wrap gap-2">
            {open.items.map((t) => {
              const isSelected = selectedIds.includes(t.id);
              return (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => onToggle(t.id)}
                  aria-pressed={isSelected}
                  disabled={full && !isSelected}
                  className={`rounded-full border px-3 py-1 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    isSelected ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400"
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
          {full && <p className="mt-2 text-xs text-slate-500">기술 스택은 {max}개까지 고를 수 있어요</p>}
        </div>
      )}
    </div>
  );
}
