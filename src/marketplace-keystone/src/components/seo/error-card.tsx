"use client";

import { Image, Type, Code, Sparkles } from "lucide-react";
import { DiffView } from "./diff-view";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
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
    <Card
      style="outline"
      padding="sm"
      className={`relative overflow-hidden gap-0 ${
        isActive
          ? "border-border shadow-sm"
          : "border-border"
      }`}
    >
      {isActive && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-danger" />
      )}

      <div
        className="flex flex-col gap-2 px-3 py-3"
        style={{ paddingLeft: isActive ? 16 : 12 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-bold text-foreground">
            {issue.title}
          </span>
          {issue.aiSuggested && (
            <Badge colorScheme="primary" size="sm">
              <Sparkles className="size-3" />
              AI
            </Badge>
          )}
        </div>

        {/* Context snippet */}
        <Card style="filled" padding="sm" className="flex-row items-center gap-2">
          <ContextIcon className="size-[11px] shrink-0 text-muted-foreground" />
          <span className="text-[11px] text-muted-foreground truncate">
            {issue.context}
          </span>
        </Card>

        {/* Diff view for text replacements */}
        {issue.originalText && issue.replacementText && (
          <DiffView
            originalText={issue.originalText}
            replacementText={issue.replacementText}
          />
        )}

        {/* Suggestion text */}
        {issue.suggestion && !issue.originalText && (
          <p className="text-[12px] text-muted-foreground leading-relaxed">
            {issue.suggestion}
          </p>
        )}
      </div>

      {/* Applying state */}
      {isApplying && (
        <div className="flex items-center justify-center gap-2 border-t border-border bg-primary-bg/50 px-2 py-3">
          <Spinner className="size-3" variant="primary" />
          <span className="text-[12px] font-medium text-primary-fg">
            Generating fix...
          </span>
        </div>
      )}

      {/* Action bar */}
      {isActive && !isApplying && (
        <div className="flex items-center justify-end gap-2 border-t border-border bg-muted px-2 py-2">
          <Button
            variant="ghost"
            colorScheme="neutral"
            size="xs"
            onClick={() => onIgnore(issue.id)}
          >
            Ignore
          </Button>
          <Button
            variant="default"
            colorScheme="primary"
            size="xs"
            onClick={() => onApply(issue.id)}
          >
            Apply Fix
            <svg
              className="size-[10px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <polyline points="9 11 12 14 22 4" />
            </svg>
          </Button>
        </div>
      )}
    </Card>
  );
}
