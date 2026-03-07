"use client";

import { Image, Type, Code, Sparkles, Loader2 } from "lucide-react";
import { DiffView } from "./diff-view";
import type { Issue } from "@/types";

const contextIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  file: Image,
  code: Code,
  text: Type,
};

interface ErrorCardProps {
  issue: Issue;
  isActive: boolean;
  onApply: (issueId: string) => void;
  onIgnore: (issueId: string) => void;
  isApplying?: boolean;
}

export function ErrorCard({
  issue,
  isActive,
  onApply,
  onIgnore,
  isApplying,
}: ErrorCardProps) {
  const ContextIcon = contextIcons[issue.contextType] || Code;

  return (
    <div
      className={`relative overflow-hidden rounded border bg-white transition-shadow ${
        isActive
          ? "border-ks-border shadow-[0px_0px_0px_1px_rgba(37,99,235,0.1),0px_1px_2px_0px_rgba(0,0,0,0.05)]"
          : "border-ks-border"
      }`}
    >
      {isActive && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-ks-critical" />
      )}

      <div
        className="flex flex-col gap-2 px-3 py-3"
        style={{ paddingLeft: isActive ? 16 : 12 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-bold text-ks-text">
            {issue.title}
          </span>
          {issue.aiSuggested && (
            <div className="flex items-center gap-1 rounded-full bg-ks-primary/10 px-2 py-0.5">
              <Sparkles className="size-3 text-ks-primary" />
              <span className="text-[10px] font-medium text-ks-primary">AI</span>
            </div>
          )}
        </div>

        {/* Context snippet */}
        <div className="flex items-center gap-2 rounded border border-ks-border bg-ks-surface px-2.5 py-[7px]">
          <ContextIcon className="size-[11px] shrink-0 text-ks-muted" />
          <span className="text-[11px] text-ks-muted truncate">
            {issue.context}
          </span>
        </div>

        {/* Diff view for text replacements */}
        {issue.originalText && issue.replacementText && (
          <DiffView
            originalText={issue.originalText}
            replacementText={issue.replacementText}
          />
        )}

        {/* Suggestion text */}
        {issue.suggestion && !issue.originalText && (
          <p className="text-[12px] text-ks-muted leading-relaxed">
            {issue.suggestion}
          </p>
        )}
      </div>

      {/* Applying state */}
      {isApplying && (
        <div className="flex items-center justify-center gap-2 border-t border-ks-border bg-ks-primary/5 px-2 py-3">
          <Loader2 className="size-3 animate-spin text-ks-primary" />
          <span className="text-[12px] font-medium text-ks-primary">
            Generating fix...
          </span>
        </div>
      )}

      {/* Action bar */}
      {isActive && !isApplying && (
        <div className="flex items-center justify-end gap-2 border-t border-ks-border bg-ks-surface px-2 py-2">
          <button
            onClick={() => onIgnore(issue.id)}
            className="rounded px-3 py-1.5 text-[12px] font-medium text-ks-muted transition-colors hover:bg-ks-border/50"
          >
            Ignore
          </button>
          <button
            onClick={() => onApply(issue.id)}
            className="flex items-center gap-1.5 rounded bg-ks-primary px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-ks-primary/90"
          >
            <span>Apply Fix</span>
            <svg
              className="size-[10px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <polyline points="9 11 12 14 22 4" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
