"use client";

import { ArrowLeft } from "lucide-react";
import { ErrorCard } from "./error-card";
import { ResolvedCard } from "./resolved-card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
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
    <div className="flex h-full w-full flex-col bg-background">
      {/* Header */}
      <div className="border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              colorScheme="neutral"
              size="icon-xs"
              onClick={onBack}
            >
              <ArrowLeft className="size-[13px]" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="flex size-5 items-center justify-center rounded-sm bg-primary shadow-sm">
                <span className="text-[8px] font-bold text-inverse-text">K</span>
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                {category.label}
              </span>
            </div>
          </div>
          <span className="text-[12px] text-muted-foreground">
            {resolvedIssues}/{totalIssues} Resolved
          </span>
        </div>
        {/* Progress bar */}
        <Progress
          value={progressPercent}
          className="h-1 rounded-none [&_[data-slot=progress-indicator]]:bg-success"
        />
      </div>

      {/* Body */}
      <div className="flex-1 overflow-auto">
        <div className="flex flex-col gap-4 p-4">
          {/* Critical banner */}
          {hasCritical && (
            <Alert variant="danger">
              <AlertTitle>Critical Errors Found</AlertTitle>
              <AlertDescription>
                These issues should be resolved before publishing.
              </AlertDescription>
            </Alert>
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
                <div className="h-px flex-1 bg-border" />
                <span className="text-[11px] font-bold uppercase text-muted-foreground">
                  Resolved
                </span>
                <div className="h-px flex-1 bg-border" />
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
              <span className="text-[13px] font-medium text-muted-foreground">
                No issues found in this category
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border bg-muted px-4 py-3">
        <Button
          variant="link"
          colorScheme="neutral"
          size="xs"
          onClick={onBack}
        >
          Back to Overview
        </Button>
        <span className="text-[11px] text-muted-foreground">
          {unresolvedIssues.length} ISSUES REMAINING
        </span>
      </div>
    </div>
  );
}
