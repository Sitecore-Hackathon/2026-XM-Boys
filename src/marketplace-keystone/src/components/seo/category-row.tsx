"use client";

import {
  Search,
  Accessibility,
  BookOpen,
  Gauge,
} from "lucide-react";
import type { Category, CategoryId } from "@/types";

const iconMap: Record<
  CategoryId,
  React.ComponentType<{ className?: string }>
> = {
  seo: Search,
  accessibility: Accessibility,
  readability: BookOpen,
  performance: Gauge,
};

function getBadgeStyle(count: number, severity?: string) {
  if (count === 0) {
    return {
      bg: "bg-ks-surface",
      border: "border-ks-border",
      text: "text-ks-muted",
    };
  }
  if (severity === "critical" || count >= 2) {
    return {
      bg: "bg-[rgba(220,38,38,0.1)]",
      border: "border-[rgba(220,38,38,0.2)]",
      text: "text-ks-critical",
    };
  }
  return {
    bg: "bg-[rgba(217,119,6,0.1)]",
    border: "border-[rgba(217,119,6,0.2)]",
    text: "text-ks-warning",
  };
}

interface CategoryRowProps {
  category: Category;
  isExpanded: boolean;
  onToggle: () => void;
  onNavigate: (categoryId: CategoryId) => void;
}

export function CategoryRow({
  category,
  isExpanded,
  onToggle,
  onNavigate,
}: CategoryRowProps) {
  const Icon = iconMap[category.id];
  const hasCritical = category.issues.some((i) => i.severity === "critical");
  const badge = getBadgeStyle(
    category.issueCount,
    hasCritical ? "critical" : "warning"
  );

  const unresolvedIssues = category.issues.filter((i) => !i.resolved);

  return (
    <div className="border-t border-ks-border first:border-t-0">
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between px-4 py-3 transition-colors hover:bg-[#f9fafb]"
      >
        <div className="flex items-center gap-3">
          <Icon className="size-[14px] text-ks-muted" />
          <span className="text-xs font-bold uppercase tracking-wide text-ks-text">
            {category.label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`flex min-w-5 items-center justify-center rounded-full border px-[7px] py-[3px] text-[10px] font-bold ${badge.bg} ${badge.border} ${badge.text}`}
          >
            {category.issueCount}
          </span>
          <svg
            className={`size-2 text-ks-muted transition-transform ${isExpanded ? "rotate-180" : ""}`}
            viewBox="0 0 8 5"
            fill="none"
          >
            <path
              d="M1 1L4 4L7 1"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </button>

      {isExpanded && unresolvedIssues.length > 0 && (
        <div className="border-t border-ks-border/50 bg-ks-surface/30 px-4 py-2 space-y-1">
          {unresolvedIssues.map((issue) => (
            <button
              key={issue.id}
              onClick={() => onNavigate(category.id)}
              className="flex w-full flex-col gap-1 rounded p-2 text-left transition-colors hover:bg-ks-surface"
            >
              <span className="text-[13px] font-medium text-ks-text">
                {issue.title}
              </span>
              <div className="flex items-center gap-1.5">
                {issue.severity === "critical" && (
                  <div className="size-1.5 rounded-full bg-ks-critical" />
                )}
                <span className="text-[11px] text-ks-muted truncate max-w-[180px]">
                  {issue.context}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
