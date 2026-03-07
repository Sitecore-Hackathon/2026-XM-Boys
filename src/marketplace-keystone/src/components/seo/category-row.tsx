"use client";

import {
  Search,
  Palette,
  Accessibility,
  BookOpen,
  Gauge,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Category, CategoryId } from "@/types";

const iconMap: Record<
  CategoryId,
  React.ComponentType<{ className?: string }>
> = {
  seo: Search,
  brandVoice: Palette,
  accessibility: Accessibility,
  readability: BookOpen,
  performance: Gauge,
};

function getBadgeColorScheme(
  count: number,
  severity?: string
): "neutral" | "danger" | "warning" {
  if (count === 0) return "neutral";
  if (severity === "critical" || count >= 2) return "danger";
  return "warning";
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
  const colorScheme = getBadgeColorScheme(
    category.issueCount,
    hasCritical ? "critical" : "warning"
  );

  const unresolvedIssues = category.issues.filter((i) => !i.resolved);

  return (
    <div className="border-t border-border first:border-t-0">
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between px-4 py-3 transition-colors hover:bg-muted"
      >
        <div className="flex items-center gap-3">
          <Icon className="size-[14px] text-muted-foreground" />
          <span className="text-xs font-bold uppercase tracking-wide text-foreground">
            {category.label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Badge colorScheme={colorScheme} size="sm" variant="bold">
            {category.issueCount}
          </Badge>
          <svg
            className={`size-2 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`}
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
        <div className="border-t border-border/50 bg-muted/30 px-4 py-2 space-y-1">
          {unresolvedIssues.map((issue) => (
            <button
              key={issue.id}
              onClick={() => onNavigate(category.id)}
              className="flex w-full flex-col gap-1 rounded p-2 text-left transition-colors hover:bg-muted"
            >
              <span className="text-[13px] font-medium text-foreground">
                {issue.title}
              </span>
              <div className="flex items-center gap-1.5">
                {issue.severity === "critical" && (
                  <div className="size-1.5 rounded-full bg-danger" />
                )}
                <span className="text-[11px] text-muted-foreground truncate max-w-[180px]">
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
