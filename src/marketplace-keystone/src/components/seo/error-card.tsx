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

function getBrandVoiceBadgeColor(
  score: number
): "danger" | "warning" | "neutral" {
  if (score <= 2) return "danger";
  if (score === 3) return "warning";
  return "neutral";
}

function getVisibleBrandVoiceRecommendations(issue: Issue) {
  const fieldRecommendations = issue.brandGuidance?.fieldRecommendations ?? [];
  const actionableRecommendations = fieldRecommendations.filter(
    (field) => !/not applicable/i.test(field.suggestion)
  );

  const priorityRecommendations = actionableRecommendations.filter(
    (field) => field.score <= 2
  );
  const supportingRecommendations = actionableRecommendations.filter(
    (field) => field.score === 3
  );

  return [...priorityRecommendations, ...supportingRecommendations].slice(0, 3);
}

interface ErrorCardProps {
  issue: Issue;
  isActive: boolean;
  onApply: (issueId: string) => void;
  onIgnore: (issueId: string) => void;
  isApplying?: boolean;
  canApply?: boolean;
}

export function ErrorCard({
  issue,
  isActive,
  onApply,
  onIgnore,
  isApplying,
  canApply = true,
}: ErrorCardProps) {
  const ContextIcon = contextIcons[issue.contextType] || Code;
  const isBrandVoiceRecommendation =
    issue.categoryId === "brandVoice" && Boolean(issue.brandGuidance);
  const visibleBrandVoiceRecommendations =
    getVisibleBrandVoiceRecommendations(issue);

  return (
    <Card
      style="outline"
      padding="sm"
      className={`relative overflow-hidden gap-0 ${
        isActive ? "border-border shadow-sm" : "border-border"
      }`}
    >
      {isActive && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-danger" />
      )}

      <div
        className="flex flex-col gap-2 px-3 py-3"
        style={{ paddingLeft: isActive ? 16 : 12 }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-bold text-foreground">
            {issue.title}
          </span>
          <div className="flex items-center gap-2">
            {isBrandVoiceRecommendation && (
              <Badge colorScheme="primary" size="sm">
                Recommendation
              </Badge>
            )}
            {isBrandVoiceRecommendation && issue.brandGuidance && (
              <Badge
                colorScheme={getBrandVoiceBadgeColor(issue.brandGuidance.score)}
                size="sm"
              >
                {issue.brandGuidance.score}/5
              </Badge>
            )}
            {issue.aiSuggested && (
              <Badge colorScheme="primary" size="sm">
                <Sparkles className="size-3" />
                AI
              </Badge>
            )}
          </div>
        </div>

        {isBrandVoiceRecommendation && issue.brandGuidance ? (
          <>
            <Card style="filled" padding="sm" className="gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Why It Matters
              </span>
              <p className="text-[12px] leading-relaxed text-foreground">
                {issue.brandGuidance.reason}
              </p>
            </Card>

            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Recommendation
              </span>
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                {issue.brandGuidance.suggestion}
              </p>
            </div>

            {visibleBrandVoiceRecommendations.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  Field Guidance
                </span>
                <div className="space-y-2">
                  {visibleBrandVoiceRecommendations.map(
                    (recommendation, index) => (
                      <Card
                        key={`${recommendation.fieldId}-${index}`}
                        style="filled"
                        padding="sm"
                        className="gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-foreground">
                            Guidance {index + 1}
                          </span>
                          <Badge
                            colorScheme={getBrandVoiceBadgeColor(
                              recommendation.score
                            )}
                            size="sm"
                          >
                            {recommendation.score}/5
                          </Badge>
                        </div>
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                          {recommendation.reason}
                        </p>
                        <p className="text-[11px] leading-relaxed text-foreground/80">
                          {recommendation.suggestion}
                        </p>
                      </Card>
                    )
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <Card
              style="filled"
              padding="sm"
              className="flex-row items-center gap-2"
            >
              <ContextIcon className="size-[11px] shrink-0 text-muted-foreground" />
              <span className="text-[11px] text-muted-foreground truncate">
                {issue.context}
              </span>
            </Card>

            {issue.originalText && issue.replacementText && (
              <DiffView
                originalText={issue.originalText}
                replacementText={issue.replacementText}
              />
            )}

            {issue.suggestion && !issue.originalText && (
              <p className="text-[12px] text-muted-foreground leading-relaxed">
                {issue.suggestion}
              </p>
            )}
          </>
        )}
      </div>

      {isApplying && (
        <div className="flex items-center justify-center gap-2 border-t border-border bg-primary-bg/50 px-2 py-3">
          <Spinner className="size-3" variant="primary" />
          <span className="text-[12px] font-medium text-primary-fg">
            Generating fix...
          </span>
        </div>
      )}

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
          {canApply && (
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
          )}
        </div>
      )}
    </Card>
  );
}
