"use client";

import { ArrowLeft } from "lucide-react";
import { ErrorCard } from "./error-card";
import { ResolvedCard } from "./resolved-card";
import type { Category } from "@/types";

interface IssueDetailProps {
  category: Category;
  onBack: () => void;
  onApply: (issueId: string) => void;
  onIgnore: (issueId: string) => void;
  onUndo: (issueId: string) => void;
  applyingFixId?: string | null;
}

export function IssueDetail({
  category,
  onBack,
  onApply,
  onIgnore,
  onUndo,
  applyingFixId,
}: IssueDetailProps) {
  const totalIssues = category.issues.length;
  const resolvedIssues = category.issues.filter((i) => i.resolved).length;
  const unresolvedIssues = category.issues.filter((i) => !i.resolved);
  const resolved = category.issues.filter((i) => i.resolved);
  const progressPercent =
    totalIssues > 0 ? (resolvedIssues / totalIssues) * 100 : 0;
  const hasCritical = unresolvedIssues.some((i) => i.severity === "critical");

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Header */}
      <div className="border-b border-ks-border">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="rounded p-1 transition-colors hover:bg-ks-surface"
            >
              <ArrowLeft className="size-[13px] text-ks-muted" />
            </button>
            <div className="flex items-center gap-2">
              <div className="flex size-5 items-center justify-center rounded-sm bg-ks-primary shadow-sm">
                <span className="text-[8px] font-bold text-white">K</span>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-ks-text">
                {category.label}
              </span>
            </div>
          </div>
          <span className="text-[12px] text-ks-muted">
            {resolvedIssues}/{totalIssues} Resolved
          </span>
        </div>
        {/* Progress bar */}
        <div className="h-1 w-full bg-ks-surface">
          <div
            className="h-full bg-ks-success transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-auto">
        <div className="flex flex-col gap-4 p-4">
          {/* Critical banner */}
          {hasCritical && (
            <div className="flex gap-3 rounded border border-red-100 bg-red-50 p-3">
              <svg
                className="size-[15px] shrink-0 text-ks-critical mt-0.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <div className="flex flex-col">
                <span className="text-[13px] font-semibold text-ks-critical">
                  Critical Errors Found
                </span>
                <span className="text-[12px] text-ks-critical/90">
                  These issues should be resolved before publishing.
                </span>
              </div>
            </div>
          )}

          {/* Unresolved issues */}
          {unresolvedIssues.map((issue, index) => (
            <ErrorCard
              key={issue.id}
              issue={issue}
              isActive={index === 0}
              onApply={onApply}
              onIgnore={onIgnore}
              isApplying={applyingFixId === issue.id}
            />
          ))}

          {/* Resolved section */}
          {resolved.length > 0 && (
            <>
              <div className="flex items-center gap-2 py-2 opacity-60">
                <div className="h-px flex-1 bg-ks-border" />
                <span className="text-[11px] font-bold uppercase text-ks-muted">
                  Resolved
                </span>
                <div className="h-px flex-1 bg-ks-border" />
              </div>
              {resolved.map((issue) => (
                <ResolvedCard
                  key={issue.id}
                  issue={issue}
                  onUndo={onUndo}
                />
              ))}
            </>
          )}

          {/* All clear */}
          {unresolvedIssues.length === 0 && resolved.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="text-[13px] font-medium text-ks-muted">
                No issues found in this category
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-ks-border bg-ks-surface px-4 py-3">
        <button
          onClick={onBack}
          className="text-[12px] font-medium text-ks-muted transition-colors hover:text-ks-text"
        >
          Back to Overview
        </button>
        <span className="text-[11px] text-ks-muted">
          {unresolvedIssues.length} ISSUES REMAINING
        </span>
      </div>
    </div>
  );
}
