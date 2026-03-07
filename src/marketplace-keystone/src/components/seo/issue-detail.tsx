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
  canApply?: boolean;
}

export function IssueDetail({
  category,
  onBack,
  onApply,
  onIgnore,
  onUndo,
  applyingFixId,
  canApply = true,
}: IssueDetailProps) {
  const isBrandVoice = category.id === "brandVoice";
  const totalIssues = category.issues.length;
  const resolvedIssues = category.issues.filter((i) => i.resolved).length;
  const unresolvedIssues = category.issues.filter((i) => !i.resolved);
  const resolved = category.issues.filter((i) => i.resolved);
  const progressPercent =
    totalIssues > 0 ? (resolvedIssues / totalIssues) * 100 : 0;
  const hasCritical = unresolvedIssues.some((i) => i.severity === "critical");
  const emptyStateLabel = isBrandVoice
    ? "No recommendations found in this category"
    : "No issues found in this category";
  const footerLabel = isBrandVoice
    ? "RECOMMENDATIONS REMAINING"
    : "ISSUES REMAINING";
  const allowApply = canApply && !isBrandVoice;

  return (
    <div className="flex h-full w-full flex-col bg-background">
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
        <Progress
          value={progressPercent}
          className="h-1 rounded-none [&_[data-slot=progress-indicator]]:bg-success"
        />
      </div>

      <div className="flex-1 overflow-auto">
        <div className="flex flex-col gap-4 p-4">
          {isBrandVoice && unresolvedIssues.length > 0 && (
            <Alert variant="primary">
              <AlertTitle>Brand Voice Recommendations</AlertTitle>
              <AlertDescription>
                Review these recommendations from your brand kit and update copy
                or creative assets as needed.
              </AlertDescription>
            </Alert>
          )}

          {!isBrandVoice && hasCritical && (
            <Alert variant="danger">
              <AlertTitle>Critical Errors Found</AlertTitle>
              <AlertDescription>
                These issues should be resolved before publishing.
              </AlertDescription>
            </Alert>
          )}

          {unresolvedIssues.map((issue, index) => (
            <ErrorCard
              key={issue.id}
              issue={issue}
              isActive={index === 0}
              onApply={onApply}
              onIgnore={onIgnore}
              isApplying={applyingFixId === issue.id}
              canApply={allowApply}
            />
          ))}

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
                <ResolvedCard key={issue.id} issue={issue} onUndo={onUndo} />
              ))}
            </>
          )}

          {unresolvedIssues.length === 0 && resolved.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="text-[13px] font-medium text-muted-foreground">
                {emptyStateLabel}
              </span>
            </div>
          )}
        </div>
      </div>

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
          {unresolvedIssues.length} {footerLabel}
        </span>
      </div>
    </div>
  );
}
