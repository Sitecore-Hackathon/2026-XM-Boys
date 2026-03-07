"use client";

import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Issue } from "@/types";

interface ResolvedCardProps {
  issue: Issue;
  onUndo: (issueId: string) => void;
}

export function ResolvedCard({ issue, onUndo }: ResolvedCardProps) {
  return (
    <Card style="outline" padding="sm" className="flex-row items-center gap-3 opacity-60 border-success-200 bg-success-bg/30">
      <Check className="size-[14px] shrink-0 text-success-fg" />
      <div className="flex flex-col">
        <span className="text-[12px] font-medium text-foreground">
          {issue.title}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {issue.resolvedMethod || "Fixed"}
        </span>
      </div>
      <Button
        variant="link"
        colorScheme="neutral"
        size="xs"
        onClick={() => onUndo(issue.id)}
        className="ml-auto"
      >
        Undo
      </Button>
    </Card>
  );
}
